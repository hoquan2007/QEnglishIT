"""Listen to every live audio file with Whisper and compare what is heard with the text it should say.

Usage: python scripts/audio/asr-check.py <inventory.json> <live-dir> <report.json> [words|long]
"""
import json, re, sys, unicodedata
from pathlib import Path
from concurrent.futures import ThreadPoolExecutor
import numpy as np
import torch
from difflib import SequenceMatcher
import subprocess
from kokoro import KPipeline  # only used for its grapheme-to-phoneme step

MARK = "/object/public/media/"
inv, live, out = json.loads(Path(sys.argv[1]).read_text("utf-8")), Path(sys.argv[2]), Path(sys.argv[3])
mode = sys.argv[4] if len(sys.argv) > 4 else "all"
from urllib.parse import unquote
local = lambda url: live / unquote(url.split(MARK)[1]).split("?")[0]

def decode_audio(path, rate=16000):
    raw = subprocess.run(["ffmpeg", "-v", "error", "-i", path, "-f", "f32le", "-ac", "1", "-ar", str(rate), "-"], check=True, capture_output=True).stdout
    return np.frombuffer(raw, np.float32).copy()

def norm(s):
    s = unicodedata.normalize("NFKD", s.lower()).encode("ascii", "ignore").decode()
    return " ".join(re.sub(r"[^a-z0-9' ]+", " ", s.replace("-", " ")).split())

g2p = {"us": KPipeline(lang_code="a", model=False), "uk": KPipeline(lang_code="b", model=False)}
cache = {}
def phon(text, d="us"):
    key = (d, text)
    if key not in cache:
        try:
            p = "".join(r.phonemes or "" for r in g2p[d](text))
        except Exception:
            p = ""
        cache[key] = re.sub(r"[ˈˌː .,!?ᵊ]", "", p)
    return cache[key]
def sim(a, b):
    return SequenceMatcher(None, a, b, autojunk=False).ratio() if a and b else 0.0

if __name__ == "__main__":
    from faster_whisper import WhisperModel, BatchedInferencePipeline
    report = json.loads(out.read_text("utf-8")) if out.exists() else {"words": {}, "long": {}}
    save = lambda: out.write_text(json.dumps(report, ensure_ascii=False, indent=0), "utf-8")
    model = WhisperModel("large-v3-turbo", device="cuda", compute_type="float16")

    if mode in ("all", "words"):
        # Clips are under 3 s, so several fit in one encoder batch of fixed-size windows.
        from transformers import WhisperForConditionalGeneration, WhisperProcessor
        del model
        name = "openai/whisper-large-v3-turbo"
        proc = WhisperProcessor.from_pretrained(name)
        hf = WhisperForConditionalGeneration.from_pretrained(name, dtype=torch.float16).cuda().eval()
        jobs = []
        for w in inv["words"]:
            for d in ("us", "uk"):
                u = w.get(f"audio_{d}_url")
                if u and u not in report["words"]:
                    jobs.append((u, w["word"], d))
        jobs = list({j[0]: j for j in jobs}.values())
        pool = ThreadPoolExecutor(12)
        def load(j):
            try:
                a = decode_audio(str(local(j[0])), 16000)
                return np.concatenate([np.zeros(4800, np.float32), a, np.zeros(4800, np.float32)]), len(a) / 16000, float(np.abs(a).max())
            except Exception as e:
                return None, 0, 0
        B = 32
        for i in range(0, len(jobs), B):
            part = jobs[i:i + B]
            loaded = list(pool.map(load, part))
            wavs = [a if a is not None else np.zeros(16000, np.float32) for a, _, _ in loaded]
            f = proc(wavs, sampling_rate=16000, return_tensors="pt").input_features.half().cuda()
            with torch.no_grad():
                ids = hf.generate(f, language="en", task="transcribe", max_new_tokens=14)
            texts = proc.batch_decode(ids, skip_special_tokens=True)
            for k, (u, word, d) in enumerate(part):
                hyps = [t.strip() for t in texts[k:k + 1]]
                want, wp = norm(word), phon(word, d)
                exact = [norm(h) == want or norm(h).replace(" ", "") == want.replace(" ", "") for h in hyps]
                scores = [sim(wp, phon(h, d)) for h in hyps]
                report["words"][u] = {"word": word, "dialect": d, "heard": hyps[0], "alts": hyps[1:], "dur": round(loaded[k][1], 3),
                    "peak": round(loaded[k][2], 3), "exact": any(exact), "phon": round(max(scores), 3), "want_ph": wp}
            if (i // B) % 20 == 0:
                save(); print(i + len(part), "/", len(jobs), flush=True)
        save()
    if mode in ("all", "long"):
        if mode == "all":
            del hf; torch.cuda.empty_cache()
            model = WhisperModel("large-v3-turbo", device="cuda", compute_type="float16")
        pipe = BatchedInferencePipeline(model)
        test = {t["id"]: t["slug"] for t in inv["tests"]}
        jobs = [(g["audio_url"], "group", f'{test[g["test_id"]]}#g{g["group_order"]}', re.sub(r"(?m)^\(?([A-Z][A-Za-z0-9]{0,3}):\s*", "", g["transcript"] or "")) for g in inv["groups"] if g["audio_url"]]
        jobs += [(l["audio_url"], "lesson", l["slug"], "\n".join(s["en"] for s in l["segments"])) for l in inv["lessons"] if l["audio_url"]]
        jobs += [(p["audio_url"], "pron", p["slug"], "\n".join(w["word"] for w in p["example_words"])) for p in inv["pron"] if p["audio_url"]]
        for n, (u, kind, key, text) in enumerate(jobs):
            if u in report["long"] and "error" not in report["long"][u]: continue
            try:
                segs, info = pipe.transcribe(decode_audio(str(local(u))), language="en", batch_size=16, beam_size=2, vad_filter=True, condition_on_previous_text=False)
                heard = " ".join(s.text.strip() for s in segs)
            except Exception as e:
                report["long"][u] = {"kind": kind, "key": key, "error": str(e)}; continue
            a, b = norm(text).split(), norm(heard).split()
            blocks = SequenceMatcher(None, a, b, autojunk=False).get_matching_blocks()
            hit = np.zeros(len(a), bool)
            for m in blocks: hit[m.a:m.a + m.size] = True
            missed, k = [], 0
            while k < len(a):
                if hit[k]: k += 1; continue
                s = k
                while k < len(a) and not hit[k]: k += 1
                missed.append(" ".join(a[s:k]))
            report["long"][u] = {"kind": kind, "key": key, "dur": round(info.duration, 1), "words": len(a), "coverage": round(float(hit.mean()), 4) if len(a) else 0,
                "longest_gap": max((len(m.split()) for m in missed), default=0), "missed": missed[:40], "heard": heard}
            if n % 40 == 0: save(); print(n + 1, "/", len(jobs), flush=True)
        save()
    print("done", flush=True)
