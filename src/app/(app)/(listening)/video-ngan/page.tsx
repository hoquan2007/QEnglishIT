import { ShortsFeed } from "@/components/shorts/ShortsFeed";
import { getShorts } from "@/lib/shorts/catalog";

export const metadata = {
  title: "Video ngắn học tiếng Anh – phụ đề song ngữ Anh Việt",
  description:
    "Lướt video ngắn kiểu TikTok, Reels về giao tiếp tiếng Anh hằng ngày, hài hước, du lịch, công sở… kèm phụ đề song ngữ Anh – Việt chạy theo lời nói, lặp câu và chỉnh tốc độ.",
};

export default async function Page({ searchParams }: { searchParams: Promise<{ v?: string | string[] }> }) {
  const { v } = await searchParams;
  return <ShortsFeed videos={getShorts()} initialKey={typeof v === "string" ? v : undefined} />;
}
