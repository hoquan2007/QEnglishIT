import { FamilyPage } from "@/components/vocab/FamilyPage";

export const metadata = { title: "5000 từ vựng tiếng Anh phổ thông" };
export const revalidate = 300;

export default function Page() {
  return <FamilyPage family="5000" />;
}
