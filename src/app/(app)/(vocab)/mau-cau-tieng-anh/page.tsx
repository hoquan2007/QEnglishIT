import { FamilyPage } from "@/components/vocab/FamilyPage";

export const metadata = { title: "1500 mẫu câu tiếng Anh giao tiếp và công nghệ" };
export const revalidate = 300;

export default function Page() {
  return <FamilyPage family="mau-cau" />;
}
