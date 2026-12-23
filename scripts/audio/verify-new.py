"""Listen to newly synthesised clips and record whether each one says its text.

Usage: python scripts/audio/verify-new.py <jobs.json> <clip-dir> <report.json> [--watch]
Short clips: heard text or its pronunciation must match. Long clips: share of words heard.
--watch keeps going while synth-gpu.py is still writing files.
"""
import importlib.util, json, re, sys, time
from difflib import SequenceMatcher
from pathlib import Path
import numpy as np

jobs_path, clips, out = Path(sys.argv[1]), Path(sys.argv[2]), Path(sys.argv[3])
watch = "--watch" in sys.argv
sys.argv = [sys.argv[0], str(jobs_path), str(clips), str(out)]
raw = json.loads(jobs_path.read_text("utf-8"))

# Reuse the text and phoneme comparison from asr-check.py.
spec = importlib.util.spec_from_file_location("asr", Path(__file__).with_name("asr-check.py"))
asr = importlib.util.module_from_spec(spec); spec.loader.exec_module(asr)
short_only = all(j.get("word") for j in raw)
if short_only:
    # Single words: many fixed-size windows per batch is far faster than one file at a time.
    import torch
    from concurrent.futures import ThreadPoolExecutor
    from transformers import WhisperForConditionalGeneration, WhisperProcessor
    NAME = "openai/whisper-large-v3-turbo"
    proc = WhisperProcessor.from_pretrained(NAME)
    hf = WhisperForConditionalGeneration.from_pretrained(NAME, dtype=torch.float16).cuda().eval()
    pool = ThreadPoolExecutor(10)
else:
    from faster_whisper import WhisperModel, BatchedInferencePipeline
    model = WhisperModel("large-v3-turbo", device="cuda", compute_type="float16")
    batched = BatchedInferencePipeline(model)
report = json.loads(out.read_text("utf-8")) if out.exists() else {}
save = lambda: out.write_text(json.dumps(report, ensure_ascii=False), "utf-8")

NUM = "zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen twenty thirty forty fifty sixty seventy eighty ninety hundred thousand million percent dollars dollar pounds cents oclock o'clock a b c d am pm p m first second third fourth fifth".split()
def words(s):
    # Numbers, times and option letters are written many ways, so they are not counted.
    s = re.sub(r"[$£%:.,]", " ", s)
    return [w.replace("'", "") for w in asr.norm(s).split() if w not in NUM and not re.search(r"\d", w)]

def check(j, path):
    audio = asr.decode_audio(str(path))
    secs = len(audio) / 16000
    if len(audio) < 1600 or np.abs(audio).max() < 0.02: return {"ok": False, "why": "silent", "dur": secs}
    text = j["text"]
    if secs < 28 and len(text) < 260:
        pad = np.zeros(4800, np.float32)
        segs, _ = model.transcribe(np.concatenate([pad, audio, pad]), language="en", beam_size=5, condition_on_previous_text=False, without_timestamps=True, temperature=0)
        heard = " ".join(s.text.strip() for s in segs)
        d = "uk" if j["turns"][0]["voice"][0] == "b" else "us"
        same = asr.norm(heard).replace(" ", "") == asr.norm(text).replace(" ", "")
        ph = 1.0 if same else asr.sim(asr.phon(text, d), asr.phon(heard, d))
        return {"ok": same or ph >= 0.8, "score": round(ph, 3), "heard": heard, "dur": round(secs, 2)}
    first = None
    for sequential in (False, True):  # batched listening sometimes skips a passage, so doubtful files are heard again in order
        if sequential: segs, _ = model.transcribe(audio, language="en", beam_size=2, condition_on_previous_text=False)
        else: segs, _ = batched.transcribe(audio, language="en", batch_size=12, beam_size=1, vad_filter=True, condition_on_previous_text=False)
        heard = " ".join(s.text.strip() for s in segs)
        a, b = words(text), words(heard)
        hit = np.zeros(len(a), bool)
        for m in SequenceMatcher(None, a, b, autojunk=False).get_matching_blocks(): hit[m.a:m.a + m.size] = True
        gap = max((len(x) for x in re.findall("0+", "".join("1" if h else "0" for h in hit))), default=0)
        cov = float(hit.mean()) if len(a) else 1.0
        r = {"ok": cov >= 0.9 and gap < 6, "score": round(cov, 3), "gap": gap, "heard": heard if cov < 0.93 or gap >= 5 else "", "dur": round(secs, 1)}
        if r["ok"]: return r
        if first is None or r["score"] > first["score"]: first = r
    return first

def check_words(part):
    pad = np.zeros(4800, np.float32)
    audio = list(pool.map(lambda j: asr.decode_audio(str(clips / j["path"])), part))
    feats = proc([np.concatenate([pad, a, pad]) for a in audio], sampling_rate=16000, return_tensors="pt").input_features.half().cuda()
    with torch.no_grad(): ids = hf.generate(feats, language="en", task="transcribe", max_new_tokens=24)
    for j, a, heard in zip(part, audio, proc.batch_decode(ids, skip_special_tokens=True)):
        d = "uk" if j["turns"][0]["voice"][0] == "b" else "us"
        same = asr.norm(heard).replace(" ", "") == asr.norm(j["text"]).replace(" ", "")
        ph = 1.0 if same else asr.sim(asr.phon(j["text"], d), asr.phon(heard.strip(), d))
        report[j["path"]] = {"ok": bool((same or ph >= 0.8) and len(a) > 1600), "score": round(ph, 3), "heard": heard.strip(), "dur": round(len(a) / 16000, 2)}

idle = 0
while True:
    todo = [j for j in raw if j["path"] not in report and (clips / j["path"]).exists()]
    if short_only:
        for i in range(0, len(todo), 32):
            check_words(todo[i:i + 32])
            if i % 640 == 0: save(); print(len(report), "/", len(raw), "bad", sum(not r["ok"] for r in report.values()), flush=True)
        todo_long = []
    else: todo_long = todo
    for n, j in enumerate(todo_long):
        try: report[j["path"]] = check(j, clips / j["path"])
        except Exception as e: report[j["path"]] = {"ok": False, "why": str(e)[:200]}
        if n % 100 == 0: save(); print(len(report), "/", len(raw), "bad", sum(not r["ok"] for r in report.values()), flush=True)
    save()
    if not watch or len(report) >= len(raw): break
    idle = 0 if todo else idle + 1
    if idle > 90: break
    time.sleep(10)
print("done", len(report), "bad", sum(not r["ok"] for r in report.values()), flush=True)
