/** Browsers send Origin on every cross-site POST/PUT; refuse the ones that are not ours. */
export function sameOrigin(request: Request) {
  const origin = request.headers.get("origin");
  return !origin ? request.headers.get("sec-fetch-site") !== "cross-site" : origin === new URL(request.url).origin;
}

export async function readJson(request: Request, maxBytes: number): Promise<Record<string, unknown> | null> {
  if (Number(request.headers.get("content-length") ?? 0) > maxBytes) return null;
  try {
    const text = await request.text();
    if (text.length > maxBytes) return null;
    const value: unknown = JSON.parse(text);
    return value && typeof value === "object" && !Array.isArray(value) ? (value as Record<string, unknown>) : null;
  } catch {
    return null;
  }
}
