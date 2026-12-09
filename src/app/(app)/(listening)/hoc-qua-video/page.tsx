import { Clapperboard } from "lucide-react";
import { PageHero } from "@/components/PageHero";
import { VideoAnalyzer } from "@/components/video/VideoAnalyzer";

export const metadata = {
  title: "Học tiếng Anh qua video với AI",
  description: "Dán link video YouTube hoặc Vimeo, AI chọn ra các cụm từ, mẫu câu và từ vựng thông dụng trong video để bạn học.",
};

export default function Page() {
  return (
    <>
      <PageHero
        badge="AI · Học qua video"
        icon={<Clapperboard className="h-3.5 w-3.5" />}
        title={<>Học tiếng Anh qua <span className="text-ui-brand-bright">video bạn thích</span></>}
        desc="Dán link video tiếng Anh (YouTube, Shorts, Vimeo…). AI đọc lời thoại, chọn ra cụm từ hay, câu thông dụng và từ vựng đáng học, kèm mốc thời gian để bạn nghe lại đúng đoạn đó."
      />
      <VideoAnalyzer />
    </>
  );
}
