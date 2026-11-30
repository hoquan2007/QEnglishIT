import { phases, type Attempt, type SwExam } from "./sw-exam";

export type NativeAttemptRow = {
  id: string; test_id: string; sw_revision_id: string | null; status: string; answers: Record<string, string>;
};
export type NativeSession = {
  testId: string; revisionId: string; userId: string; canStart: boolean; history: Attempt[]; selectedId?: string;
};

export function mediaPath(exam: Pick<SwExam, "slug" | "revision" | "manifestSha256">, task: string, kind: "image" | "audio") {
  if (!/^qe-sw-\d{3}$/.test(exam.slug) || !/^[a-f0-9]{64}$/.test(exam.revision) ||
      !/^[a-f0-9]{64}$/.test(exam.manifestSha256 ?? "") ||
      !new RegExp("^" + exam.slug + "-[sw]\\d{2}$").test(task)) throw new Error("Invalid SW media identity");
  const suffix = task.slice(-3);
  if (kind === "image" ? !/^(s0[34]|w0[1-5])$/.test(suffix) : !/^s(0[5-9]|1[01])$/.test(suffix)) throw new Error("Unexpected SW media task");
  return `sw/${exam.slug}/${exam.revision}/${exam.manifestSha256}/${task}.${kind === "image" ? "webp" : "mp3"}`;
}

export function encodeNativeAttempt(attempt: Attempt, exam: SwExam) {
  const done = attempt.phase >= phases(exam).length;
  return {
    answers: { ...attempt.answers, ...(attempt.syncVersion ? { __sw_version: attempt.syncVersion } : {}), __sw_state: JSON.stringify(attempt) },
    status: done ? "submitted" : "in_progress",
    time_spent_seconds: Math.max(0, Math.min(4800, Math.floor((Math.min(Date.now(), attempt.deadline) - attempt.createdAt) / 1000))),
    submitted_at: done ? new Date(attempt.deadline).toISOString() : null,
  };
}

export function decodeNativeAttempt(row: NativeAttemptRow, exam: SwExam, revisionId: string): Attempt | null {
  if (row.sw_revision_id !== revisionId || !row.answers?.__sw_state) return null;
  try {
    const a = JSON.parse(row.answers.__sw_state) as Attempt;
    const count = phases(exam).length;
    if (a.id !== row.id || a.slug !== exam.slug || a.revision !== exam.revision ||
      a.manifestSha256 !== exam.manifestSha256 || a.syncVersion !== row.answers.__sw_version || (a.syncVersion !== undefined && typeof a.syncVersion !== "string") || !Number.isInteger(a.phase) || a.phase < 0 || a.phase > count ||
      ![a.createdAt, a.deadline, a.sectionDeadline].every(Number.isFinite) ||
      a.deadline < a.createdAt || a.deadline > a.createdAt + 4800000 || a.sectionDeadline < a.deadline || a.sectionDeadline > a.createdAt + 4800000 ||
      row.status !== (a.phase === count ? "submitted" : "in_progress") ||
      !validStrings(a.answers, exam.writing.map(t => t.slug)) || !validStrings(a.notes, [...exam.speaking, ...exam.writing].map(t => t.slug)) ||
      !validList(a.recorded, exam.speaking.map(t => t.slug)) || !validList(a.interrupted, exam.speaking.map(t => t.slug))) return null;
    return a;
  } catch { return null; }
}

function validStrings(value: unknown, keys: string[]) {
  return !!value && typeof value === "object" && !Array.isArray(value) && Object.entries(value).every(([key, text]) => keys.includes(key) && typeof text === "string");
}

function validList(value: unknown, keys: string[]) {
  return Array.isArray(value) && new Set(value).size === value.length && value.every(key => keys.includes(key));
}

export function recordingPath(userId: string, attemptId: string, slug: string) {
  return `${userId}/sw/${attemptId}/${slug}`;
}
