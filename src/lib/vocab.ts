import { dbPublic } from "./db/public";

export const FAMILIES: Record<string, { route: string; title: string; highlight: string; desc: string; badge: string }> = {
  toeic: { route: "/tu-vung-toeic", title: "Từ vựng TOEIC theo", highlight: "chủ đề", desc: "Từ vựng chọn lọc theo đề thi thực tế, học thông minh để nhớ lâu hơn.", badge: "Từ vựng TOEIC" },
  "1000-50-ngay": { route: "/1000-tu-vung-toeic-50-ngay", title: "1000 từ TOEIC trong", highlight: "50 ngày", desc: "Mỗi ngày 20 từ, sắp xếp từ dễ đến khó, kèm ôn tập lặp lại ngắt quãng.", badge: "Lộ trình 50 ngày" },
  "3000": { route: "/3000-tu-vung-tieng-anh-thong-dung", title: "3000 từ tiếng Anh", highlight: "thông dụng", desc: "Nền tảng từ vựng A1 – C1 cho người mới bắt đầu.", badge: "3000 từ" },
  "5000": { route: "/5000-tu-vung-tieng-anh", title: "5000 từ tiếng Anh", highlight: "phổ thông", desc: "5000 từ phổ biến nhất xếp theo tần suất, và 5000 từ đời sống, công việc, công nghệ theo 100 chủ đề.", badge: "5000 từ" },
  "mau-cau": { route: "/mau-cau-tieng-anh", title: "Mẫu câu tiếng Anh", highlight: "thông dụng", desc: "1000 câu giao tiếp hằng ngày và 500 câu IT, công nghệ. Bấm vào câu để nghe, kèm câu đáp thường gặp.", badge: "Mẫu câu" },
  ngsl: { route: "/tu-vung-ngsl", title: "NGSL Core", highlight: "2800", desc: "28 bài từ vựng tiếng Anh tổng quát theo New General Service List 1.2.", badge: "NGSL" },
  ielts: { route: "/tu-vung-ielts", title: "Từ vựng", highlight: "IELTS", desc: "Từ vựng học thuật theo các chủ đề Writing & Speaking thường gặp.", badge: "IELTS" },
  vstep: { route: "/tu-vung-vstep", title: "Từ vựng", highlight: "VSTEP", desc: "Từ vựng theo bậc năng lực VSTEP 3 – 5.", badge: "VSTEP" },
  thpt: { route: "/tu-vung-thpt", title: "Từ vựng", highlight: "THPT", desc: "Từ vựng theo chủ đề học tập lớp 10–12.", badge: "THPT" },
  business: { route: "/tu-vung-business", title: "Tiếng Anh", highlight: "thương mại", desc: "Từ vựng Business English theo chủ đề công việc và kinh doanh.", badge: "Business English" },
  phrasal: { route: "/tu-vung-phrasal-verbs", title: "Phrasal", highlight: "verbs", desc: "Cụm động từ theo động từ gốc, có nghĩa và ví dụ song ngữ.", badge: "Cụm động từ" },
  idioms: { route: "/tu-vung-idioms", title: "Thành ngữ", highlight: "tiếng Anh", desc: "Thành ngữ theo chủ đề và ngữ cảnh sử dụng.", badge: "Idioms" },
  "giao-tiep": { route: "/tu-vung-tieng-anh-giao-tiep", title: "Tiếng Anh", highlight: "giao tiếp", desc: "Cụm từ và mẫu câu theo tình huống thực tế.", badge: "Giao tiếp" },
  it: { route: "/tu-vung-tieng-anh-cntt", title: "Tiếng Anh", highlight: "CNTT", desc: "Từ vựng theo chủ đề lập trình, hạ tầng, bảo mật và dữ liệu.", badge: "Công nghệ thông tin" },
};

export async function getFamily(family: string) {
  const sb = dbPublic();
  const { data } = await sb
    .from("vocab_collections")
    .select("id, slug, title, description, color, sort_order, vocab_lessons(id, slug, title, title_vi, day_number, sort_order, vocab_lesson_words(count))")
    .eq("family", family)
    .order("sort_order");
  return (data ?? []).map((c) => ({
    ...c,
    vocab_lessons: [...(c.vocab_lessons ?? [])].sort((a, b) => a.sort_order - b.sort_order),
  }));
}
