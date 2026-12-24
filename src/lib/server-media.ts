import { env } from "cloudflare:workers";

/** Where a public file lives: its own R2 object, or a slice of a pack of speech clips. */
export async function findClip(path: string) {
  return env.DB.prepare("SELECT pack, start, bytes FROM media_clips WHERE path = ?").bind(path).first<{ pack: string; start: number; bytes: number }>();
}
