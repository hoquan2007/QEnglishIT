import Link from "next/link";
import { notFound } from "next/navigation";
import { FileStack } from "lucide-react";
import { PageHero } from "@/components/PageHero";
import { ExamNavigation } from "@/components/tests/ExamNavigation";
import { PlacementPath } from "@/components/tests/PlacementPath";
import { TestGrid } from "@/components/tests/TestGrid";
import { examRoute, examType } from "@/lib/exam-catalog";
import { getMyAttempts, getTestGroups, getTests } from "@/lib/queries";
import { getPlacementResult } from "@/lib/test-answers";

export async function generateMetadata({ params }: { params: Promise<{ exam_type: string }> }) {
  const route = examRoute((await params).exam_type);
  return { title: route ? `Luyện đề ${route.label}` : "Đề thi" };
}

export default async function Page({ params }: { params: Promise<{ exam_type: string }> }) {
  const route = examRoute((await params).exam_type);
  if (!route) notFound();
  const allTests = await getTests();
  const tests = allTests.filter(t => route.types.includes(examType(t)));
  const placement = route.types.includes("cefr_placement");
  const latest = placement ? (await getMyAttempts()).filter(a => a.mode === "exam" && a.status === "submitted" && a.submitted_at && tests.some(t => t.id === a.test_id)).sort((a, b) => b.submitted_at!.localeCompare(a.submitted_at!))[0] : undefined;
  const previousTest = tests.find(t => t.id === latest?.test_id);
  const result = latest && previousTest ? getPlacementResult(previousTest, (await getTestGroups(previousTest.id, latest.parts)).flatMap(g => g.questions), latest.answers, latest.mode) : null;
  return <>
    <PageHero badge="Luyện đề" icon={<FileStack className="h-3.5 w-3.5" />} title={route.label} desc={placement ? "Kiểm tra đầu vào 60 câu trong 40 phút để nhận gợi ý lộ trình dựa trên kết quả." : `${tests.length} đề đã xuất bản. Chọn đề để thi thử hoặc luyện tập.`} />
    <ExamNavigation tests={allTests} active={route.types.length === 1 ? route.types[0] : ""} />
    {placement && result && latest && previousTest && <>
      <p className="text-sm text-ui-muted">Bài thi gần nhất: {previousTest.title} · <Link className="text-ui-brand-text underline" href={`/luyen-de-toeic/${previousTest.slug}?review=${latest.id}`}>Xem lại kết quả</Link></p>
      <PlacementPath result={result} />
    </>}
    {placement && !result && <p className="card mb-4 p-4 text-sm text-ui-muted">Hoàn thành bài kiểm tra để nhận lộ trình học. Đăng nhập để lưu kết quả và xem lại trên trang này.</p>}
    <TestGrid tests={tests} />
  </>;
}
