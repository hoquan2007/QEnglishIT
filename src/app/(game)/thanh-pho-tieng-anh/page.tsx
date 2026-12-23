import { EnglishCity } from "@/components/game/EnglishCity";

export const metadata = {
  title: "English City – Game nhập vai học tiếng Anh giao tiếp",
  description: "Nhập vai một nhân vật trong thành phố 3D nói tiếng Anh: gọi cà phê, đi chợ, phỏng vấn, lái xe và trò chuyện với cư dân bằng giọng nói của bạn.",
};

export const dynamic = "force-dynamic"; // reads a Worker secret

export default function Page() {
  return <EnglishCity aiReady={Boolean(process.env.ANTHROPIC_API_KEY)} />;
}
