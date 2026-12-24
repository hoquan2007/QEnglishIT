import { cache } from "react";
import { dbPublic } from "./db/public";
import { dbServer } from "./db/server";
import type { Attempt, QuestionGroup, Test } from "./types";

/** Memoized per request: the /de-thi layout and page both need the list. */
export const getTests = cache(async (): Promise<Test[]> => {
  const sb = dbPublic();
  const { data } = await sb.from("tests").select("*").eq("is_published", true).order("collection", { ascending: false }).order("sort_order").order("slug");
  // Level exams run from A1 up to C1, after the TOEIC collections.
  const tests = (data ?? []) as Test[], level = tests.filter((t) => t.exam_type === "cefr_level").sort((a, b) => a.sort_order - b.sort_order);
  return [...tests.filter((t) => t.exam_type !== "cefr_level"), ...level];
});

export async function getTestBySlug(slug: string): Promise<Test | null> {
  const sb = dbPublic();
  const { data } = await sb.from("tests").select("*").eq("slug", slug).maybeSingle();
  return data as Test | null;
}

export async function getTestGroups(testId: string, parts?: number[]): Promise<QuestionGroup[]> {
  const sb = dbPublic();
  let q = sb.from("question_groups").select("*, questions(*)").eq("test_id", testId);
  if (parts?.length) q = q.in("part", parts);
  const { data } = await q.order("part").order("group_order");
  const groups = (data ?? []) as QuestionGroup[];
  groups.forEach((g) => g.questions.sort((a, b) => a.number - b.number));
  return groups;
}

export async function getMyAttempts(): Promise<Attempt[]> {
  const sb = await dbServer();
  const { data: u } = await sb.auth.getUser();
  if (!u.user) return [];
  const { data } = await sb.from("test_attempts").select("*").eq("user_id", u.user.id).order("started_at", { ascending: false });
  return (data ?? []) as Attempt[];
}
