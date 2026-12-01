import { createHash } from "node:crypto";
import s1 from "../../content/speaking/qe-sw-001.json";
import w1 from "../../content/writing/qe-sw-001.json";
import m1 from "../../content/tests/_specs/qe-sw-001.manifest.json";
import s2 from "../../content/speaking/qe-sw-002.json";
import w2 from "../../content/writing/qe-sw-002.json";
import m2 from "../../content/tests/_specs/qe-sw-002.manifest.json";
import type { SwExam } from "./sw-exam";

const sources = [[s1, w1, m1], [s2, w2, m2]] as const;
function assemble([speaking, writing, manifest]: typeof sources[number]): SwExam {
  const revision = createHash("sha256").update(JSON.stringify([speaking, writing])).digest("hex");
  if (revision !== manifest.revision || speaking.length !== 11 || writing.length !== 8 || manifest.total_tasks !== 19 ||
      manifest.official_section_minutes.speaking !== 20 || manifest.official_section_minutes.writing !== 60) {
    throw new Error("Invalid TOEIC SW manifest: " + manifest.slug);
  }
  return {
    slug: manifest.slug, revision, difficulty: manifest.difficulty,
    speaking: speaking.map((task, i) => {
      const spec = manifest.speaking.tasks[i];
      if (spec.slug !== task.slug || spec.number !== i + 1 || spec.type !== task.task_type ||
          spec.prep_seconds !== task.prep_seconds || spec.response_seconds !== task.response_seconds) throw new Error("Invalid speaking task " + task.slug);
      return { ...task, section: "speaking", number: spec.number, rubric: spec.rubric };
    }),
    writing: writing.map((task, i) => {
      const spec = manifest.writing.tasks[i];
      if (spec.slug !== task.slug || spec.number !== i + 1 || spec.type !== task.task_type ||
          spec.time_minutes !== task.time_minutes) throw new Error("Invalid writing task " + task.slug);
      return { ...task, keywords: task.keywords ?? [], section: "writing", number: spec.number, rubric: spec.rubric };
    }),
  };
}
export const swCatalog = sources.map(assemble);
export function getSwExam(slug: string) { return swCatalog.find(exam => exam.slug === slug); }
