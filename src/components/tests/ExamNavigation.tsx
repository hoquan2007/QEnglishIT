import Link from "next/link";
import { EXAM_LABELS, EXAM_LINKS } from "@/lib/exam-catalog";

export function ExamNavigation() {
  return (
    <nav aria-label="Nhóm đề thi" className="mb-5 flex flex-wrap gap-2">
      <Link href="/luyen-de-toeic" className="chip">Tất cả đề</Link>
      {EXAM_LINKS.map(type => <Link key={type} href={`/de-thi/${type}`} className="chip">{EXAM_LABELS[type]}</Link>)}
    </nav>
  );
}
