import { supabaseServer } from "./supabase/server";
import { decodeNativeAttempt, type NativeAttemptRow } from "./sw-native";
import { assembleNativeExam } from "./sw-native-assembly";
import type { Test } from "./types";

export async function loadNativeSw(test: Test, revisionId: string, userId: string, canStart: boolean, selectedId?: string) {
  const sb = await supabaseServer();
  const { data: row, error } = await sb.from("sw_exam_revisions").select("revision,manifest_sha256,task_payload,manifest_payload").eq("test_id", test.id).eq("id", revisionId).single();
  if (error || !row) throw new Error("Không đọc được phiên bản đề SW.");
  const exam = assembleNativeExam(test.slug, row, path => sb.storage.from("media").getPublicUrl(path).data.publicUrl);
  const { data: rows, error: historyError } = await sb.from("test_attempts").select("id,test_id,sw_revision_id,status,answers").eq("user_id", userId).eq("test_id", test.id).eq("sw_revision_id", revisionId).order("started_at", { ascending: false });
  if (historyError) throw new Error("Không đọc được lịch sử SW.");
  const history = (rows as NativeAttemptRow[]).flatMap(row => { const decoded = decodeNativeAttempt(row, exam, revisionId); return decoded ? [decoded] : []; });
  if (selectedId && !history.some(a => a.id === selectedId)) throw new Error("Không đọc được bài làm SW đã chọn.");
  return { exam, native: { testId: test.id, revisionId, userId, canStart, history, selectedId } };
}
