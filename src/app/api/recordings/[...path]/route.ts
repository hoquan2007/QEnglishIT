import { env } from "cloudflare:workers";
import { sameOrigin } from "@/lib/auth/request";
import { currentSession } from "@/lib/auth/session";

export const dynamic = "force-dynamic";
type Context = { params: Promise<{ path: string[] }> };
const MAX_BYTES = 25 * 1024 * 1024;
const fail = (status: number, message: string) => Response.json({ error: { message } }, { status, headers: { "Cache-Control": "no-store" } });

/** Recordings are private: the first path segment is the owner's id. */
async function ownKey({ params }: Context) {
  const path = (await params).path.map(decodeURIComponent), uid = (await currentSession())?.user.id;
  return uid && path[0] === uid && path.length > 1 && path.every((p) => /^[\w.-]+$/.test(p) && !/^\.+$/.test(p)) ? path.join("/") : null;
}

export async function GET(_: Request, context: Context) {
  const key = await ownKey(context);
  if (!key) return fail(403, "Not allowed");
  const object = await env.RECORDINGS.get(key);
  if (!object) return fail(404, "Not found");
  return new Response(object.body, { headers: { "Content-Type": object.httpMetadata?.contentType ?? "application/octet-stream", "Content-Length": String(object.size), "Cache-Control": "private, no-store", "X-Content-Type-Options": "nosniff" } });
}

export async function PUT(request: Request, context: Context) {
  if (!sameOrigin(request)) return fail(403, "Not allowed");
  const key = await ownKey(context);
  if (!key) return fail(403, "Not allowed");
  const contentType = request.headers.get("content-type") ?? "";
  if (!/^(audio|video)\/(webm|ogg|mp4|mpeg|wav|aac|x-m4a)\b/.test(contentType)) return fail(415, "Unsupported recording type");
  if (Number(request.headers.get("content-length") ?? 0) > MAX_BYTES) return fail(413, "Recording is too large");
  const body = await request.arrayBuffer();
  if (!body.byteLength || body.byteLength > MAX_BYTES) return fail(413, "Recording is empty or too large");
  // Never replaces an earlier recording.
  const stored = await env.RECORDINGS.put(key, body, { httpMetadata: { contentType }, onlyIf: new Headers({ "If-None-Match": "*" }) });
  return stored ? Response.json({ ok: true }) : fail(409, "The resource already exists");
}
