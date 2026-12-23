import { currentSession } from "@/lib/auth/session";
import { d1 } from "./d1";
import { rpc, run } from "./engine";
import { QueryBuilder, type Row } from "./query";

/** The database as the signed-in visitor of this request may see it. */
export async function dbServer() {
  const session = await currentSession();
  const access = { uid: session?.user.id ?? null, admin: session?.admin ?? false };
  return {
    auth: { getUser: async () => ({ data: { user: session?.user ?? null } }) },
    from: (table: string) => new QueryBuilder(table, (query) => run(d1, query, access)),
    rpc: (name: string, args: Row = {}) => rpc(d1, name, args, access),
  };
}

export async function getUser() {
  return (await currentSession())?.user ?? null;
}

export async function isAdmin() {
  return (await currentSession())?.admin ?? false;
}
