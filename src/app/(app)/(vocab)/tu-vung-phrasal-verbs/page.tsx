import { FamilyPage } from "@/components/vocab/FamilyPage";

export const metadata = { title: "Phrasal verbs" };
export const revalidate = 300;

export default function Page() {
  return <FamilyPage family="phrasal" />;
}
