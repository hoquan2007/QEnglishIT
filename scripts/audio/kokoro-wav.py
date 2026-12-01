"""Read English text from stdin and produce a mono PCM WAV for the audio pipeline."""

import argparse
import json
import sys
import wave

import numpy as np
import onnxruntime
from kokoro_onnx import Kokoro


def create_engine(model, voices):
    options = onnxruntime.SessionOptions()
    options.intra_op_num_threads = 2
    session = onnxruntime.InferenceSession(
        model, options, providers=["CPUExecutionProvider"]
    )
    return Kokoro.from_session(session, voices)


def write_wav(engine, text, voice, output):
    if not isinstance(text, str) or not text.strip() or len(text) > 30000:
        raise ValueError("Expected nonempty UTF-8 text, at most 30000 characters")
    accent = {"a": "en-us", "b": "en-gb"}[voice[0]]
    samples, sample_rate = engine.create(text.strip(), voice, lang=accent)
    if samples.size == 0 or not np.isfinite(samples).all() or not np.any(samples):
        raise ValueError("Kokoro returned invalid or silent audio")

    pcm = (np.clip(samples, -1, 1) * 32767).astype("<i2")
    with wave.open(output, "wb") as wav:
        wav.setnchannels(1)
        wav.setsampwidth(2)
        wav.setframerate(sample_rate)
        wav.writeframes(pcm.tobytes())


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--model", required=True)
    parser.add_argument("--voices", required=True)
    parser.add_argument("--voice")
    parser.add_argument("--output")
    parser.add_argument("--batch", action="store_true")
    args = parser.parse_args()
    raw = sys.stdin.buffer.read().decode("utf-8")
    if args.batch:
        if args.voice is not None or args.output is not None:
            parser.error("--batch cannot be combined with --voice or --output")
        jobs = json.loads(raw)
        if not isinstance(jobs, list) or not 1 <= len(jobs) <= 64:
            parser.error("Expected 1–64 batch jobs")
        for job in jobs:
            if not isinstance(job, dict) or set(job) != {"text", "voice", "output"} or not all(isinstance(v, str) and v.strip() for v in job.values()):
                parser.error("Invalid batch job")
        if len({job["output"] for job in jobs}) != len(jobs):
            parser.error("Duplicate batch output")
    else:
        if not args.voice or not args.output or not raw.strip():
            parser.error("Expected --voice, --output and nonempty UTF-8 text on stdin")
        jobs = [{"text": raw, "voice": args.voice, "output": args.output}]
    engine = create_engine(args.model, args.voices)
    for job in jobs:
        write_wav(engine, **job)


if __name__ == "__main__":
    main()
