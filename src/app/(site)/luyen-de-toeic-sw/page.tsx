import Link from "next/link";
import { swCatalog } from "@/lib/sw-catalog";

export const metadata = { title: "Đề luyện TOEIC Speaking & Writing" };

export default function Page() {
  return <div className="mx-auto max-w-4xl px-4 py-10">
    <h1 className="text-3xl font-extrabold">Đề luyện TOEIC Speaking &amp; Writing</h1>
    <Link className="btn btn-primary mt-4" href="/de-thi/toeic_sw">Đề thi Speaking &amp; Writing đã phát hành</Link>
    <p className="my-4 text-ui-muted">11 câu nói (20 phút) và 8 câu viết (60 phút). Đề thực hành gốc, đang chờ phản biện độc lập. Cảnh tranh bằng văn bản, câu hỏi nghe bằng giọng tổng hợp và phản hồi tự đánh giá.</p>
    <div className="grid gap-4 sm:grid-cols-2">
      {swCatalog.map((exam, i) => <Link key={exam.slug} className="card block p-6 hover:shadow-lg" href={`/luyen-de-toeic-sw/${exam.slug}`}>
        <h2 className="text-xl font-bold">Đề {String(i + 1).padStart(2, "0")}</h2>
        <p className="mt-2 text-ui-muted">19 câu · 80 phút · Độ khó {exam.difficulty}/5</p>
      </Link>)}
    </div>
  </div>;
}
