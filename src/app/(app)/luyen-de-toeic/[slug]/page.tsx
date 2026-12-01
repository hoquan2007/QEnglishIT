import { notFound, redirect } from "next/navigation";
import { SwExamRunner } from "@/components/practice/SwExamRunner";
import { loadNativeSw } from "@/lib/sw-native-server";
import { getTestBySlug, getTestGroups } from "@/lib/queries";
import { TestRunner } from "@/components/tests/TestRunner";
import { supabaseServer } from "@/lib/supabase/server";
import type { Attempt } from "@/lib/types";
import { getToeicParts } from "@/lib/toeic";

export const metadata = { title: "Làm đề TOEIC – Thi thử và luyện tập" };

export default async function Page({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ mode?: string; parts?: string; time?: string; review?: string; resume?: string }>;
}) {
  const { slug } = await params;
  const sp = await searchParams;
  const publicTest = await getTestBySlug(slug);
  let test = publicTest;
  let initialAttempt: Attempt | undefined;
  const requestedAttemptId = sp.review ?? sp.resume;
  if (requestedAttemptId) {
    const sb = await supabaseServer();
    const { data: { user } } = await sb.auth.getUser();
    if (!user) notFound();
    const { data } = await sb.from("test_attempts").select("*")
      .eq("id", requestedAttemptId).eq("user_id", user.id)
      .eq("status", sp.review ? "submitted" : "in_progress").maybeSingle();
    if (!data) notFound();
    if (!test && data.sw_revision_id) {
      const { data: historical } = await sb.from("tests").select("*").eq("id", data.test_id).eq("slug", slug).maybeSingle();
      test = historical;
    }
    if (!test || data.test_id !== test.id) notFound();
    initialAttempt = data as Attempt;
  }
  if (!test) notFound();
  if (test.exam_type === "toeic_sw" && (initialAttempt?.sw_revision_id || (!initialAttempt && test.sw_revision_id))) {
    const sb = await supabaseServer();
    const { data: { user } } = await sb.auth.getUser();
    if (!user) redirect(`/login?next=${encodeURIComponent(`/luyen-de-toeic/${slug}`)}`);
    const revisionId = initialAttempt?.sw_revision_id ?? test.sw_revision_id!;
    const props = await loadNativeSw(test, revisionId, user.id, publicTest?.sw_revision_id === revisionId, requestedAttemptId);
    return <SwExamRunner key={`${revisionId}-${requestedAttemptId ?? "new"}`} {...props} />;
  }
  const availableParts = getToeicParts(test);
  const requestedParts = sp.parts?.split(",").map(Number).filter((part) => part >= 1 && part <= 7);
  const groups = await getTestGroups(test.id, initialAttempt?.parts ?? (availableParts.length && requestedParts?.length ? requestedParts : availableParts));
  const parts = [...new Set(groups.map((group) => group.part))];
  const mode = initialAttempt?.mode ?? (sp.mode === "practice" ? "practice" : "exam");
  const isIelts = test.exam_type === "ielts_academic_reading" || test.exam_type === "ielts_listening";
  const time = mode === "exam" && test.exam_type === "cefr_placement" ? test.duration_minutes : sp.time ? Number(sp.time) : initialAttempt && mode === "exam" && isIelts ? test.duration_minutes : 0;
  return (
    <TestRunner
      key={`${slug}-${mode}-${parts.join("")}-${requestedAttemptId ?? ""}`}
      test={test}
      groups={groups}
      mode={mode}
      parts={parts}
      timeLimitMinutes={time}
      initialAttempt={initialAttempt}
    />
  );
}
