// Row access rules: the replacement for Postgres row level security.
// Every query from a page or the browser goes through these; only the content
// scripts and trusted server code (`service`) skip them. A table without a rule
// is not reachable at all.

import type { Query, Row } from "./query.ts";
import { TABLES } from "./schema.ts";

export type Access = { uid: string | null; admin: boolean; service?: boolean };
export type Sql = { sql: string; params: unknown[] };
export class AccessError extends Error {}

const TRUE: Sql = { sql: "1", params: [] };
const FALSE: Sql = { sql: "0", params: [] };
const PUBLIC = new Set([
  "grammar_topics", "grammar_questions", "vocab_collections", "vocab_words", "vocab_lessons", "vocab_lesson_words",
  "reading_passages", "listening_lessons", "courses", "course_lessons", "blog_posts", "documents",
  "content_sources", "pronunciation_lessons", "phrases", "irregular_verbs",
]);
/** Rows belong to `user_id`; the owner has full access and admins can read. */
const OWNED = new Set([
  "test_attempts", "user_vocab_progress", "vocabulary_sets", "user_vocabulary_cart",
  "listening_check_progress", "practice_submissions", "study_sessions", "user_progress",
]);
/** Upserts can overwrite an existing row, so the primary key itself must identify the owner. */
const UPSERTABLE = new Set(["user_progress", "user_vocab_progress", "listening_check_progress", "user_vocabulary_cart", "vocabulary_set_items"]);

const mine = (column: string, access: Access): Sql => (access.uid ? { sql: `${column} = ?`, params: [access.uid] } : FALSE);
const published = (testId: string) => `EXISTS (SELECT 1 FROM tests pt WHERE pt.id = ${testId} AND pt.is_published = 1)`;
const ownsSet = (setId: string, access: Access): Sql =>
  access.uid ? { sql: `EXISTS (SELECT 1 FROM vocabulary_sets vs WHERE vs.id = ${setId} AND vs.user_id = ?)`, params: [access.uid] } : FALSE;

/** SQL condition selecting the rows of `alias` this caller may read. */
export function readable(table: string, alias: string, access: Access): Sql {
  if (access.service || PUBLIC.has(table)) return TRUE;
  if (table === "vocabulary_set_items") return ownsSet(`${alias}.set_id`, access);
  if (access.admin && TABLES[table]) return TRUE;
  if (OWNED.has(table) || ["user_roles", "user_feedback", "feedback_messages"].includes(table)) return mine(`${alias}.user_id`, access);
  switch (table) {
    case "profiles":
      return mine(`${alias}.id`, access);
    case "tests": // owners keep access to the parent of an SW attempt even after the exam changes
      return access.uid
        ? { sql: `(${alias}.is_published = 1 OR (${alias}.exam_type = 'toeic_sw' AND EXISTS (SELECT 1 FROM test_attempts pa WHERE pa.test_id = ${alias}.id AND pa.user_id = ?)))`, params: [access.uid] }
        : { sql: `${alias}.is_published = 1`, params: [] };
    case "question_groups":
      return { sql: published(`${alias}.test_id`), params: [] };
    case "questions":
      return {
        sql: `(${published(`${alias}.test_id`)} AND (${alias}.group_id IS NULL OR EXISTS (SELECT 1 FROM question_groups pg WHERE pg.id = ${alias}.group_id AND pg.test_id = ${alias}.test_id)))`,
        params: [],
      };
    case "sw_exam_revisions": {
      const active = `EXISTS (SELECT 1 FROM tests pt WHERE pt.id = ${alias}.test_id AND pt.sw_revision_id = ${alias}.id AND pt.is_published = 1)`;
      return access.uid
        ? { sql: `(${active} OR EXISTS (SELECT 1 FROM test_attempts pa WHERE pa.sw_revision_id = ${alias}.id AND pa.test_id = ${alias}.test_id AND pa.user_id = ?))`, params: [access.uid] }
        : { sql: active, params: [] };
    }
    // Tasks that belong to a native SW exam are only served through its revision.
    case "speaking_tasks":
      return { sql: `${alias}.slug NOT GLOB 'qe-sw-[0-9]*-s[0-9]*'`, params: [] };
    case "writing_tasks":
      return { sql: `${alias}.slug NOT GLOB 'qe-sw-[0-9]*-w[0-9]*'`, params: [] };
    case "student_reviews":
      return access.uid ? { sql: `(${alias}.is_approved = 1 OR ${alias}.user_id = ?)`, params: [access.uid] } : { sql: `${alias}.is_approved = 1`, params: [] };
    default:
      return FALSE;
  }
}

/** Columns a caller may change. Everything not listed is refused. */
function updatable(table: string, access: Access): string[] | null {
  switch (table) {
    case "profiles": return ["display_name", "target_score", "avatar_url"];
    case "test_attempts": return ["answers", "status", "correct_listening", "correct_reading", "score_listening", "score_reading", "total_score", "time_spent_seconds", "submitted_at"];
    case "vocabulary_sets": return ["title", "description"];
    case "feedback_messages": return ["read_at"];
    case "user_feedback": return access.admin ? ["status"] : null;
    case "student_reviews": return access.admin ? ["is_approved"] : null;
    case "tests": return access.admin ? ["is_published", "sort_order", "title", "description"] : null;
    case "sw_exam_reviews": return access.admin ? ["admin_status"] : null;
    default: return null;
  }
}

function insertable(table: string, row: Row, access: Access): boolean {
  const own = !!access.uid && row.user_id === access.uid;
  if (OWNED.has(table)) return own;
  switch (table) {
    case "vocabulary_set_items": return !!access.uid; // ownership of the set is checked in SQL
    case "user_feedback": return row.user_id == null || own;
    case "feedback_messages": return access.admin || (own && !row.from_admin);
    case "student_reviews": return own && !row.is_approved;
    case "referral_events": return (row.event === "visit" || row.event === "signup") && (row.user_id == null || own);
    default: return false;
  }
}

/** Throws unless the write is allowed; returns the extra SQL condition on the affected rows. */
export function writable(query: Query, alias: string, access: Access): Sql {
  if (access.service) return TRUE;
  const { table, op } = query, values = query.values ?? [];
  const deny = () => new AccessError(`Not allowed: ${op} ${table}`);
  if (op === "insert" || op === "upsert") {
    if (!values.length || values.length > 200 || !values.every((row) => insertable(table, row, access))) throw deny();
    if (op === "upsert" && !UPSERTABLE.has(table)) throw deny();
    return table === "vocabulary_set_items" ? ownsSet(`${alias}.set_id`, access) : TRUE;
  }
  if (op === "update") {
    const allowed = updatable(table, access), changed = Object.keys(values[0] ?? {});
    if (!allowed || !changed.length || changed.some((c) => !allowed.includes(c))) throw deny();
    if (OWNED.has(table)) return mine(`${alias}.user_id`, access);
    if (table === "profiles") return mine(`${alias}.id`, access);
    return readable(table, alias, access);
  }
  if (table === "vocabulary_set_items") return ownsSet(`${alias}.set_id`, access);
  if (OWNED.has(table)) return mine(`${alias}.user_id`, access);
  throw deny();
}
