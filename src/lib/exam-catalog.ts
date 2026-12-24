import type { ExamType, Test } from "./types";

export const EXAM_LABELS: Record<ExamType, string> = {
  cefr_level: "Đề theo cấp độ A1–C1",
  toeic_full: "TOEIC Full", toeic_mini: "TOEIC Mini", toeic_listening: "TOEIC Listening",
  toeic_reading: "TOEIC Reading", toeic_part: "TOEIC theo Part", toeic_sw: "TOEIC Speaking & Writing",
  thpt: "THPT", vstep: "VSTEP", ielts_academic_reading: "IELTS Academic Reading",
  ielts_listening: "IELTS Listening", cefr_placement: "Kiểm tra đầu vào CEFR",
  grammar_test: "Kiểm tra ngữ pháp", vocab_test: "Kiểm tra từ vựng",
};

export const EXAM_LINKS = ["cefr_level", "toeic_sw", "thpt", "vstep", "ielts_academic_reading", "ielts_listening", "cefr_placement", "grammar_test", "vocab_test"] as const;

export function examType(test: Pick<Test, "exam_type">): ExamType {
  return test.exam_type ?? "toeic_full";
}

export function examRoute(value: string): { label: string; types: ExamType[] } | null {
  if (value === "ielts") return { label: "IELTS", types: ["ielts_academic_reading", "ielts_listening"] };
  if (value === "placement") value = "cefr_placement";
  if (!Object.hasOwn(EXAM_LABELS, value)) return null;
  const type = value as ExamType;
  return { label: EXAM_LABELS[type], types: [type] };
}

export function filterExamTests<T extends Pick<Test, "exam_type" | "difficulty" | "level">>(tests: T[], filter: { type: string; difficulty: string; level: string }): T[] {
  return tests.filter(t => (filter.type === "all" || examType(t) === filter.type)
    && (filter.difficulty === "all" || String(t.difficulty ?? "unknown") === filter.difficulty)
    && (filter.level === "all" || (t.level || "unknown") === filter.level));
}
