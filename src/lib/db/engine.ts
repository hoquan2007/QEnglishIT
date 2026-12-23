// Turns a Query into SQLite statements and decodes the rows again.
//
// D1 limits that shape this file: 100 bound parameters per statement, 32 arguments
// per SQL function and 50-byte LIKE patterns. Row sets and IN lists therefore travel
// as one JSON parameter (json_each), related rows come back as json_array(), and
// case-insensitive search uses instr() instead of LIKE.

import { failure, success, type Filter, type FilterOp, type Query, type Result, type Row } from "./query.ts";
import { AccessError, readable, writable, type Access, type Sql } from "./policy.ts";
import { TABLES, hasGeneratedId, type ColumnType, type TableDef } from "./schema.ts";

export type Database = {
  /** Rows of one statement, in column order. */
  all(sql: string, params: unknown[]): Promise<Row[]>;
};

type Field =
  | { kind: "column"; name: string; type: ColumnType }
  | { kind: "count"; name: string; relation: Relation }
  | { kind: "rows"; name: string; relation: Relation; fields: Field[] };
type Relation = { table: string; many: boolean; local: string; foreign: string };

function tableDef(name: string): TableDef {
  if (!Object.hasOwn(TABLES, name)) throw new Error(`Unknown table: ${name}`);
  return TABLES[name];
}
function columnType(table: string, column: string): ColumnType {
  const { columns } = tableDef(table);
  if (!Object.hasOwn(columns, column)) throw new Error(`Unknown column: ${table}.${column}`);
  return columns[column];
}

// ─── Values ──────────────────────────────────────────────────────────────

function encode(type: ColumnType, value: unknown): unknown {
  if (value === null || value === undefined) return null;
  switch (type) {
    case "bool": return value === true || value === 1 || value === "true" ? 1 : 0;
    case "json": return JSON.stringify(value);
    case "int": case "real": {
      const n = Number(value);
      if (!Number.isFinite(n)) throw new Error("Expected a number");
      return n;
    }
    case "ts": {
      const d = new Date(value as string);
      if (Number.isNaN(d.getTime())) throw new Error("Expected a date");
      return d.toISOString();
    }
    default:
      if (typeof value === "object") throw new Error("Expected text");
      return String(value);
  }
}
function decode(type: ColumnType, value: unknown): unknown {
  if (value === null || value === undefined) return null;
  if (type === "bool") return Boolean(value);
  if (type === "json") return JSON.parse(value as string);
  return value;
}

// ─── Select list ─────────────────────────────────────────────────────────

/** Splits "a,b(c,d(e)),f" at the top-level commas. */
function split(list: string): string[] {
  const parts: string[] = [];
  let depth = 0, start = 0;
  for (let i = 0; i < list.length; i++) {
    if (list[i] === "(") depth++;
    else if (list[i] === ")") depth--;
    else if (list[i] === "," && depth === 0) {
      parts.push(list.slice(start, i));
      start = i + 1;
    }
  }
  return [...parts, list.slice(start)].filter(Boolean);
}
function relate(from: string, to: string): Relation {
  for (const [column, [table, foreign]] of Object.entries(tableDef(from).fk)) {
    if (table === to) return { table: to, many: false, local: column, foreign };
  }
  for (const [column, [table, local]] of Object.entries(tableDef(to).fk)) {
    if (table === from) return { table: to, many: true, local, foreign: column };
  }
  throw new Error(`No relation between ${from} and ${to}`);
}
function parseFields(table: string, list: string, depth = 0): Field[] {
  if (depth > 3) throw new Error("Select is nested too deeply");
  return split(list.replace(/\s+/g, "")).flatMap((item): Field[] => {
    if (item === "*") return Object.entries(tableDef(table).columns).map(([name, type]) => ({ kind: "column", name, type }));
    const nested = /^(\w+)\((.*)\)$/.exec(item);
    if (!nested) return [{ kind: "column", name: item, type: columnType(table, item) }];
    const relation = relate(table, nested[1]);
    if (nested[2] === "count") return [{ kind: "count", name: nested[1], relation }];
    return [{ kind: "rows", name: nested[1], relation, fields: parseFields(nested[1], nested[2], depth + 1) }];
  });
}

/** SQL expressions for the fields, with their parameters in order of appearance. */
function compileFields(fields: Field[], alias: string, access: Access): { exprs: string[]; params: unknown[] } {
  const params: unknown[] = [];
  const exprs = fields.map((f) => {
    if (f.kind === "column") return `${alias}.${f.name}`;
    const inner = `${alias}_${f.name}`, { relation: r } = f;
    const rule = readable(r.table, inner, access);
    const from = `FROM ${r.table} ${inner} WHERE ${inner}.${r.foreign} = ${alias}.${r.local} AND ${rule.sql}`;
    if (f.kind === "count") {
      params.push(...rule.params);
      return `(SELECT count(*) ${from})`;
    }
    const nested = compileFields(f.fields, inner, access);
    if (nested.exprs.length > 32) throw new Error(`Too many columns selected from ${r.table}`);
    params.push(...nested.params, ...rule.params);
    const row = `json_array(${nested.exprs.map((e, i) => (f.fields[i].kind === "rows" ? `json(${e})` : e)).join(", ")})`;
    return r.many ? `(SELECT json_group_array(${row}) ${from})` : `(SELECT ${row} ${from})`;
  });
  return { exprs, params };
}
function decodeRow(fields: Field[], values: unknown[]): Row {
  return Object.fromEntries(fields.map((f, i) => {
    const value = values[i];
    if (f.kind === "column") return [f.name, decode(f.type, value)];
    if (f.kind === "count") return [f.name, [{ count: value }]];
    const data = typeof value === "string" ? JSON.parse(value) : value;
    if (f.relation.many) return [f.name, ((data ?? []) as unknown[][]).map((row) => decodeRow(f.fields, row))];
    return [f.name, data ? decodeRow(f.fields, data as unknown[]) : null];
  }));
}

// ─── Conditions ──────────────────────────────────────────────────────────

const COMPARE: Partial<Record<FilterOp, string>> = { eq: "=", neq: "<>", gt: ">", gte: ">=", lt: "<", lte: "<=" };

function condition(table: string, alias: string, f: { op: FilterOp; column: string; value: unknown }): Sql {
  const type = columnType(table, f.column), col = `${alias}.${f.column}`;
  if (COMPARE[f.op]) return { sql: `${col} ${COMPARE[f.op]} ?`, params: [encode(type, f.value)] };
  switch (f.op) {
    case "is":
      if (f.value === null) return { sql: `${col} IS NULL`, params: [] };
      return { sql: `${col} IS ?`, params: [encode("bool", f.value)] };
    case "in":
      if (!Array.isArray(f.value)) throw new Error("in() expects a list");
      return { sql: `${col} IN (SELECT value FROM json_each(?))`, params: [JSON.stringify(f.value.map((v) => encode(type, v)))] };
    case "like":
    case "ilike": {
      const [, before, text, after] = /^(%?)([^%_]*)(%?)$/s.exec(String(f.value)) ?? [];
      if (text === undefined) throw new Error("Only text, text%, %text and %text% patterns are supported");
      const fold = (e: string) => (f.op === "ilike" ? `lower(${e})` : e);
      if (before && after) return { sql: `instr(${fold(col)}, ${fold("?")}) > 0`, params: [text] };
      if (after) return { sql: `substr(${fold(col)}, 1, ?) = ${fold("?")}`, params: [[...text].length, text] };
      if (before) return { sql: `substr(${fold(col)}, -?) = ${fold("?")}`, params: [[...text].length, text] };
      return { sql: `${fold(col)} = ${fold("?")}`, params: [text] };
    }
    case "contains": {
      if (type !== "json" || !f.value || typeof f.value !== "object" || Array.isArray(f.value)) throw new Error("contains() expects an object");
      const entries = Object.entries(f.value);
      if (!entries.length || entries.some(([k, v]) => !/^\w+$/.test(k) || (typeof v !== "string" && typeof v !== "number"))) throw new Error("Unsupported contains() value");
      return { sql: entries.map(([k]) => `json_extract(${col}, '$.${k}') = ?`).join(" AND "), params: entries.map(([, v]) => v) };
    }
  }
  throw new Error(`Unsupported filter: ${f.op}`);
}
function where(table: string, alias: string, filters: Filter[], rule: Sql): Sql {
  const all = filters.map((f): Sql => {
    if (!("or" in f)) return condition(table, alias, f);
    if (!f.or.length) throw new Error("Empty or() filter");
    const parts = f.or.map((x) => condition(table, alias, x));
    return { sql: `(${parts.map((p) => p.sql).join(" OR ")})`, params: parts.flatMap((p) => p.params) };
  });
  return { sql: [...all.map((c) => c.sql), rule.sql].join(" AND "), params: [...all.flatMap((c) => c.params), ...rule.params] };
}

// ─── Statements ──────────────────────────────────────────────────────────

const PAGE_LIMIT = 10_000;

async function select(db: Database, q: Query, access: Access): Promise<Result> {
  const cond = where(q.table, "t", q.filters, readable(q.table, "t", access));
  let count: number | null = null;
  if (q.count) {
    const [row] = await db.all(`SELECT count(*) AS n FROM ${q.table} t WHERE ${cond.sql}`, cond.params);
    count = Number(row.n);
    if (q.head) return success(null, count);
  }
  const fields = parseFields(q.table, q.columns ?? "*");
  const { exprs, params } = compileFields(fields, "t", access);
  const order = q.order.map((o) => {
    columnType(q.table, o.column);
    // Same NULL placement as Postgres: last when ascending, first when descending.
    return `t.${o.column} ${o.asc ? "ASC NULLS LAST" : "DESC NULLS FIRST"}`;
  });
  const limit = Math.min(Math.max(0, Math.trunc(Number(q.limit ?? PAGE_LIMIT))), PAGE_LIMIT), offset = Math.max(0, Math.trunc(Number(q.offset ?? 0)));
  const rows = await db.all(
    `SELECT ${exprs.map((e, i) => `${e} AS c${i}`).join(", ")} FROM ${q.table} t WHERE ${cond.sql}${order.length ? ` ORDER BY ${order.join(", ")}` : ""} LIMIT ${q.single ? Math.min(limit, 2) : limit} OFFSET ${offset}`,
    [...params, ...cond.params],
  );
  return finish(q, rows.map((r) => decodeRow(fields, fields.map((_, i) => r[`c${i}`]))), count);
}

function finish(q: Query, rows: Row[], count: number | null = null): Result {
  if (!q.single) return success(rows, count);
  if (rows.length === 1) return success(rows[0], count);
  if (!rows.length && q.single === "maybe") return success(null, count);
  return failure(rows.length ? "More than one row matched" : "No row matched", "PGRST116");
}

async function write(db: Database, q: Query, access: Access): Promise<Result> {
  const def = tableDef(q.table), values = q.values ?? [];
  // SQLite's RETURNING has no subqueries over other tables here, so only plain columns come back.
  const fields = q.columns ? parseFields(q.table, q.columns) : [];
  if (fields.some((f) => f.kind !== "column")) throw new Error("Writes can only return columns of the same table");
  const returning = fields.length ? ` RETURNING ${fields.map((f, i) => `${f.name} AS c${i}`).join(", ")}` : "";

  let sql: string, params: unknown[];
  if (q.op === "insert" || q.op === "upsert") {
    if (!values.length) return finish(q, []);
    const rows = hasGeneratedId(q.table) ? values.map((v) => (v.id == null ? { ...v, id: crypto.randomUUID() } : v)) : values;
    const names = Object.keys(rows[0]);
    if (rows.some((r) => Object.keys(r).length !== names.length || names.some((n) => !Object.hasOwn(r, n)))) throw new Error("Rows must share the same columns");
    const types = names.map((n) => columnType(q.table, n));
    const target = `v`; // alias carrying the incoming values, so ownership rules can refer to them
    const rule = writable(q, target, access);
    sql = `INSERT INTO ${q.table} (${names.join(", ")}) SELECT ${names.map((n) => `${target}.${n}`).join(", ")} FROM (SELECT ${names.map((n, i) => `json_extract(value, '$[${i}]') AS ${n}`).join(", ")} FROM json_each(?)) ${target} WHERE ${rule.sql}`;
    params = [JSON.stringify(rows.map((r) => names.map((n, i) => encode(types[i], r[n])))), ...rule.params];
    if (q.op === "upsert") {
      const conflict = access.service && q.onConflict ? q.onConflict.split(",").map((c) => c.trim()) : def.pk;
      conflict.forEach((c) => columnType(q.table, c));
      // A generated id must never replace the id of the row it collides with.
      const changed = names.filter((n) => !conflict.includes(n) && !(n === "id" && values.every((v) => v.id == null)));
      sql += ` ON CONFLICT (${conflict.join(", ")}) DO ${changed.length ? `UPDATE SET ${changed.map((c) => `${c} = excluded.${c}`).join(", ")}` : "NOTHING"}`;
    }
    const written = await db.all(sql + returning, params);
    if (returning && rule.sql !== "1" && written.length < rows.length) return failure("Not allowed", "42501");
    return finish(q, written.map((r) => decodeRow(fields, fields.map((_, i) => r[`c${i}`]))));
  }

  const rule = writable(q, q.table, access);
  if (!q.filters.length) throw new Error(`Refusing to ${q.op} every row of ${q.table}`);
  const cond = where(q.table, q.table, q.filters, rule);
  if (q.op === "update") {
    const names = Object.keys(values[0] ?? {});
    if (!names.length) throw new Error("Nothing to update");
    sql = `UPDATE ${q.table} SET ${names.map((n) => `${n} = ?`).join(", ")} WHERE ${cond.sql}`;
    params = [...names.map((n) => encode(columnType(q.table, n), values[0][n])), ...cond.params];
  } else {
    sql = `DELETE FROM ${q.table} WHERE ${cond.sql}`;
    params = cond.params;
  }
  const written = await db.all(sql + returning, params);
  return finish(q, written.map((r) => decodeRow(fields, fields.map((_, i) => r[`c${i}`]))));
}

export async function run(db: Database, query: Query, access: Access): Promise<Result> {
  try {
    tableDef(query.table);
    return await (query.op === "select" ? select(db, query, access) : write(db, query, access));
  } catch (e) {
    return failure((e as Error).message, e instanceof AccessError ? "42501" : undefined);
  }
}

// ─── Procedures ──────────────────────────────────────────────────────────

const now = () => new Date().toISOString();
const vietnamDay = (offset = 0) => new Date(Date.now() + 7 * 3600_000 + offset * 86_400_000).toISOString().slice(0, 10);
const int = (v: unknown, max = 1e9) => Math.min(Math.max(0, Math.trunc(Number(v) || 0)), max);

const LISTENING = "'toeic_full','toeic_mini','toeic_listening','toeic_part'", READING = "'toeic_full','toeic_mini','toeic_reading','toeic_part'";
const STATS = `SELECT json_object(
  'learners', (SELECT count(*) FROM profiles),
  'listening_questions', (SELECT count(*) FROM questions q JOIN tests t ON t.id = q.test_id WHERE t.is_published = 1 AND t.exam_type IN (${LISTENING}) AND q.part BETWEEN 1 AND 4),
  'grammar_questions', (SELECT count(*) FROM grammar_questions) + (SELECT count(*) FROM questions q JOIN tests t ON t.id = q.test_id WHERE t.is_published = 1 AND t.exam_type IN (${READING}) AND q.part IN (5, 6)),
  'tests', (SELECT count(*) FROM tests WHERE is_published = 1),
  'words', (SELECT count(DISTINCT coalesce(lemma, lower(word))) FROM vocab_words),
  'grammar_topics', (SELECT count(*) FROM grammar_topics),
  'phrases', (SELECT count(*) FROM phrases),
  'pronunciation_lessons', (SELECT count(*) FROM pronunciation_lessons)
) AS stats`;

export async function siteStats(db: Database, refresh = false): Promise<Row> {
  const [cached] = await db.all("SELECT stats, refreshed_at FROM site_stats_cache WHERE id = 1", []);
  if (cached && !refresh && Date.now() - Date.parse(cached.refreshed_at as string) < 30 * 60_000) return JSON.parse(cached.stats as string);
  const [fresh] = await db.all(STATS, []);
  await db.all("INSERT INTO site_stats_cache (id, stats, refreshed_at) VALUES (1, ?, ?) ON CONFLICT (id) DO UPDATE SET stats = excluded.stats, refreshed_at = excluded.refreshed_at", [fresh.stats, now()]);
  return JSON.parse(fresh.stats as string);
}

export async function rpc(db: Database, name: string, args: Row, access: Access): Promise<Result> {
  try {
    switch (name) {
      case "get_site_stats":
        return success(await siteStats(db));
      case "get_leaderboard":
        return success(await db.all("SELECT id, display_name, avatar_url, xp, streak FROM profiles ORDER BY xp DESC LIMIT 50", []));
      case "has_role":
        return success(args._role === "admin" ? access.admin : access.uid !== null);
      case "increment_test_attempts":
        await db.all("UPDATE tests SET attempts_count = attempts_count + 1 WHERE id = ?", [String(args._test)]);
        return success(null);
      case "increment_blog_views":
        await db.all("UPDATE blog_posts SET views = views + 1 WHERE slug = ?", [String(args._slug)]);
        return success(null);
      case "increment_document_downloads":
        await db.all("UPDATE documents SET downloads = downloads + 1 WHERE id = ?", [String(args._id)]);
        return success(null);
      case "record_study": {
        if (!access.uid) return failure("Not signed in", "42501");
        const xp = int(args._xp), today = vietnamDay();
        await db.all("INSERT INTO study_sessions (id, user_id, activity, ref_id, correct, total, xp, duration_seconds, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)",
          [crypto.randomUUID(), access.uid, String(args._activity).slice(0, 40), args._ref == null ? null : String(args._ref).slice(0, 200), int(args._correct), int(args._total), xp, int(args._seconds), now()]);
        const streak = "CASE last_study_date WHEN ?1 THEN streak WHEN ?2 THEN streak + 1 ELSE 1 END";
        await db.all(`UPDATE profiles SET xp = xp + ?3, streak = ${streak}, longest_streak = max(longest_streak, ${streak}), last_study_date = ?1 WHERE id = ?4`,
          [today, vietnamDay(-1), Math.min(xp, 500), access.uid]);
        return success(null);
      }
      case "sw_media_ready": {
        if (!access.service) break;
        const [row] = await db.all("SELECT count(*) AS n, coalesce(sum(ready), 0) AS ready FROM sw_exam_media_requirements WHERE revision_id = ?", [String(args.p_revision_id)]);
        return success(row.n === 14 && row.ready === 14);
      }
    }
    return failure(`Unknown function: ${name}`, "42883");
  } catch (e) {
    return failure((e as Error).message);
  }
}
