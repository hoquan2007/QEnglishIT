import { supabaseBrowser } from "./supabase/client";
import { encodeNativeAttempt, recordingPath, type NativeSession } from "./sw-native";
import type { Attempt, SwExam } from "./sw-exam";

type Client = ReturnType<typeof supabaseBrowser>;
type Recording = { slug: string; blob: Blob };

export async function checkNativeMedia(exam: SwExam, fetcher: typeof fetch = fetch) {
  const images = [...exam.speaking.slice(2, 4), ...exam.writing.slice(0, 5)];
  const audio = exam.speaking.slice(4);
  await Promise.all([...images.map(task => ({ task, mime: "image/webp" })), ...audio.map(task => ({ task, mime: "audio/mpeg" }))].map(async ({ task, mime }) => {
    const url = exam.media?.[task.slug];
    if (!url) throw new Error("Thiếu media cho " + task.slug);
    const response = await fetcher(url, { method: "HEAD", signal: AbortSignal.timeout(15000) }).catch(() => null);
    if (!response?.ok || response.headers.get("content-type")?.split(";")[0] !== mime) throw new Error("Không tải được media cho " + task.slug + ". Kiểm tra kết nối trước khi bắt đầu.");
  }));
}

export async function startNativeAttempt(native: NativeSession, exam: SwExam, attempt: Attempt, sb: Client = supabaseBrowser()) {
  if (!native.canStart) throw new Error("Phiên bản này không còn mở lượt thi mới.");
  const { error } = await sb.from("test_attempts").insert({ id: attempt.id, user_id: native.userId, test_id: native.testId,
    sw_revision_id: native.revisionId, mode: "exam", parts: [], started_at: new Date(attempt.createdAt).toISOString(), ...encodeNativeAttempt(attempt, exam) });
  if (error && !await matchesState(sb, native, attempt)) throw new Error("Không tạo được lượt thi SW: " + error.message);
}

export async function persistNativeAttempt(native: NativeSession, exam: SwExam, attempt: Attempt, previous: Attempt, recordings: Recording[] = [], sb: Client = supabaseBrowser()) {
  for (const recording of recordings) {
    const bucket = sb.storage.from("recordings");
    const path = recordingPath(native.userId, attempt.id, recording.slug);
    const { error } = await bucket.upload(path, recording.blob, { contentType: recording.blob.type, upsert: false });
    if (error) {
      const { data } = await bucket.download(path);
      if (!data || data.size !== recording.blob.size || !await equalBlob(data, recording.blob)) throw error;
    }
  }
  const payload = encodeNativeAttempt(attempt, exam);
  const query = sb.from("test_attempts").update(payload).eq("id", attempt.id).eq("user_id", native.userId).eq("test_id", native.testId).eq("sw_revision_id", native.revisionId);
  // A short compare-and-swap token keeps long essays and notes out of the URL.
  if (previous.syncVersion) query.contains("answers", { __sw_version: previous.syncVersion });
  else query.contains("answers", { __sw_state: JSON.stringify(previous) });
  if (payload.status === "in_progress") query.eq("status", "in_progress");
  const { data, error } = await query.select("id").single();
  if ((error || !data) && !await matchesState(sb, native, attempt)) throw new Error("Không đồng bộ được bài làm. Có thể lượt thi đã được cập nhật ở thiết bị khác.");
}

async function matchesState(sb: Client, native: NativeSession, attempt: Attempt) {
  const { data } = await sb.from("test_attempts").select("answers").eq("id", attempt.id).eq("user_id", native.userId).eq("test_id", native.testId).eq("sw_revision_id", native.revisionId).maybeSingle();
  return data?.answers?.__sw_state === JSON.stringify(attempt);
}

async function equalBlob(a: Blob, b: Blob) {
  const [x, y] = await Promise.all([a.arrayBuffer(), b.arrayBuffer()]);
  const left = new Uint8Array(x), right = new Uint8Array(y);
  return left.every((value, i) => value === right[i]);
}
