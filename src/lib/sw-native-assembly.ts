import { createHash } from "node:crypto";
import { mediaPath } from "./sw-native";
import type { SwExam, SpeakingTask, WritingTask, Rubric } from "./sw-exam";

type Spec = { slug: string; number: number; type: string; rubric: Rubric; prep_seconds?: number; response_seconds?: number; time_minutes?: number };
type Manifest = { slug: string; revision: string; difficulty: number; total_tasks: number; official_section_minutes: { speaking: number; writing: number }; speaking: { tasks: Spec[] }; writing: { tasks: Spec[] } };
type Revision = { revision: string; manifest_sha256: string; task_payload: string; manifest_payload: string };
const hash = (value: string) => createHash("sha256").update(value).digest("hex");

export function assembleNativeExam(slug: string, row: Revision, mediaUrl: (path: string) => string): SwExam {
  if (hash(row.task_payload) !== row.revision || hash(row.manifest_payload) !== row.manifest_sha256) throw new Error("Phiên bản SW không hợp lệ.");
  const [speaking, writing] = JSON.parse(row.task_payload) as [SpeakingTask[], WritingTask[]];
  const manifest = JSON.parse(row.manifest_payload) as Manifest;
  if (manifest.slug !== slug || manifest.revision !== row.revision || speaking.length !== 11 || writing.length !== 8 ||
      manifest.total_tasks !== 19 || manifest.official_section_minutes.speaking !== 20 || manifest.official_section_minutes.writing !== 60 ||
      manifest.speaking.tasks.length !== 11 || manifest.writing.tasks.length !== 8) throw new Error("Danh sách câu hỏi SW không hợp lệ.");
  function task<T extends SpeakingTask | WritingTask>(item: T, spec: Spec, index: number, section: T["section"]): T {
    if (!spec || item.slug !== spec.slug || item.slug !== `${slug}-${section === "speaking" ? "s" : "w"}${String(index + 1).padStart(2, "0")}` ||
        item.task_type !== spec.type || spec.number !== index + 1 || !spec.rubric?.criteria?.length) throw new Error("Câu hỏi SW không khớp manifest.");
    if ("prep_seconds" in item ? spec.prep_seconds !== item.prep_seconds || spec.response_seconds !== item.response_seconds : spec.time_minutes !== item.time_minutes) throw new Error("Thời gian SW không khớp manifest.");
    return { ...item, section, number: spec.number, rubric: spec.rubric };
  }
  const media: Record<string, string> = {};
  const exam: SwExam = { slug, revision: row.revision, manifestSha256: row.manifest_sha256, difficulty: manifest.difficulty,
    speaking: speaking.map((item, i) => task(item, manifest.speaking.tasks[i], i, "speaking")),
    writing: writing.map((item, i) => task({ ...item, keywords: item.keywords ?? [] }, manifest.writing.tasks[i], i, "writing")), media };
  for (const [items, kind] of [[exam.speaking.slice(2, 4), "image"], [exam.writing.slice(0, 5), "image"], [exam.speaking.slice(4), "audio"]] as const) {
    for (const item of items) media[item.slug] = mediaUrl(mediaPath(exam, item.slug, kind));
  }
  return exam;
}
