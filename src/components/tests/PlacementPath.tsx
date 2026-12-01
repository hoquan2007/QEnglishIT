import Link from "next/link";
import type { getPlacementResult, PLACEMENT_SKILLS } from "@/lib/test-answers";

const resources: Record<(typeof PLACEMENT_SKILLS)[number], { label: string; href: string }> = {
  grammar: { label: "Ngữ pháp", href: "/ngu-phap-toeic" },
  vocabulary: { label: "Từ vựng", href: "/tu-vung-tieng-anh" },
  reading: { label: "Đọc hiểu", href: "/luyen-doc-toeic" },
  listening: { label: "Nghe hiểu", href: "/luyen-nghe-tieng-anh" },
};

export function PlacementPath({ result }: { result: NonNullable<ReturnType<typeof getPlacementResult>> }) {
  const priorities = result.skills.filter(s => s.correct / s.total < 0.7);
  const recommended = priorities.length ? priorities : result.skills;
  return (
    <section className="card my-4 space-y-4 p-5" aria-label="Lộ trình học cá nhân">
      <h2 className="text-lg font-bold">Kết quả đầu vào và lộ trình học</h2>
      <p className="text-sm text-ui-muted">{result.correct}/{result.total} câu đúng · Đã trả lời {result.answered}/{result.total} câu</p>
      {result.estimatedLevel ? <div className="rounded-xl bg-ui-brand-tint p-4">
        <p className="text-xl font-bold">CEFR tham khảo: {result.estimatedLevel}</p>
        <p className="mt-1 text-sm">Mục tiêu học tiếp: {result.studyLevel}</p>
        <p className="mt-2 text-xs text-ui-muted">Quy tắc nội bộ: đạt ít nhất 70% ở từng mức liên tiếp từ A1, với ít nhất 8 câu mỗi mức. Kết quả chưa được chuẩn hóa CEFR và không đo đủ bốn kỹ năng.</p>
      </div> : <p className="text-sm text-ui-muted">{result.mode === "practice" ? "Chế độ luyện tập không dùng để ước tính CEFR." : "Chưa đủ dữ liệu để ước tính CEFR: cần bài thi 60 câu có đủ năm mức độ và ít nhất một câu đã trả lời."}</p>}
      {result.tiers.some(t => t.total > 0) && <div className="grid grid-cols-2 gap-2 sm:grid-cols-5">
        {result.tiers.filter(t => t.total > 0).map(t => <div key={t.level} className="rounded-lg bg-ui-canvas p-3 text-sm"><b>{t.level}</b><p>{t.correct}/{t.total} · {Math.round(100 * t.correct / t.total)}%</p></div>)}
      </div>}
      <h3 className="font-semibold">{priorities.length ? "Ưu tiên cải thiện" : "Ôn luyện tiếp"}</h3>
      {recommended.length ? <ol className="space-y-2">
        {recommended.map(s => <li key={s.skill} className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-ui-line p-3 text-sm">
          <span>{resources[s.skill].label} · {s.correct}/{s.total} câu ({Math.round(s.correct / s.total * 100)}%)</span>
          <Link className="text-ui-brand-text underline" href={resources[s.skill].href}>Ôn {resources[s.skill].label.toLowerCase()}</Link>
        </li>)}
      </ol> : <div><p className="mb-2 text-sm text-ui-muted">Chưa đủ dữ liệu theo kỹ năng để cá nhân hóa. Bạn có thể ôn các chủ đề chung sau.</p><div className="flex flex-wrap gap-2">{Object.values(resources).map(r => <Link className="chip" key={r.href} href={r.href}>{r.label}</Link>)}</div></div>}
      <Link className="btn btn-outline" href="/de-thi/cefr_placement">Danh sách kiểm tra đầu vào</Link>
    </section>
  );
}
