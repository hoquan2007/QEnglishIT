import { readJson, sameOrigin } from "@/lib/auth/request";
import { currentSession } from "@/lib/auth/session";
import { d1 } from "@/lib/db/d1";
import { rpc, run } from "@/lib/db/engine";
import { failure, type Query, type Row } from "@/lib/db/query";

export const dynamic = "force-dynamic";

/** Database access for components in the browser. src/lib/db/policy.ts decides what each caller may touch. */
export async function POST(request: Request) {
  const reply = (body: object, status = 200) => Response.json(body, { status, headers: { "Cache-Control": "no-store" } });
  if (!sameOrigin(request)) return reply(failure("Cross-site request refused"), 403);
  const body = await readJson(request, 1_500_000);
  if (!body) return reply(failure("Invalid request"), 400);
  const session = await currentSession();
  const access = { uid: session?.user.id ?? null, admin: session?.admin ?? false };
  if (typeof body.rpc === "string") return reply(await rpc(d1, body.rpc, (body.args ?? {}) as Row, access));
  const query = body.query as Query | undefined;
  if (!query || typeof query.table !== "string" || !Array.isArray(query.filters) || !Array.isArray(query.order)
    || !["select", "insert", "update", "upsert", "delete"].includes(query.op)) return reply(failure("Invalid query"), 400);
  // The browser never needs long lists; keep one request from reading whole tables.
  return reply(await run(d1, { ...query, limit: Math.min(query.limit ?? 1000, 1000) }, access));
}
