"""Synthesise many short clips with Kokoro-82M, logging the speed. Same jobs and output as synth-gpu.py.

Usage: python scripts/audio/synth-clips.py <out-dir> <jobs.json>...
Several job files are handled in order, so put the most useful first. Files that exist are skipped,
and a job file that appears later is picked up: an interrupted run continues where it stopped.
"""
import json, subprocess, sys, time
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
import numpy as np
import torch
from kokoro import KModel, KPipeline

out, files = Path(sys.argv[1]), [Path(p) for p in sys.argv[2:]]
RATE = 24000
model = KModel(repo_id="hexgrad/Kokoro-82M").to("cuda" if torch.cuda.is_available() else "cpu").eval()
pipes = {}
def pipe(v):
    if v[0] not in pipes: pipes[v[0]] = KPipeline(lang_code=v[0], repo_id="hexgrad/Kokoro-82M", model=model)
    return pipes[v[0]]
TRIM = "silenceremove=start_periods=1:start_threshold=-50dB:start_silence=0.03,areverse,silenceremove=start_periods=1:start_threshold=-50dB:start_silence=0.08,areverse,apad=whole_dur=0.35"

def encode(samples, dst):
    dst.parent.mkdir(parents=True, exist_ok=True)
    peak = float(np.abs(samples).max())
    if not np.isfinite(samples).all() or peak < 0.02: raise ValueError("silent or invalid audio")
    pcm = (np.clip(samples * min(1.0 / peak * 0.89, 4), -1, 1) * 32767).astype("<i2").tobytes()
    tmp = dst.with_suffix(".part.mp3")
    subprocess.run(["ffmpeg", "-y", "-v", "error", "-f", "s16le", "-ar", str(RATE), "-ac", "1", "-i", "-", "-af", TRIM, "-codec:a", "libmp3lame", "-b:a", "48k", "-f", "mp3", str(tmp)], input=pcm, check=True)
    tmp.replace(dst)

def speak(t):
    """One turn. A full graphics card (another program is using it) is waited out, not skipped."""
    for attempt in range(60):
        try: return [r.audio.cpu().numpy() for r in pipe(t["voice"])(t["text"], voice=t["voice"], speed=t.get("speed", 1.0)) if r.audio is not None]
        except RuntimeError as e:
            if "CUDA" not in str(e) and "out of memory" not in str(e): raise
            torch.cuda.empty_cache()
            print("graphics card busy, waiting", flush=True)
            time.sleep(30)
    sys.exit("The graphics card stayed full for 30 minutes; run the same command again later.")

pool, failures = ThreadPoolExecutor(4), []
for file in files:
    jobs = json.loads(file.read_text("utf-8"))
    todo = [j for j in jobs if not (out / j["path"]).exists()]
    print(file.name, len(jobs), "jobs,", len(todo), "to do", flush=True)
    started, pending = time.time(), []
    for n, j in enumerate(todo, 1):
        try:
            chunks = []
            for t in j["turns"]:
                parts = speak(t)
                if not parts: raise ValueError("no audio")
                chunks += parts
                if t.get("pause"): chunks.append(np.zeros(int(t["pause"] * RATE), np.float32))
            pending.append((j["path"], pool.submit(encode, np.concatenate(chunks), out / j["path"])))
        except Exception as e: failures.append({"path": j["path"], "error": str(e)})
        if n % 200 == 0:
            for p, f in pending:
                try: f.result()
                except Exception as e: failures.append({"path": p, "error": str(e)})
            pending = []
            print(n, "/", len(todo), f"{n / (time.time() - started):.1f}/s", "failures", len(failures), flush=True)
    for p, f in pending:
        try: f.result()
        except Exception as e: failures.append({"path": p, "error": str(e)})
    print("done", file.name, len(todo), "failures", len(failures), flush=True)
(out / "synth-failures.json").write_text(json.dumps(failures, indent=1), "utf-8")
