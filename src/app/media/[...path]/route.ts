import { env } from "cloudflare:workers";
import { findClip } from "@/lib/server-media";

export const dynamic = "force-dynamic";
type Context = { params: Promise<{ path: string[] }> };

function headersOf(object: R2Object) {
  const headers = new Headers();
  object.writeHttpMetadata(headers);
  headers.set("ETag", object.httpEtag);
  return finish(headers);
}
function finish(headers: Headers) {
  headers.set("Accept-Ranges", "bytes");
  headers.set("X-Content-Type-Options", "nosniff");
  // Paths are content-addressed or replaced under a new name, so files never change.
  headers.set("Cache-Control", "public, max-age=31536000, immutable");
  return headers;
}
const missing = () => new Response("Not found", { status: 404, headers: { "Cache-Control": "public, max-age=60" } });
const keyOf = async ({ params }: Context) => (await params).path.map(decodeURIComponent).join("/");

/** Clips packed into a larger object. They are a few KB, so they are read whole. */
async function clip(key: string, range: [string, string] | null, body: boolean) {
  const at = key.startsWith("speech/") || key.startsWith("words/") ? await findClip(key) : null;
  if (!at) return missing();
  const headers = finish(new Headers({ "Content-Type": "audio/mpeg", ETag: `"${at.pack}-${at.start}"` }));
  const start = !range ? 0 : range[0] ? Number(range[0]) : Math.max(0, at.bytes - Number(range[1]));
  const end = range?.[0] && range[1] ? Math.min(Number(range[1]), at.bytes - 1) : at.bytes - 1;
  if (start > end) return new Response(null, { status: 416, headers: { "Content-Range": `bytes */${at.bytes}` } });
  headers.set("Content-Length", String(end - start + 1));
  if (range) headers.set("Content-Range", `bytes ${start}-${end}/${at.bytes}`);
  if (!body) return new Response(null, { headers });
  const part = await env.MEDIA.get(at.pack, { range: { offset: at.start + start, length: end - start + 1 } });
  return part ? new Response(part.body, { status: range ? 206 : 200, headers }) : missing();
}

export async function HEAD(_: Request, context: Context) {
  const key = await keyOf(context);
  const object = await env.MEDIA.head(key);
  if (!object) return clip(key, null, false);
  const headers = headersOf(object);
  headers.set("Content-Length", String(object.size));
  return new Response(null, { headers });
}

export async function GET(request: Request, context: Context) {
  const key = await keyOf(context);
  const [, from, to] = /^bytes=(\d*)-(\d*)$/.exec(request.headers.get("range") ?? "") ?? [];
  if (from || to) { // audio players (Safari above all) ask for byte ranges
    const head = await env.MEDIA.head(key);
    if (!head) return clip(key, [from, to], true);
    const start = from ? Number(from) : Math.max(0, head.size - Number(to));
    const end = from && to ? Math.min(Number(to), head.size - 1) : head.size - 1;
    if (start > end) return new Response(null, { status: 416, headers: { "Content-Range": `bytes */${head.size}` } });
    const part = await env.MEDIA.get(key, { range: { offset: start, length: end - start + 1 } });
    if (!part) return missing();
    const headers = headersOf(part);
    headers.set("Content-Range", `bytes ${start}-${end}/${head.size}`);
    headers.set("Content-Length", String(end - start + 1));
    return new Response(part.body, { status: 206, headers });
  }
  const object = await env.MEDIA.get(key, { onlyIf: request.headers });
  if (!object) return clip(key, null, true);
  if (!("body" in object)) return new Response(null, { status: 304, headers: headersOf(object) });
  const headers = headersOf(object);
  headers.set("Content-Length", String(object.size));
  return new Response((object as R2ObjectBody).body, { headers });
}
