import raw from "../../../content/shorts/videos.json";
import { TOPICS, type ShortVideo } from "./types";

const ALL = raw as ShortVideo[];

/** Every clip, interleaved by topic so the "Tất cả" feed mixes subjects instead of running one topic at a time. */
export function getShorts(): ShortVideo[] {
  const byTopic = TOPICS.map((t) => ALL.filter((v) => v.topic === t.slug));
  const out: ShortVideo[] = [];
  const longest = Math.max(0, ...byTopic.map((l) => l.length));
  for (let i = 0; i < longest; i++) {
    for (const list of byTopic) if (list[i]) out.push(list[i]);
  }
  return out;
}
