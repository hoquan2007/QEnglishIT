export type Rubric = { max: number; criteria: string[]; guide: string };
type BaseTask = { slug: string; task_type: string; title: string; prompt: string; image_description: string | null; sample_answer: string; tips_md: string; rubric: Rubric; number: number };
export type SpeakingTask = BaseTask & { section: "speaking"; prep_seconds: number; response_seconds: number };
export type WritingTask = BaseTask & { section: "writing"; keywords: string[]; time_minutes: number };
export type SwExam = { slug: string; revision: string; manifestSha256?: string; media?: Record<string, string>; difficulty: number; speaking: SpeakingTask[]; writing: WritingTask[] };
export type Phase = { kind: "preview" | "question" | "prep" | "record" | "directions" | "write"; section: "speaking" | "writing"; seconds: number; task: number; repeat?: number };
export type Attempt = {
  id: string; slug: string; revision: string; manifestSha256?: string; syncVersion?: string; createdAt: number; phase: number; deadline: number; sectionDeadline: number;
  answers: Record<string, string>; recorded: string[]; interrupted: string[]; notes: Record<string, string>;
};
export const SECTION_SECONDS = { speaking: 1200, writing: 3600 } as const;
export function phases(exam: SwExam): Phase[] {
  const result: Phase[] = [];
  exam.speaking.forEach((task, i) => {
    if (i === 7) result.push({ kind: "preview", section: "speaking", seconds: 45, task: i });
    if (i >= 4 && (i <= 9 || exam.media)) result.push({ kind: "question", section: "speaking", seconds: i === 9 ? 45 : 25, task: i, repeat: i === 9 ? 2 : 1 });
    result.push({ kind: "prep", section: "speaking", seconds: task.prep_seconds, task: i });
    result.push({ kind: "record", section: "speaking", seconds: task.response_seconds, task: i });
  });
  result.push({ kind: "directions", section: "writing", seconds: 120, task: 0 });
  [480, 600, 600, 1800].forEach((seconds, i) => result.push({ kind: "write", section: "writing", seconds, task: [0, 5, 6, 7][i] }));
  return result;
}
export function createAttempt(exam: SwExam, id: string, now: number): Attempt {
  return { id, slug: exam.slug, revision: exam.revision, ...(exam.manifestSha256 ? { manifestSha256: exam.manifestSha256, syncVersion: id } : {}), createdAt: now, phase: 0, deadline: now + phases(exam)[0].seconds * 1000, sectionDeadline: now + SECTION_SECONDS.speaking * 1000, answers: {}, recorded: [], interrupted: [], notes: {} };
}
export function advance(attempt: Attempt, timeline: Phase[], at: number): Attempt {
  const current = timeline[attempt.phase];
  if (!current) return attempt;
  let phase = attempt.phase + 1;
  if (at >= attempt.sectionDeadline) {
    while (timeline[phase]?.section === current.section) phase++;
  }
  const next = timeline[phase];
  if (!next) return { ...attempt, phase, deadline: at };
  const sectionDeadline = next.section === current.section ? attempt.sectionDeadline : at + SECTION_SECONDS[next.section] * 1000;
  return { ...attempt, phase, sectionDeadline, deadline: Math.min(at + next.seconds * 1000, sectionDeadline) };
}
export function markInterrupted(attempt: Attempt, slug: string): Attempt {
  return { ...attempt, interrupted: [...new Set([...attempt.interrupted, slug])] };
}
export function recover(attempt: Attempt, exam: SwExam, now: number): Attempt {
  const timeline = phases(exam);
  let state = attempt;
  while (timeline[state.phase] && state.deadline <= now) {
    const phase = timeline[state.phase];
    if (phase.kind === "record") state = markInterrupted(state, exam.speaking[phase.task].slug);
    state = advance(state, timeline, state.deadline);
  }
  return state;
}
export function information(prompt: string) {
  const before = prompt.split("Caller:")[0];
  const title = before.indexOf("**");
  return (title >= 0 ? before.slice(title) : before).trim();
}
export function spokenQuestion(task: SpeakingTask) {
  return task.prompt.includes("Caller:") ? task.prompt.split("Caller:").slice(1).join("Caller:").trim() : task.prompt;
}
export function wordCount(text: string) {
  return (text.trim().match(/\S+/g) ?? []).length;
}
