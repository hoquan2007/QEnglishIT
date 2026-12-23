import { d1 } from "./d1";
import { rpc, run } from "./engine";
import { QueryBuilder, type Row } from "./query";

const ANONYMOUS = { uid: null, admin: false };

/**
 * Signed-out view of the database, for public content.
 * Because it never touches `cookies()`, pages using it can be cached instead of
 * being rendered on every request. Never use it for per-user data.
 */
export function dbPublic() {
  return {
    from: (table: string) => new QueryBuilder(table, (query) => run(d1, query, ANONYMOUS)),
    rpc: (name: string, args: Row = {}) => rpc(d1, name, args, ANONYMOUS),
  };
}
