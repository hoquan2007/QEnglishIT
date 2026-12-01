import Link from "next/link";
import type { Test } from "@/lib/types";
import { EXAM_LABELS, EXAM_LINKS, examType } from "@/lib/exam-catalog";

/** Exam-type chips. Only types that have published tests are linked, so no chip leads to an empty list. */
export function ExamNavigation({ tests, active = "all" }: { tests: Pick<Test, "exam_type">[]; active?: string }) {
  const present = new Set(tests.map(examType));
  return (
    <nav aria-label="Nhóm đề thi" className="mb-5 flex flex-wrap gap-2">
      <Link href="/luyen-de-toeic" className="chip" data-active={active === "all"} aria-current={active === "all" ? "page" : undefined}>Tất cả đề</Link>
      {EXAM_LINKS.filter(type => present.has(type)).map(type => (
        <Link key={type} href={`/de-thi/${type}`} className="chip" data-active={active === type} aria-current={active === type ? "page" : undefined}>{EXAM_LABELS[type]}</Link>
      ))}
    </nav>
  );
}
