import { FamilyPage } from "@/components/vocab/FamilyPage";

export const metadata = { title: "Business English" };
export const revalidate = 300;

export default function Page() {
  return <FamilyPage family="business" />;
}
