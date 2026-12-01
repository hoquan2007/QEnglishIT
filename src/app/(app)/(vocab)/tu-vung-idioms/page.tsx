import { FamilyPage } from "@/components/vocab/FamilyPage";

export const metadata = { title: "Idioms — Thành ngữ tiếng Anh" };
export const revalidate = 300;

export default function Page() {
  return <FamilyPage family="idioms" />;
}
