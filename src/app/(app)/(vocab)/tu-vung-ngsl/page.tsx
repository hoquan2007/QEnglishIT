import { FamilyPage } from "@/components/vocab/FamilyPage";

export const metadata = { title: "NGSL Core 2800" };
export const revalidate = 300;

export default function Page() {
  return <FamilyPage family="ngsl" />;
}
