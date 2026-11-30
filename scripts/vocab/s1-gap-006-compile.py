"""Compile gap006 with checksum-pinned, batch-specific dialect evidence.

The shared compiler remains responsible for the normal schema and duplicate checks.
Only this batch receives the explicitly evidenced pronunciation replacements.
"""
import argparse
import hashlib
import importlib.util
import json
from pathlib import Path
import re

BASE = Path(__file__).resolve().parent
ROOT = BASE.parent.parent
CURATED = BASE / 'curated/s1-gap-006.json'
OUTPUT = ROOT / 'content/vocab/words/words-s1-gap-006.json'
EVIDENCE = BASE / 's1-gap-006-evidence.json'
EVIDENCE_SHA256 = 'f33a3402b7466902b0dc1238232560f0897b0fc273762aa946d40fd6f1c49b0f'


def sha(data):
    return hashlib.sha256(data).hexdigest()


def require(condition, message):
    if not condition:
        raise ValueError(message)


def load_compiler():
    spec = importlib.util.spec_from_file_location('compile_curated', BASE / 'compile-curated.py')
    compiler = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(compiler)
    return compiler


def compile_gap():
    data = EVIDENCE.read_bytes()
    require(sha(data) == EVIDENCE_SHA256, 'Gap006 evidence checksum mismatch')
    evidence = json.loads(data)
    archive = (ROOT / evidence['source_archive']).read_bytes()
    require(sha(archive) == evidence['source_archive_sha256'], 'Wiktionary archive checksum mismatch')
    pages = {p['title']: p['revisions'][0] for p in json.loads(archive)['query']['pages']}
    compiler = load_compiler()
    payload, _ = compiler.compile_batch(CURATED.resolve(), OUTPUT.resolve())
    records = json.loads(payload)
    by_lemma = {r['lemma']: r for r in records}
    require(len(records) == len(by_lemma) == len(evidence['entries']), 'Gap006 coverage mismatch')
    require(set(by_lemma) == {r['lemma'] for r in evidence['entries']}, 'Gap006 lemma mismatch')
    for entry in evidence['entries']:
        lemma = entry['lemma']
        row = by_lemma[lemma]
        page = pages[lemma]
        raw = page['slots']['main']['content']
        require(page['revid'] == entry['wiktionary_revision'] and sha(raw.encode()) == entry['revision_content_sha256'], f'Revision mismatch: {lemma}')
        english = re.split(r'^==[^=\n]+==\s*$', raw.split('==English==', 1)[1], maxsplit=1, flags=re.M)[0]
        require(entry['sense_line'] in english and entry['sense_heading'] in english and row['pos'] == entry['pos'], f'Sense evidence mismatch: {lemma}')
        require(row['cefr_basis'] == 'cefrj-1.6' and not row['reviewed'], f'CEFR or review status mismatch: {lemma}')
        for dialect, receipt in entry['ipa'].items():
            field = 'ipa_' + dialect
            previous = row['ipa_provenance'][dialect]
            value = receipt['ipa']
            if receipt['source'] == 'existing-verified-manifest':
                require(value == row[field] and previous.get('batch_sha256'), f'Manifest source mismatch: {lemma}/{dialect}')
                continue
            if receipt['source'] == 'wiktionary-en':
                require(receipt['source_line'] in english and receipt['source_transcription'] in receipt['source_line'], f'IPA source mismatch: {lemma}/{dialect}')
                raw_ipa = receipt['source_transcription']
                variants = {raw_ipa, raw_ipa.replace('(j)', 'j'), raw_ipa.replace('(j)', ''), raw_ipa.replace('(ɹ)', '')}
                require(value in variants, f'Unsupported optional segment normalization: {lemma}/{dialect}')
            else:
                require(receipt['source'] == 'editorial-corroboration' and receipt['capture_type'] == 'indexed_page_factual_ipa_observation', f'Unknown IPA receipt: {lemma}/{dialect}')
                require(value == receipt['source_transcription'].replace(' ', ''), f'Invalid display normalization: {lemma}/{dialect}')
            row['ipa_provenance'][dialect] = {
                'source': receipt['source'], 'license': receipt['license'],
                'source_url': receipt['source_url'],
                'batch_file': EVIDENCE.relative_to(ROOT).as_posix(),
                'batch_sha256': EVIDENCE_SHA256,
                'dialect_scope': receipt['dialect_scope'],
                'source_transcription': receipt['source_transcription'],
                'normalization': receipt['normalization'],
                'original_transcription': row[field], 'original_provenance': previous,
            }
            if receipt['source'] == 'wiktionary-en':
                row['ipa_provenance'][dialect]['revision_id'] = page['revid']
                row['ipa_provenance'][dialect]['source_archive_sha256'] = evidence['source_archive_sha256']
            else:
                row['ipa_provenance'][dialect]['capture_type'] = receipt['capture_type']
            row[field] = value
            if dialect == 'us':
                row['ipa'] = value
    return (json.dumps(records, ensure_ascii=False, indent=2) + '\n').encode('utf-8')


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--check', action='store_true')
    args = parser.parse_args()
    payload = compile_gap()
    if args.check:
        require(OUTPUT.is_file() and OUTPUT.read_bytes() == payload, 'Gap006 compiled artifact differs')
    else:
        OUTPUT.write_bytes(payload)
    print(json.dumps({'words': len(json.loads(payload)), 'sha256': sha(payload), 'check': args.check}))
