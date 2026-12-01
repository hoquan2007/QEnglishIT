"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { Markdown } from "@/components/Markdown";
import { advance, createAttempt, information, markInterrupted, phases, recover, spokenQuestion, wordCount, type Attempt, type SwExam } from "@/lib/sw-exam";
import { listAttempts, loadAudio, saveAttempt, loadNativeBackup, loadNativeAudio, saveNativeBackup } from "@/lib/sw-storage";
import { decodeNativeAttempt, encodeNativeAttempt, recordingPath, type NativeSession } from "@/lib/sw-native";
import { checkNativeMedia, startNativeAttempt, persistNativeAttempt } from "@/lib/sw-native-client";
import { supabaseBrowser } from "@/lib/supabase/client";

type Recording = { slug: string; blob: Blob };
type Pending = { attempt: Attempt; recordings: Recording[] };


function AudioAnswer({ id, slug, userId }: { id: string; slug: string; userId?: string }) {
  const [url, setUrl] = useState("");
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    let active = true;
    let objectUrl = "";
    const source = userId ? supabaseBrowser().storage.from("recordings").download(recordingPath(userId, id, slug)).then(({ data }) => data ?? loadNativeAudio(userId, id, slug)) : loadAudio(id, slug);
    source.then(blob => {
      if (!active) return;
      if (!blob) { setFailed(true); return; }
      objectUrl = URL.createObjectURL(blob);
      setUrl(objectUrl);
    }).catch(() => { if (active) setFailed(true); });
    return () => { active = false; if (objectUrl) URL.revokeObjectURL(objectUrl); };
  }, [id, slug, userId]);
  return url ? <audio controls src={url} className="max-w-full" /> : <p>{failed ? "Không đọc được bản ghi đã lưu." : "Đang tải bản ghi…"}</p>;
}

export function SwExamRunner({ exam, native }: { exam: SwExam; native?: NativeSession }) {
  const timeline = useMemo(() => phases(exam), [exam]);
  const [attempt, setAttempt] = useState<Attempt | null>(null);
  const [history, setHistory] = useState<Attempt[]>([]);
  const [ready, setReady] = useState(false);
  const [busy, setBusy] = useState(false);
  const [now, setNow] = useState(0);
  const [selected, setSelected] = useState(0);
  const [error, setError] = useState("");
  const [mediaNotice, setMediaNotice] = useState("");
  const [recordingActive, setRecordingActive] = useState(false);
  const [storageError, setStorageError] = useState("");
  const [saving, setSaving] = useState(false);
  const current = useRef<Attempt | null>(null);
  const stream = useRef<MediaStream | null>(null);
  const recording = useRef<{ recorder: MediaRecorder; result: Promise<Blob | null>; slug: string } | null>(null);
  const examiner = useRef<HTMLAudioElement | null>(null);
  const moving = useRef(false);
  const queue = useRef<Pending[]>([]);
  const cloudBase = useRef<Attempt | null>(null);
  const localWrites = useRef(Promise.resolve());
  const flushing = useRef(false);
  const mounted = useRef(true);

  const backup = useCallback((state: Attempt, base: Attempt, recordings: Recording[] = []) => {
    if (!native) return;
    localWrites.current = localWrites.current.then(() => saveNativeBackup(native.userId, state, base, recordings)).catch(() => {
      // Cloud persistence remains usable if IndexedDB is unavailable.
    });
  }, [native]);

  const flush = useCallback(async () => {
    if (flushing.current) return;
    flushing.current = true;
    if (mounted.current) setSaving(true);
    try {
      while (queue.current.length) {
        const item = queue.current[0];
        if (native) {
          if (!cloudBase.current) throw new Error("Thiếu trạng thái đồng bộ.");
          await persistNativeAttempt(native, exam, item.attempt, cloudBase.current, item.recordings);
          cloudBase.current = item.attempt;
          backup(current.current ?? item.attempt, item.attempt);
        } else await saveAttempt(item.attempt, item.recordings[0]);
        queue.current.shift();
      }
      if (mounted.current) setStorageError("");
    } catch (error) {
      if (mounted.current) setStorageError(native && error instanceof Error ? error.message + " Giữ trang mở và thử lưu lại." : "Chưa lưu được bài làm. Giữ trang mở và thử lưu lại.");
    } finally {
      flushing.current = false;
      if (mounted.current) setSaving(false);
    }
  }, [native, exam, backup]);

  const update = useCallback((next: Attempt, audio: Recording[] = []) => {
    if (native) next = { ...next, syncVersion: crypto.randomUUID() };
    current.current = next;
    setAttempt(next);
    if (native && cloudBase.current) backup(next, cloudBase.current, audio);
    const pending = queue.current.at(-1);
    if (native && !audio.length && pending && !pending.recordings.length && queue.current.length > (flushing.current ? 1 : 0)) {
      pending.attempt = next;
    } else queue.current.push({ attempt: next, recordings: audio });
    void flush();
  }, [flush, native, backup]);

  const releaseMic = useCallback(() => {
    stream.current?.getTracks().forEach(track => track.stop());
    stream.current = null;
  }, []);

  useEffect(() => {
    mounted.current = true;
    const source = native ? Promise.resolve(native.history.filter(item => !native.selectedId || item.id === native.selectedId)) : listAttempts(exam.slug, exam.revision);
    source.then(items => {
      if (mounted.current) { setHistory(items); setReady(true); }
    }).catch(() => {
      if (mounted.current) { setStorageError("Không mở được kho lưu bài trên trình duyệt."); setReady(true); }
    });
    return () => {
      mounted.current = false;
      if (recording.current?.recorder.state === "recording") recording.current.recorder.stop();
      releaseMic();
      window.speechSynthesis?.cancel();
    };
  }, [exam.slug, exam.revision, native, releaseMic]);

  const running = attempt !== null && attempt.phase < timeline.length;
  useEffect(() => {
    if (!running) return;
    const timer = window.setInterval(() => setNow(Date.now()), 200);
    return () => clearInterval(timer);
  }, [running]);

  useEffect(() => {
    const warn = (event: BeforeUnloadEvent) => {
      if (queue.current.length || recording.current?.recorder.state === "recording") {
        event.preventDefault();
        event.returnValue = "";
      }
    };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, []);

  async function openAttempt(old?: Attempt) {
    setBusy(true);
    setError("");
    setMediaNotice("");
    try {
      const recoveredAudio: Recording[] = [];
      let source = old;
      if (native && old) {
        cloudBase.current = old;
        const local = await loadNativeBackup(native.userId, old.id).catch(() => undefined);
        if (local && JSON.stringify(local.state) !== JSON.stringify(old)) {
          if (JSON.stringify(local.base) !== JSON.stringify(old)) throw new Error("Có bản lưu cục bộ chưa đồng bộ và bài trên máy chủ đã thay đổi. Bản lưu cục bộ được giữ lại để tránh ghi đè.");
          const candidate = decodeNativeAttempt({ id: old.id, test_id: native.testId, sw_revision_id: native.revisionId, ...encodeNativeAttempt(local.state, exam) }, exam, native.revisionId);
          if (candidate && candidate.phase >= old.phase) {
            source = candidate;
            for (const slug of candidate.recorded.filter(slug => !old.recorded.includes(slug))) {
              const blob = await loadNativeAudio(native.userId, old.id, slug).catch(() => undefined);
              if (blob?.size) recoveredAudio.push({ slug, blob });
              else source = markInterrupted({ ...source, recorded: source.recorded.filter(item => item !== slug) }, slug);
            }
          }
        }
      }
      if (native && !old) await checkNativeMedia(exam);
      let state = source ? recover(source, exam, Date.now()) : null;
      if (!state || timeline[state.phase]?.section === "speaking") {
        if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === "undefined") throw new Error("Trình duyệt không hỗ trợ ghi âm. Hãy dùng HTTPS và trình duyệt có microphone.");
        stream.current = await navigator.mediaDevices.getUserMedia({ audio: true });
        if (!mounted.current) { releaseMic(); return; }
      }
      if (state) {
        if (timeline[source!.phase]?.kind === "record") state = markInterrupted(state, exam.speaking[timeline[source!.phase].task].slug);
        state = recover(state, exam, Date.now());
      } else {
        state = createAttempt(exam, crypto.randomUUID(), Date.now());
        if (native) { await startNativeAttempt(native, exam, state); cloudBase.current = state; }
      }
      if (timeline[state.phase]?.section !== "speaking") releaseMic();
      setSelected(timeline[state.phase]?.task ?? 0);
      setNow(Date.now());
      update(state, recoveredAudio);
    } catch (e) {
      releaseMic();
      setError(e instanceof Error ? e.message : "Không thể mở microphone. Kiểm tra quyền truy cập và thử lại.");
    } finally { setBusy(false); }
  }

  const move = useCallback(async (expected: number, early = false) => {
    const state = current.current;
    if (!state || state.phase !== expected || moving.current || !timeline[expected]) return;
    moving.current = true;
    let next = state;
    let audio: Recording | undefined;
    const phase = timeline[expected];
    const endedAt = early ? Math.min(Date.now(), state.deadline) : state.deadline;
    try {
      if (phase.kind === "question") window.speechSynthesis?.cancel();
      if (phase.kind === "record") {
        const item = recording.current;
        recording.current = null;
        if (mounted.current) setRecordingActive(false);
        if (item) {
          let blob: Blob | null = null;
          if (Date.now() > state.deadline + 1000) next = markInterrupted(next, item.slug);
          try {
            if (item.recorder.state !== "inactive") item.recorder.stop();
            blob = await new Promise<Blob | null>(resolve => {
              const timer = window.setTimeout(() => resolve(null), 3000);
              void item.result.then(value => { clearTimeout(timer); resolve(value); });
            });
          } catch { /* A failed recorder is marked interrupted below. */ }
          if (blob?.size) {
            audio = { slug: item.slug, blob };
            next = { ...next, recorded: [...new Set([...next.recorded, item.slug])] };
          } else {
            next = markInterrupted(next, exam.speaking[phase.task].slug);
            if (mounted.current) setMediaNotice("Một câu không có bản ghi hợp lệ. Bạn có thể kiểm tra lại khi kết thúc.");
          }
        } else {
          next = markInterrupted(next, exam.speaking[phase.task].slug);
          if (mounted.current) setMediaNotice("Microphone không tạo được bản ghi cho một câu.");
        }
      }
      next = recover(advance(next, timeline, endedAt), exam, Date.now());
      if (timeline[next.phase]?.section !== "speaking") releaseMic();
      if (mounted.current) {
        setSelected(timeline[next.phase]?.task ?? 0);
        update(next, audio ? [audio] : []);
      } else {
        if (native) next = { ...next, syncVersion: crypto.randomUUID() };
        current.current = next;
        if (native && cloudBase.current) backup(next, cloudBase.current, audio ? [audio] : []);
        queue.current.push({ attempt: next, recordings: audio ? [audio] : [] });
        void flush();
      }
    } finally { moving.current = false; }
  }, [exam, timeline, releaseMic, update, flush, native, backup]);

  const phaseIndex = attempt?.phase;
  const phase = phaseIndex === undefined ? undefined : timeline[phaseIndex];
  useEffect(() => {
    if (phaseIndex === undefined || !phase || !current.current) return;
    if (phase.kind === "record") {
      const task = exam.speaking[phase.task];
      if (!stream.current?.getAudioTracks().some(track => track.readyState === "live") || Date.now() >= current.current.deadline) return;
      try {
        const recorder = new MediaRecorder(stream.current);
        const chunks: Blob[] = [];
        const result = new Promise<Blob | null>(resolve => {
          recorder.ondataavailable = event => { if (event.data.size) chunks.push(event.data); };
          recorder.onstop = () => resolve(chunks.length ? new Blob(chunks, { type: recorder.mimeType || chunks[0].type }) : null);
          recorder.onerror = () => {
            if (mounted.current) { setRecordingActive(false); setMediaNotice("Ghi âm gặp lỗi; câu hiện tại có thể bị thiếu."); }
            resolve(null);
          };
        });
        recorder.start();
        recording.current = { recorder, result, slug: task.slug };
        // The recorder event reflects an actual successful start.
        recorder.onstart = () => { if (mounted.current && recording.current?.recorder === recorder) setRecordingActive(true); };
      } catch {
        // The phase will mark a missing recording as interrupted on completion.
      }
    }
    if (phase.kind !== "question") return;
    if (native) {
      const source = exam.media?.[exam.speaking[phase.task].slug];
      if (!source) return; // The revision loader requires every examiner audio path.
      const audio = new Audio(source);
      examiner.current = audio;
      let remaining = phase.repeat ?? 1;
      let cancelled = false;
      const fail = () => { if (!cancelled) setMediaNotice("Không phát được âm thanh câu hỏi. Kiểm tra kết nối."); };
      audio.onerror = fail;
      audio.onended = () => {
        if (cancelled) return;
        if (--remaining > 0) { audio.currentTime = 0; void audio.play().catch(fail); }
        else void move(phaseIndex, true);
      };
      void audio.play().catch(fail);
      return () => { cancelled = true; examiner.current = null; audio.pause(); audio.removeAttribute("src"); audio.load(); };
    }
    if (!window.speechSynthesis || typeof SpeechSynthesisUtterance === "undefined") return;
    let cancelled = false;
    const text = spokenQuestion(exam.speaking[phase.task]);
    let remaining = phase.repeat ?? 1;
    function speak() {
      if (cancelled) return;
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.lang = "en-US";
      utterance.onend = () => {
        if (cancelled) return;
        remaining--;
        if (remaining) speak();
        else void move(phaseIndex!, true);
      };
      try { window.speechSynthesis.speak(utterance); } catch { /* The timed text fallback remains available. */ }
    }
    speak();
    return () => { cancelled = true; window.speechSynthesis.cancel(); };
  }, [exam, phase, phaseIndex, move, native]);

  useEffect(() => {
    if (attempt && phase && now >= attempt.deadline) void move(attempt.phase);
  }, [attempt, phase, now, move]);

  function changeAnswer(slug: string, value: string) {
    const state = current.current;
    if (!state || moving.current || Date.now() >= state.deadline) return;
    update({ ...state, answers: { ...state.answers, [slug]: value } });
  }

  function changeNote(slug: string, value: string) {
    const state = current.current;
    if (!state) return;
    update({ ...state, notes: { ...state.notes, [slug]: value } });
  }

  const time = (deadline: number) => {
    const seconds = Math.max(0, Math.ceil((deadline - now) / 1000));
    return Math.floor(seconds / 60) + ":" + String(seconds % 60).padStart(2, "0");
  };
  const labels = { preview: "Đọc bảng thông tin", question: "Nghe câu hỏi", prep: "Chuẩn bị", record: "Ghi âm câu trả lời", directions: "Hướng dẫn Writing", write: "Viết câu trả lời" };
  const task = phase?.section === "speaking" ? exam.speaking[phase.task] : phase?.section === "writing" ? exam.writing[phase.task === 0 && phase.kind === "write" ? selected : phase.task] : undefined;

  return <div className="mx-auto max-w-4xl px-4 py-8">
    <Link href={native ? "/de-thi/toeic_sw" : "/luyen-de-toeic-sw"} className="text-ui-brand-text">← Danh sách đề</Link>
    <h1 className="my-4 text-2xl font-extrabold">TOEIC Speaking &amp; Writing · {exam.slug.toUpperCase()}</h1>
    <p className="mb-4 text-sm text-ui-muted">{native ? "Đề Speaking & Writing có hình ảnh và âm thanh câu hỏi. Bài làm lưu vào tài khoản." : "Đề luyện tập đang chờ phản biện. Hình ảnh được thay bằng mô tả; giọng đọc tổng hợp có thể khác thiết bị. Bài làm lưu trên trình duyệt này."}</p>
    {storageError && <div role="alert" className="card mb-4 p-4">{storageError} <button className="btn" onClick={() => void flush()}>Thử lưu lại</button></div>}
    {error && <p role="alert" className="mb-3 text-red-600">{error}</p>}
    {mediaNotice && <p role="alert" className="mb-3">{mediaNotice}</p>}
    <p aria-live="polite" className="mb-3 text-sm text-ui-muted">{saving ? "Đang lưu…" : attempt && !storageError ? native ? "Đã lưu vào tài khoản" : "Đã lưu cục bộ" : ""}</p>
    {!attempt && <section className="card space-y-4 p-6">
      <h2 className="text-xl font-bold">11 câu Speaking · 8 câu Writing</h2>
      <p>Speaking tối đa 20 phút, Writing 60 phút. Đồng hồ tiếp tục khi tải lại hoặc rời trang. Cho phép microphone trước khi bắt đầu. Chỉ dùng một tab cho mỗi lượt thi.</p>
      {(!native || native.canStart) && <button className="btn btn-primary" disabled={!ready || busy} onClick={() => void openAttempt()}>{busy ? "Đang chờ quyền microphone…" : "Bắt đầu lượt mới"}</button>}
      {busy && <p role="status" className="text-sm text-ui-muted">Nếu trình duyệt hỏi quyền dùng microphone, hãy bấm Cho phép (Allow) để bắt đầu.</p>}
      {history.map(item => <div key={item.id} className="flex items-center justify-between gap-3 border-t pt-3">
        <span>{new Date(item.createdAt).toLocaleString("vi-VN")} · {timeline[item.phase] ? "Đang làm" : "Đã kết thúc"}</span>
        <button className="btn" disabled={busy} onClick={() => void openAttempt(item)}>{timeline[item.phase] ? "Tiếp tục" : "Xem bài"}</button>
      </div>)}
    </section>}
    {attempt && phase && task && <section className="card space-y-5 p-6">
      <div className="flex flex-wrap justify-between gap-3">
        <div><p className="font-bold">{phase.section === "speaking" ? "Speaking" : "Writing"} · {phase.kind === "directions" ? "Hướng dẫn" : "Câu " + task.number}</p><p>{labels[phase.kind]}</p></div>
        <div className="text-right"><p className="text-3xl font-bold tabular-nums">{time(attempt.deadline)}</p><p className="text-sm">Còn lại phần thi {time(attempt.sectionDeadline)}</p></div>
      </div>
      {phase.kind === "directions" ? <p>5 câu đầu dùng chung 8 phút và được chuyển qua lại. Hai email có 10 phút mỗi câu. Bài luận có 30 phút. Đọc kỹ yêu cầu từng câu.</p> : <>
        {phase.kind === "write" && phase.task === 0 && <nav aria-label="Câu viết 1 đến 5" className="flex flex-wrap gap-2">
          {exam.writing.slice(0, 5).map((w, i) => <button key={w.slug} className={"btn " + (selected === i ? "btn-primary" : "")} aria-pressed={selected === i} onClick={() => setSelected(i)}>{i + 1}{attempt.answers[w.slug]?.trim() ? " ✓" : ""}</button>)}
        </nav>}
        {phase.kind === "preview" || (native && task.section === "speaking" && task.number >= 8 && task.number <= 10) ? <Markdown>{information(task.prompt)}</Markdown> : (!native || task.section === "writing" || task.number <= 4 || (task.number === 11 && phase.kind !== "question")) && <Markdown>{task.prompt}</Markdown>}
        {task.image_description && (native ? (/* eslint-disable-next-line @next/next/no-img-element */
          <img src={exam.media?.[task.slug]} alt="Hình ảnh câu hỏi" className="max-h-96 w-full object-contain" onError={() => setMediaNotice("Không tải được ảnh câu hỏi.")} />) : <div className="rounded-lg border p-4"><p className="font-semibold">Mô tả cảnh (thay cho ảnh)</p><p>{task.image_description}</p></div>)}
        {task.section === "writing" && phase.kind === "write" && <>
          {task.keywords.length > 0 && <p className="font-semibold">Từ cho sẵn: {task.keywords.join(" · ")}</p>}
          <textarea className="min-h-48 w-full rounded-lg border bg-transparent p-3" aria-label="Câu trả lời" value={attempt.answers[task.slug] ?? ""} onChange={e => changeAnswer(task.slug, e.target.value)} />
          <p className="text-sm">{wordCount(attempt.answers[task.slug] ?? "")} từ</p>
        </>}
        {phase.kind === "question" && <div className="text-sm"><p>{native ? "Âm thanh câu hỏi" : "Giọng đọc tổng hợp"} · {phase.repeat ?? 1} lần.{!native && " Nếu không có tiếng, đọc câu hỏi trên màn hình."}</p>{native && <button className="btn mt-2" onClick={() => { const audio = examiner.current; if (audio?.paused && !audio.ended) void audio.play().catch(() => setMediaNotice("Không phát được âm thanh câu hỏi.")); }}>Tiếp tục phát nếu bị chặn</button>}</div>}
        {phase.kind === "record" && <p className="font-semibold" role="status">{recordingActive ? "● Đang ghi âm — hãy nói vào microphone." : "Thời gian trả lời — chưa có tín hiệu ghi âm."}</p>}
      </>}
    </section>}
    {attempt && !phase && <section className="space-y-4">
      <div className="card p-5"><h2 className="text-xl font-bold">Bài làm đã kết thúc</h2><p>Đã ghi âm {attempt.recorded.length}/11 câu; đã viết {exam.writing.filter(w => attempt.answers[w.slug]?.trim()).length}/8 câu. Đối chiếu bài mẫu và tự nhận xét từng tiêu chí. Không có điểm TOEIC chính thức hoặc quy đổi điểm.</p></div>
      {[...exam.speaking, ...exam.writing].map(item => <article key={item.slug} className="card space-y-3 p-5">
        <h3 className="font-bold">{item.section === "speaking" ? "Speaking" : "Writing"} {item.number} · {item.title}</h3>
        <Markdown>{item.prompt}</Markdown>
        {item.image_description && (native ? (/* eslint-disable-next-line @next/next/no-img-element */
          <img src={exam.media?.[item.slug]} alt="Hình ảnh câu hỏi" className="max-h-96 w-full object-contain" />) : <p>{item.image_description}</p>)}
        {native && item.section === "speaking" && item.number >= 5 && <audio controls src={exam.media?.[item.slug]} className="max-w-full" />}
        {item.section === "speaking" ? <>
          {attempt.recorded.includes(item.slug) ? <AudioAnswer id={attempt.id} slug={item.slug} userId={native?.userId} /> : <p>Không có bản ghi.</p>}
          {attempt.interrupted.includes(item.slug) && <p>Ghi âm bị gián đoạn hoặc không hoàn chỉnh.</p>}
        </> : <><p className="whitespace-pre-wrap">{attempt.answers[item.slug] || "Bỏ trống"}</p><p>{wordCount(attempt.answers[item.slug] ?? "")} từ {item.keywords.length > 0 ? "· Từ yêu cầu: " + item.keywords.join(", ") + " (có thể biến đổi dạng từ)" : ""}</p></>}
        <details><summary className="cursor-pointer font-semibold">Bài mẫu và hướng dẫn</summary><Markdown>{item.sample_answer}</Markdown><Markdown>{item.tips_md}</Markdown></details>
        <p className="font-semibold">Rubric luyện tập thủ công (0–{item.rubric.max})</p>
        <p>{item.rubric.criteria.join(" · ")}</p><p>{item.rubric.guide}</p>
        <textarea aria-label={"Nhận xét " + item.slug} placeholder="Tự nhận xét theo các tiêu chí…" className="min-h-20 w-full rounded border bg-transparent p-3" value={attempt.notes[item.slug] ?? ""} onChange={e => changeNote(item.slug, e.target.value)} />
      </article>)}
    </section>}
  </div>;
}
