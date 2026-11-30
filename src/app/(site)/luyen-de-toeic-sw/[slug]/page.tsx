import { notFound } from "next/navigation";
import { getSwExam, swCatalog } from "@/lib/sw-catalog";
import { SwExamRunner } from "@/components/practice/SwExamRunner";

export const metadata = { title: "Làm đề TOEIC Speaking & Writing" };
export function generateStaticParams() { return swCatalog.map(exam => ({ slug: exam.slug })); }
export default async function Page({ params }: { params: Promise<{ slug: string }> }) {
  const exam = getSwExam((await params).slug);
  if (!exam) notFound();
  return <SwExamRunner exam={exam} />;
}
