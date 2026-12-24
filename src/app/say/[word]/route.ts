import { env } from "cloudflare:workers";
import { mediaUrl } from "@/lib/media";
import { findClip } from "@/lib/server-media";
import { TAP_VOICE, tapWord } from "@/lib/tap";
import { clipPath } from "@/lib/voice-clip";

export const dynamic = "force-dynamic";

/** Recording of one tapped word: the dictionary entry's own audio, else a clip of that exact form. */
export async function GET(_: Request, { params }: { params: Promise<{ word: string }> }) {
  const word = tapWord(decodeURIComponent((await params).word));
  if (word) {
    const entry = await env.DB.prepare("SELECT audio_us_url AS url FROM vocab_words WHERE word IN (?, ?) AND audio_us_url IS NOT NULL LIMIT 1")
      .bind(word, word[0].toUpperCase() + word.slice(1)).first<{ url: string }>();
    const path = clipPath(TAP_VOICE, word);
    const url = entry?.url ?? ((await findClip(path)) ? mediaUrl(path) : null);
    if (url) return new Response(null, { status: 302, headers: { Location: url, "Cache-Control": "public, max-age=86400" } });
  }
  return new Response("Not found", { status: 404, headers: { "Cache-Control": "public, max-age=300" } });
}
