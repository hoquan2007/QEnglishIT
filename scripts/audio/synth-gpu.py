"""Synthesise speech jobs with Kokoro-82M (Apache-2.0) on the GPU and write MP3 files.

Usage: python scripts/audio/synth-gpu.py <jobs.json> <out-dir>
Job: {"path": "speech/x.mp3", "turns": [{"voice","text","pause"?,"speed"?,"lead"?}], "word"?: true}
"lead" is a spoken lead-in ("Now say:") that is cut off again: a word spoken on its own often
starts with a stray sound, while the same word after a pause starts clean.
Finished files are kept, so an interrupted run continues where it stopped.
"""
import json, subprocess, sys
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
import numpy as np
import torch
from kokoro import KModel, KPipeline

jobs = json.loads(Path(sys.argv[1]).read_text("utf-8"))
out = Path(sys.argv[2])
RATE = 24000
model = KModel(repo_id="hexgrad/Kokoro-82M").to("cuda" if torch.cuda.is_available() else "cpu").eval()
pipes = {k: KPipeline(lang_code=k, repo_id="hexgrad/Kokoro-82M", model=model) for k in "ab"}
TRIM = "silenceremove=start_periods=1:start_threshold=-50dB:start_silence=0.03,areverse,silenceremove=start_periods=1:start_threshold=-50dB:start_silence=0.08,areverse"

def speak(voice, text, speed=1.0):
    parts = [r.audio.cpu().numpy() for r in pipes[voice[0]](text, voice=voice, speed=speed, split_pattern=r"\n+") if r.audio is not None]
    if not parts: raise ValueError("no audio")
    return np.concatenate(parts)

def speak_after(voice, lead, text, speed):
    pipe = pipes[voice[0]]
    skip = len(next(iter(pipe(lead, voice=voice, speed=speed))).tokens)
    r = next(iter(pipe(f"{lead} {text}", voice=voice, speed=speed)))
    audio, start = r.audio.cpu().numpy(), r.tokens[skip].start_ts
    if start is None: raise ValueError("no word timing")
    # Cut at the quietest moment just before the word.
    hop = RATE // 100
    level = np.array([np.sqrt((audio[i:i + hop * 2] ** 2).mean()) for i in range(0, len(audio) - hop * 2, hop)])
    a, b = max(0, int((start - 0.3) * 100)), max(1, int((start + 0.06) * 100))
    quiet = a + int(np.flatnonzero(level[a:b] <= level[a:b].min() * 1.5 + 1e-5)[-1])
    return audio[quiet * hop:]

def encode(samples, dst, word):
    dst.parent.mkdir(parents=True, exist_ok=True)
    peak = float(np.abs(samples).max())
    if not np.isfinite(samples).all() or peak < 0.02: raise ValueError("silent or invalid audio")
    pcm = (np.clip(samples * min(1.0 / peak * 0.89, 4), -1, 1) * 32767).astype("<i2").tobytes()
    tmp = dst.with_suffix(".part.mp3")
    af = ["-af", TRIM + ",apad=whole_dur=0.35"] if word else []
    subprocess.run(["ffmpeg", "-y", "-v", "error", "-f", "s16le", "-ar", str(RATE), "-ac", "1", "-i", "-", *af, "-codec:a", "libmp3lame", *(["-b:a", "48k"] if word else ["-q:a", "6"]), "-f", "mp3", str(tmp)], input=pcm, check=True)
    tmp.replace(dst)

pool, pending, failures = ThreadPoolExecutor(8), [], []
todo = [j for j in jobs if not (out / j["path"]).exists()]
print(len(jobs), "jobs,", len(todo), "to do", flush=True)
for n, j in enumerate(todo):
    try:
        chunks = []
        for t in j["turns"]:
            chunks.append(speak_after(t["voice"], t["lead"], t["text"], t.get("speed", 1.0)) if t.get("lead") else speak(t["voice"], t["text"], t.get("speed", 1.0)))
            if t.get("pause"): chunks.append(np.zeros(int(t["pause"] * RATE), np.float32))
        pending.append((j["path"], pool.submit(encode, np.concatenate(chunks), out / j["path"], j.get("word", False))))
    except Exception as e:
        failures.append({"path": j["path"], "error": str(e)})
    if n % 200 == 0: print(n, "/", len(todo), flush=True)
for p, f in pending:
    try: f.result()
    except Exception as e: failures.append({"path": p, "error": str(e)})
(out / "synth-failures.json").write_text(json.dumps(failures, indent=1), "utf-8")
print("done", len(todo) - len(failures), "failures", len(failures), flush=True)
