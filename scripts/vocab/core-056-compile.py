"""Replay the Core056 rereview overlay after the shared compiler."""
import argparse
import gzip
import hashlib
import html
import importlib.util
import json
import re
from pathlib import Path

BASE = Path(__file__).resolve().parent
ROOT = BASE.parent.parent
CURATED = BASE / "curated/core-056.json"
OUTPUT = ROOT / "content/vocab/words/words-core-056.json"
OVERLAY = BASE / "core-056-rereview-overlay.json"
OVERLAY_SHA256 = "4d56304d42c5276c970329d706981444f8055a78083dfc474a713c4b87326d69"


def sha(data):
    return hashlib.sha256(data).hexdigest()


def require(condition, message):
    if not condition:
        raise ValueError(message)


def load_overlay():
    payload = OVERLAY.read_bytes()
    require(sha(payload) == OVERLAY_SHA256, "Core056 overlay checksum mismatch")
    return json.loads(payload)


def verify_sources(overlay):
    """Verify the local archives without redistributing full dictionary pages."""
    files = {}
    raw_records = {}
    for key, receipt in overlay["receipts"].items():
        path = ROOT / receipt["cached_file"]
        if path not in files:
            files[path] = path.read_bytes()
        payload = files[path]
        require(sha(payload) == receipt["sha256"], f"Source checksum mismatch: {key}")
        if "line_number" in receipt:
            raw_records.setdefault(path, {})[receipt["line_number"]] = (key, receipt)
            continue
        raw = payload.decode("utf-8")
        plain = re.sub(r"\s+", " ", html.unescape(re.sub(r"<[^>]+>", " ", re.sub(r"<(?:script|style)\b[^>]*>.*?</(?:script|style)>", "", raw, flags=re.S | re.I))))
        excerpt = receipt["excerpt"]
        require(excerpt in plain and sha(excerpt.encode()) == receipt["excerpt_sha256"], f"Excerpt mismatch: {key}")
        if "revision_id" in receipt:
            require(f'"wgRevisionId":{receipt["revision_id"]}' in raw, f"Revision mismatch: {key}")
        if "dialect_markup_sha256" in receipt:
            cls = receipt["dialect_locator"].split(" / ")[0]
            match = re.search(r'<div\s+class="' + cls + r'"[^>]*>.*?<span[^>]*class="phon"[^>]*>(.*?)</span>', raw, re.S)
            require(match and sha(match.group(0).encode()) == receipt["dialect_markup_sha256"] and html.unescape(match.group(1)).strip() == excerpt, f"Dialect markup mismatch: {key}")
    for path, pending in raw_records.items():
        with gzip.open(path, "rt", encoding="utf-8") as stream:
            for number, line in enumerate(stream, 1):
                if number not in pending:
                    continue
                key, receipt = pending.pop(number)
                record = json.loads(line)
                require(sha(line.rstrip("\r\n").encode()) == receipt["line_sha256"] and record["word"] == key.removesuffix("-uk-archive") and record["pos"] == receipt["dictionary_pos"] and record["lang_code"] == "en" and any(s.get("ipa") == receipt["ipa"] and "UK" in s.get("tags", []) for s in record.get("sounds", [])), f"Tagged archive mismatch: {key}")
                if not pending:
                    break
        require(not pending, "Missing archived dictionary lines")


def compile_core056(overlay):
    spec = importlib.util.spec_from_file_location("compile_curated", BASE / "compile-curated.py")
    compiler = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(compiler)
    payload, _ = compiler.compile_batch(CURATED.resolve(), OUTPUT.resolve())
    records = json.loads(payload)
    by_lemma = {row["lemma"]: row for row in records}
    require(len(records) == len(by_lemma) == 150, "Core056 coverage mismatch")
    seen = set()
    for override in overlay["ipa_overrides"]:
        lemma, dialect = override["lemma"], override["dialect"]
        key = (lemma, dialect)
        row = by_lemma[lemma]
        field = "ipa_" + dialect
        require(dialect in ("us", "uk") and key not in seen and row["pos"] == override["pos"] and row[field] == override["original_ipa"], f"Unexpected original IPA: {key}")
        receipt = overlay["receipts"][override["receipt"]]
        ipa = override["ipa"]
        require(ipa == receipt.get("ipa") or ipa in receipt.get("excerpt", ""), f"Unsupported IPA: {key}")
        previous = row["ipa_provenance"][dialect]
        row[field] = ipa
        if dialect == "us":
            row["ipa"] = ipa
        row["ipa_provenance"][dialect] = {
            "source": "editorial-corroboration",
            "source_url": receipt["url"],
            "license": receipt["license"],
            "source_sha256": receipt["sha256"],
            "batch_file": OVERLAY.relative_to(ROOT).as_posix(),
            "batch_sha256": OVERLAY_SHA256,
            "receipt": override["receipt"],
            "original_provenance": previous,
            "basis": override["basis"],
        }
        seen.add(key)
    return (json.dumps(records, ensure_ascii=False, indent=2) + "\n").encode()


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--check", action="store_true")
    parser.add_argument("--verify-sources", action="store_true")
    args = parser.parse_args()
    overlay = load_overlay()
    if args.verify_sources:
        verify_sources(overlay)
    payload = compile_core056(overlay)
    if args.check:
        require(OUTPUT.read_bytes() == payload, "Compiled output differs from pinned inputs")
    else:
        OUTPUT.write_bytes(payload)
    print(f"Core056 compiler PASS: {len(overlay['ipa_overrides'])} new dialect forms")
