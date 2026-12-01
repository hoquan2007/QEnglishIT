import { SectionShell } from "@/components/SectionShell";
import { EXAM_LABELS, EXAM_LINKS, examType } from "@/lib/exam-catalog";
import { getTests } from "@/lib/queries";

export default async function Layout({ children }: { children: React.ReactNode }) {
  // Only link exam types that have published tests, so the sidebar never leads to an empty list.
  const present = new Set((await getTests()).map(examType));
  return <SectionShell brandSubtitle="Luyện thi tiếng Anh" title="Đề thi" groups={[{ heading: "Luyện đề", items: [
    { href: "/luyen-de-toeic", label: "Tất cả đề thi", icon: "FileStack" },
    ...EXAM_LINKS.filter(type => present.has(type)).map(type => ({ href: `/de-thi/${type}`, label: EXAM_LABELS[type], icon: "FileStack" as const })),
    { href: "/luyen-de-toeic/tien-do", label: "Tiến độ luyện đề", icon: "BarChart3" },
  ] }]}>{children}</SectionShell>;
}
