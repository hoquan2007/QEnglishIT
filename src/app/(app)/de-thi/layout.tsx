import { SectionShell } from "@/components/SectionShell";
import { EXAM_LABELS, EXAM_LINKS } from "@/lib/exam-catalog";

export default function Layout({ children }: { children: React.ReactNode }) {
  return <SectionShell brandSubtitle="Luyện thi tiếng Anh" title="Đề thi" groups={[{ heading: "Luyện đề", items: [
    { href: "/luyen-de-toeic", label: "Tất cả đề thi", icon: "FileStack" },
    ...EXAM_LINKS.map(type => ({ href: `/de-thi/${type}`, label: EXAM_LABELS[type], icon: "FileStack" as const })),
    { href: "/luyen-de-toeic/tien-do", label: "Tiến độ luyện đề", icon: "BarChart3" },
  ] }]}>{children}</SectionShell>;
}
