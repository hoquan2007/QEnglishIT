"""Compile Core057 using the shared compiler and its pinned supplemental inputs."""
import argparse
import gzip
import importlib.util
import json
from pathlib import Path

BASE = Path(__file__).resolve().parent
spec = importlib.util.spec_from_file_location('compile_curated', BASE / 'compile-curated.py')
compiler = importlib.util.module_from_spec(spec)
spec.loader.exec_module(compiler)
CURATED = BASE / 'curated/core-057.json'
OUTPUT = compiler.VOCAB / 'words/words-core-057.json'
MANIFEST = BASE / 'core-057-source-manifest.json'


def apply_uk_overrides(manifest, catalog, ipa):
    overrides = manifest['uk_overrides']
    if not overrides:
        return
    source = 'kaikki-simple'
    receipt = manifest['raw_source_receipts'][source]
    relative_path = 'scripts/vocab/.cache/' + receipt['file']
    raw = compiler.ROOT / relative_path
    if compiler.sha256(raw.read_bytes()) != receipt['sha256']:
        raise ValueError('Core057 UK override raw source checksum mismatch')
    by_line = {row['line_number']: row for row in overrides}
    verified = set()
    with gzip.open(raw, 'rt', encoding='utf-8') as stream:
        for number, line in enumerate(stream, 1):
            row = by_line.get(number)
            if row is None:
                continue
            record = json.loads(line)
            lemma = row['lemma']
            selected = row['ipa']
            if (compiler.sha256(line.rstrip('\r\n').encode()) != row['line_sha256']
                    or record.get('word') != lemma or record.get('lang_code') != 'en'
                    or record.get('pos') != row['dictionary_pos']
                    or not any(s.get('ipa') == selected and 'UK' in s.get('tags', [])
                               for s in record.get('sounds', []))):
                raise ValueError(f'Core057 UK override lacks exact tagged evidence: {lemma}')
            provenance = {
                'source': source, 'license': catalog[source]['license'],
                'batch_file': MANIFEST.relative_to(compiler.ROOT).as_posix(),
                'batch_sha256': compiler.sha256(MANIFEST.read_bytes()),
                'source_url': row['source_url'],
            }
            ipa['uk'][lemma] = (selected, provenance, [selected])
            verified.add(number)
            if verified == by_line.keys():
                break
    if len(verified) != len(overrides):
        raise ValueError('Core057 UK override coverage mismatch')


def apply_editorial_uk_overrides(manifest, catalog, ipa):
    entries = {row['lemma']: row['editorial_uk_ipa']
               for row in compiler.read_json(CURATED) if 'editorial_uk_ipa' in row}
    if set(entries) != {'estuary', 'secretive', 'wrongdoing', 'auditory'}:
        raise ValueError('Core057 editorial override coverage mismatch')
    source = 'kaikki-simple'
    receipt = manifest['raw_source_receipts'][source]
    raw = compiler.ROOT / 'scripts/vocab/.cache' / receipt['file']
    if compiler.sha256(raw.read_bytes()) != receipt['sha256']:
        raise ValueError('Core057 editorial raw source checksum mismatch')
    by_line = {row['raw_receipt']['source_line_number']: (lemma, row)
               for lemma, row in entries.items()}
    verified = set()
    with gzip.open(raw, 'rt', encoding='utf-8') as stream:
        for number, line in enumerate(stream, 1):
            if number not in by_line:
                continue
            lemma, row = by_line[number]
            proof = row['raw_receipt']
            record = json.loads(line)
            selected = row['ipa']
            tags = proof['tags']
            corroboration = row.get('dialect_corroboration', {})
            dialect_verified = 'UK' in tags or (
                not tags and corroboration.get('dialect') == 'UK'
                and corroboration.get('attested_ipa', '').replace('.', '') == selected)
            if (row['source'] != source or proof['source_sha256'] != receipt['sha256']
                    or proof['source_spelling'] != lemma or proof['raw_transcription'] != selected
                    or compiler.sha256(line.rstrip('\r\n').encode()) != proof['source_line_sha256']
                    or record.get('word') != lemma or record.get('lang_code') != 'en'
                    or record.get('pos') != row['dictionary_pos'] or not dialect_verified
                    or not any(s.get('ipa') == selected and s.get('tags', []) == tags
                               for s in record.get('sounds', []))):
                raise ValueError(f'Core057 editorial evidence mismatch: {lemma}')
            provenance = {
                'source': source, 'license': catalog[source]['license'],
                'batch_file': CURATED.relative_to(compiler.ROOT).as_posix(),
                'batch_sha256': compiler.sha256(CURATED.read_bytes()),
                'source_url': row['source_url'],
            }
            ipa['uk'][lemma] = (selected, provenance, [selected])
            verified.add(lemma)
            if verified == entries.keys():
                break
    if verified != entries.keys():
        raise ValueError('Core057 editorial source line coverage mismatch')


def supplement(curated, heads, ipa):
    if curated.resolve() != CURATED.resolve():
        raise ValueError('Core057 adapter requires its own curated input')
    if compiler.sha256(MANIFEST.read_bytes()) != '906e48fe629a8e67e80397eac755f84ab0b573f9b855ea78b6fee6a4f43b1f14':
        raise ValueError('Core057 supplemental manifest checksum mismatch')
    manifest = compiler.read_json(MANIFEST)
    catalog = {s['key']: s for s in compiler.read_json(compiler.ROOT / 'content/sources/sources.json')}
    for key, receipt in manifest['raw_source_receipts'].items():
        if not catalog[key].get('license_evidence') or receipt not in catalog[key]['downloads']:
            raise ValueError(f'Invalid source receipt or license: {key}')
    path = compiler.ROOT / manifest['headwords_file']
    if compiler.sha256(path.read_bytes()) != manifest['headwords_sha256']:
        raise ValueError('Core057 headword checksum mismatch')
    rows = compiler.read_json(path)
    new_heads = {r['lemma']: r for r in rows}
    if len(rows) != 71 or len(new_heads) != len(rows) or new_heads.keys() & heads.keys():
        raise ValueError('Core057 headword coverage or overlap mismatch')
    if sorted(b['dialect'] for b in manifest['batches']) != ['uk', 'us']:
        raise ValueError('Core057 requires both dialects')
    for batch in manifest['batches']:
        path = compiler.IPA / batch['file']
        dialect = batch['dialect']
        if compiler.sha256(path.read_bytes()) != batch['sha256']:
            raise ValueError(f'Core057 IPA checksum mismatch: {path}')
        records = compiler.read_json(path)
        if len(records) != batch['rows'] or len(records) != len(new_heads) or {r['lemma'] for r in records} != new_heads.keys():
            raise ValueError(f'Core057 IPA coverage mismatch: {dialect}')
        provenance = {'source': batch['source'], 'license': catalog[batch['source']]['license'],
                      'batch_file': 'scripts/vocab/ipa/' + batch['file'], 'batch_sha256': batch['sha256']}
        for record in records:
            lemma = record['lemma']
            selected = record['ipa_' + dialect]
            variants = record['ipa_' + dialect + '_variants']
            if lemma in ipa[dialect] or record['source'] != batch['source'] or selected not in variants:
                raise ValueError(f'Core057 IPA overlap or source mismatch: {lemma}')
            ipa[dialect][lemma] = (selected, provenance, variants)
    apply_uk_overrides(manifest, catalog, ipa)
    apply_editorial_uk_overrides(manifest, catalog, ipa)
    heads.update(new_heads)


def compile_core057():
    original = compiler.core056_supplement
    try:
        compiler.core056_supplement = supplement
        return compiler.compile_batch(CURATED.resolve(), OUTPUT.resolve())[0]
    finally:
        compiler.core056_supplement = original


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--check', action='store_true')
    args = parser.parse_args()
    payload = compile_core057()
    if args.check:
        if OUTPUT.read_bytes() != payload:
            raise SystemExit('Compiled output differs from pinned inputs')
    else:
        OUTPUT.write_bytes(payload)
    print('Core057 compiler PASS')
