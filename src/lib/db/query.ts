// Chainable query builder. It only collects a plain-JSON description of the query;
// an executor (direct D1 on the server, POST /api/db in the browser) runs it.
// No runtime imports: shared by the Worker, the browser and Node scripts.

export type FilterOp = "eq" | "neq" | "gt" | "gte" | "lt" | "lte" | "in" | "is" | "like" | "ilike" | "contains";
export type Filter = { op: FilterOp; column: string; value: unknown } | { or: { op: FilterOp; column: string; value: unknown }[] };
export type Row = Record<string, unknown>;
export type Query = {
  table: string;
  op: "select" | "insert" | "update" | "upsert" | "delete";
  /** Select list, or the returning list of a write. */
  columns?: string;
  filters: Filter[];
  order: { column: string; asc: boolean }[];
  limit?: number;
  offset?: number;
  count?: boolean;
  head?: boolean;
  single?: "one" | "maybe";
  values?: Row[];
  onConflict?: string;
};
export type DbError = { message: string; code?: string };
// Rows are untyped here, exactly like the client this replaced: callers cast to their own types.
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export type Result<T = any> = { data: T; error: DbError | null; count: number | null };
export type Executor = (query: Query) => Promise<Result>;
export type RpcExecutor = (name: string, args: Row) => Promise<Result>;

/** "word.ilike.ab%,meaning_vi.ilike.%ab%" */
function parseOr(expr: string) {
  return expr.split(",").map((part) => {
    const [, column, op, value] = /^(\w+)\.(eq|neq|gt|gte|lt|lte|is|like|ilike)\.(.*)$/s.exec(part.trim()) ?? [];
    if (!column) throw new Error(`Unsupported or() filter: ${part}`);
    return { column, op: op as FilterOp, value: op === "is" && value === "null" ? null : value };
  });
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Rows = any[] | null;

export class QueryBuilder<T = Rows> implements PromiseLike<Result<T>> {
  private query: Query;
  private execute: Executor;
  constructor(table: string, execute: Executor) {
    this.query = { table, op: "select", filters: [], order: [] };
    this.execute = execute;
  }

  select(columns = "*", options: { count?: "exact"; head?: boolean } = {}) {
    this.query.columns = columns.replace(/\s+/g, "");
    if (options.count) this.query.count = true;
    if (options.head) this.query.head = true;
    return this;
  }
  private write(op: Query["op"], values?: Row | Row[]) {
    this.query.op = op;
    if (values) this.query.values = Array.isArray(values) ? values : [values];
    return this;
  }
  insert(values: object | object[]) { return this.write("insert", values as Row | Row[]); }
  update(values: object) { return this.write("update", values as Row); }
  delete() { return this.write("delete"); }
  upsert(values: object | object[], options: { onConflict?: string; defaultToNull?: boolean } = {}) {
    this.query.onConflict = options.onConflict;
    return this.write("upsert", values as Row | Row[]);
  }

  private where(op: FilterOp, column: string, value: unknown) {
    this.query.filters.push({ op, column, value });
    return this;
  }
  eq(column: string, value: unknown) { return this.where("eq", column, value); }
  neq(column: string, value: unknown) { return this.where("neq", column, value); }
  gt(column: string, value: unknown) { return this.where("gt", column, value); }
  gte(column: string, value: unknown) { return this.where("gte", column, value); }
  lt(column: string, value: unknown) { return this.where("lt", column, value); }
  lte(column: string, value: unknown) { return this.where("lte", column, value); }
  in(column: string, value: readonly unknown[]) { return this.where("in", column, value); }
  is(column: string, value: null | boolean) { return this.where("is", column, value); }
  like(column: string, value: string) { return this.where("like", column, value); }
  ilike(column: string, value: string) { return this.where("ilike", column, value); }
  contains(column: string, value: Row) { return this.where("contains", column, value); }
  or(expr: string) {
    this.query.filters.push({ or: parseOr(expr) });
    return this;
  }

  order(column: string, options: { ascending?: boolean } = {}) {
    this.query.order.push({ column, asc: options.ascending !== false });
    return this;
  }
  limit(n: number) { this.query.limit = n; return this; }
  range(from: number, to: number) { this.query.offset = from; this.query.limit = to - from + 1; return this; }
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  single() { this.query.single = "one"; return this as unknown as QueryBuilder<any>; }
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  maybeSingle() { this.query.single = "maybe"; return this as unknown as QueryBuilder<any>; }

  then<A = Result<T>, B = never>(ok?: ((value: Result<T>) => A | PromiseLike<A>) | null, fail?: ((reason: unknown) => B | PromiseLike<B>) | null) {
    return this.run().then(ok, fail);
  }
  private async run(): Promise<Result<T>> {
    try {
      return await this.execute(this.query);
    } catch (e) {
      return failure((e as Error).message);
    }
  }
}

export const failure = (message: string, code?: string): Result => ({ data: null, error: { message, code }, count: null });
export const success = (data: unknown, count: number | null = null): Result => ({ data, error: null, count });
