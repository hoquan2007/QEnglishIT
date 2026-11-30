"""Validate the independent teaching allocation without changing canonical CEFR or compiled words."""
import argparse
from collections import Counter
import csv
import gzip
import hashlib
import importlib.util
import json
from pathlib import Path
import re

ROOT = Path(__file__).resolve().parents[2]
HERE = ROOT / 'scripts/vocab'
HEADWORDS = ROOT / 'content/vocab/headwords.json'
MANIFEST = HERE / 'coverage-wordlist.json'
OVERLAY = ROOT / json.loads(MANIFEST.read_bytes())['curriculum_allocation']['file']


def load(path):
    return json.loads(path.read_bytes())


def sha(path):
    return hashlib.sha256(path.read_bytes()).hexdigest()


def module(name):
    spec = importlib.util.spec_from_file_location(name, HERE / name)
    mod = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(mod)
    return mod


def require(condition, message):
    if not condition:
        raise ValueError(message)


def validate(overlay, *, verify_cache=False, verify_manifest=True):
    manifest = load(MANIFEST)
    require(sha(HEADWORDS) == overlay['headwords_sha256'] == manifest['headwords_sha256'], 'Headword revision mismatch')
    if verify_manifest:
        receipt = manifest['curriculum_allocation']
        require(receipt['file'] == OVERLAY.relative_to(ROOT).as_posix() and receipt['sha256'] == sha(OVERLAY), 'Curriculum manifest checksum mismatch')
    head_rows = load(HEADWORDS)
    heads = {r['lemma']: r for r in head_rows}
    require(len(heads) == len(head_rows), 'Duplicate headword')
    specialty_receipt = overlay['specialty_evidence']
    specialty_file = ROOT / specialty_receipt['file']
    require(sha(specialty_file) == specialty_receipt['sha256'], 'Specialty evidence checksum mismatch')
    lexical_evidence = load(specialty_file)
    specialty = lexical_evidence['allocation']['selected']
    require(overlay['sources']['cefrj'] == lexical_evidence['source_receipts']['cefrj-1.6'], 'CEFR-J archive receipt mismatch')
    special = {r['lemma'] for r in specialty}
    require(len(special) == len(specialty) == overlay['targets']['specialty'], 'Specialty count mismatch')
    for row in specialty:
        require(heads[row['lemma']]['cefr'] == 'C1' and row['list_receipts'] and {r['source'] for r in row['list_receipts']} <= set(heads[row['lemma']]['lists']) & {'nawl-1.2', 'bsl-1.20'}, 'Invalid specialty receipt')
    compiled = {}
    hashes = {}
    seen = set()
    for path in sorted((HEADWORDS.parent / 'words').glob('*.json')):
        rel = path.relative_to(ROOT).as_posix()
        hashes[rel] = sha(path)
        for row in load(path):
            lemma = row['lemma']
            require(lemma not in compiled, f'Duplicate compiled lemma: {lemma}')
            compiled[lemma] = (row, rel)
            seen.update(re.sub(r'\W+', ' ', e['en'].casefold()).strip() for e in row['examples'])
    compiler = module('compile-curated.py')
    build = module('build-wordlist.py')
    sources = overlay['sources']
    raw_cefr = set()
    raw_osf = {}
    raw_bonkey = {}
    ranks = {}
    if verify_cache:
        raw_cefr = set(tuple(r) for r in build.cefr_rows(build.verified_file('cefrj-1.6.zip', 'cefrj-1.6')))
        if lexical_evidence.get('updated'):
            rank_file = build.verified_file('wordfreq-en.msgpack.gz', 'wordfreq')
            for bucket in build.unpack_cbpack(gzip.decompress(rank_file.read_bytes())):
                for token in bucket:
                    ranks.setdefault(token, len(ranks) + 1)
        osf_cache = HERE / '.cache/s1-cefr-imputed-20261126'
        require(sha(osf_cache / 'license.json') == sources['osf']['license_receipt_sha256'] and sha(osf_cache / 'project.json') == sources['osf']['project_receipt_sha256'], 'OSF metadata checksum mismatch')
        require(load(osf_cache / 'license.json')['data']['attributes']['url'] == 'https://creativecommons.org/licenses/by/4.0/legalcode', 'OSF license mismatch')
        for name, receipt in sources['osf']['files'].items():
            path = HERE / '.cache/s1-cefr-imputed-20261126' / name
            require(sha(path) == receipt['sha256'], f'OSF checksum: {name}')
            with path.open(encoding='utf8') as stream:
                raw_osf[name] = list(csv.DictReader(stream, delimiter='\t'))
        for name, digest in sources['bonkey']['files'].items():
            path = HERE / '.cache/s1-cefr-bonkey-20261126' / name
            require(sha(path) == digest, f'Bonkey checksum: {name}')
            if name.endswith('.csv'):
                with path.open(encoding='utf8') as stream:
                    raw_bonkey[name] = list(csv.DictReader(stream))
        require((HERE / '.cache/s1-cefr-bonkey-20261126/LICENSE').read_text(encoding='utf8') == sources['bonkey']['notice'], 'Bonkey notice differs')
        words = {r['word_id']: r['word'] for r in raw_bonkey['words.csv']}
        tags = {r['tag_id']: r['tag'] for r in raw_bonkey['pos_tags.csv']}
    for update in lexical_evidence.get('updated', []):
        before, after, evidence = update['before'], update['after'], update['evidence']
        lemma, token = before['lemma'], evidence['rank_token']
        rank = evidence['rank']
        require(heads.get(lemma) == after and before['cefr'] is None and before['rank'] is None
                and after['rank'] == rank and after['cefr'] == ('A1' if rank <= 1000 else 'A2' if rank <= 2000 else 'B1' if rank <= 4000 else 'B2' if rank <= 7000 else 'C1')
                and evidence['reviewed'] is False and evidence['cefr_source_attested'] is False
                and not evidence['cefrj_exact_rows'] and 'cefrj-1.6' not in after['lists']
                and evidence['wordfreq_sha256'] == lexical_evidence['source_receipts']['wordfreq']['sha256'], f'Invalid variant-rank estimate: {lemma}')
        if evidence['basis'] == 'rank-estimate-from-source-listed-spelling-variant':
            for receipt in evidence['list_receipts']:
                require(receipt['row'][0] == lemma and token in receipt['row'] and receipt['source'] in before['lists'], f'Invalid spelling-list receipt: {lemma}')
                if verify_cache:
                    source = build.verified_file(receipt['source'] + '.csv', receipt['source'])
                    line = source.read_bytes().splitlines()[receipt['line'] - 1].decode('ascii')
                    require(sha(source) == receipt['sha256'] and next(csv.reader([line])) == receipt['row'], f'Spelling-list source mismatch: {lemma}')
        elif evidence['basis'] == 'rank-estimate-from-wiktionary-spelling-variant':
            receipt = evidence['wiktionary_receipt']
            source = ROOT / receipt['file']
            require(sha(source) == receipt['sha256'] and all(entry in load(source)['entries'] for entry in receipt['entries'])
                    and any(entry['title'] == lemma and entry['excerpt'] == '# {{alternative spelling of|en|' + token + '}}.' for entry in receipt['entries']), f'Wiktionary variant receipt mismatch: {lemma}')
        else:
            raise ValueError(f'Unsupported rank estimate basis: {lemma}')
        if verify_cache:
            require(ranks.get(token) == rank and lemma not in ranks and not any(row[0] in {lemma, token} for row in raw_cefr), f'Rank or CEFR source mismatch: {lemma}')
    assignment = {lemma: 'specialty' if lemma in special else h['cefr'] or 'null' for lemma, h in heads.items()}
    basis = Counter()
    alt_count = 0
    moved = set()
    for move in overlay['moves']:
        lemma, pos, target = move['lemma'], move['pos'], move['to']
        require(lemma in heads and lemma in compiled and lemma not in moved and lemma not in special, f'Invalid allocation lemma: {lemma}')
        moved.add(lemma)
        original, rel = compiled[lemma]
        require(assignment[lemma] == move['from'] and target in overlay['targets'] and target != move['from'], f'Invalid allocation level: {lemma}')
        require(rel == move['compiled_file'] and hashes[rel] == move['compiled_sha256'] and original['pos'] == move['compiled_pos'] and original['meaning_vi'] == move['compiled_meaning_vi'], f'Compiled receipt mismatch: {lemma}')
        require(move['reviewed'] is False and move['aligned'] == (original['pos'] == pos), f'Invalid review/POS flag: {lemma}')
        kind = move['basis']
        if kind == 'cefrj-1.6-exact-pos':
            rows = move['cefrj_rows']
            require(rows and pos in heads[lemma]['pos_candidates'] and all(r[0] == lemma and build.POS.get(r[1]) == pos and r[2] == target for r in rows), f'Invalid CEFR-J row: {lemma}')
            if verify_cache:
                require(all(tuple(r) in raw_cefr for r in rows), f'CEFR-J source row absent: {lemma}')
        elif kind == 'osf-imputed-cefr-estimate':
            row = move['source_row']
            prob = float(row[target + '_p_6-RF_2k'])
            flag = {'n': 'noun', 'v': 'verb', 'adj': 'adjective'}[pos]
            require(move['aligned'] and row['title'] == lemma and row['is.' + flag] == 'TRUE' and prob == move['probability'] and prob >= 0.4 and prob == max(float(v) for k,v in row.items() if '_p_' in k), f'Invalid OSF estimate: {lemma}')
            if verify_cache:
                require(raw_osf[move['source_file']][move['source_line'] - 2] == row, f'OSF row differs: {lemma}')
        elif kind == 'bonkey-computed-cefr-estimate':
            row = move['source_row']
            require(move['aligned'] and target == 'B1' and move['source_word'] == lemma and {'NN': 'n', 'VB': 'v', 'JJ': 'adj', 'RB': 'adv'}[move['source_tag']] == pos and abs(float(row['level']) - 3) <= 0.25 and float(row['level']) == move['raw_level'] and (not row['lemma_word_id'] or row['lemma_word_id'] == row['word_id']), f'Invalid Bonkey estimate: {lemma}')
            if verify_cache:
                require(raw_bonkey['word_pos.csv'][move['source_line'] - 2] == row and words[row['word_id']] == lemma and tags[row['pos_tag_id']] == move['source_tag'], f'Bonkey row differs: {lemma}')
        else:
            raise ValueError(f'Unknown basis: {kind}')
        if kind.endswith('estimate'):
            require(move['from'] == 'C1' and 'cefrj-1.6' not in heads[lemma]['lists'], f'Estimate overrides canonical CEFR-J: {lemma}')
        if not move['aligned']:
            alt = move['learning_sense']
            require(alt['lemma'] == lemma and alt['pos'] == pos and alt['reviewed'] is False, f'Alternate sense mismatch: {lemma}')
            compiler.validate_original(alt, seen)
            for key in ('ipa_us', 'ipa_uk', 'ipa_provenance'):
                require(alt[key] == original[key] and bool(alt[key]), f'Alternate IPA mismatch: {lemma}')
            alt_count += 1
        else:
            require('learning_sense' not in move, f'Unexpected alternate sense: {lemma}')
        basis[kind] += 1
        assignment[lemma] = target
    counts = Counter(assignment.values())
    require(dict(counts) == overlay['counts'], 'Curriculum totals mismatch')
    require(all(counts[level] >= target for level, target in overlay['targets'].items()), 'Curriculum targets unmet')
    covered = Counter(assignment[l] for l in heads if l in compiled)
    return {'headwords':len(heads), 'allocation':dict(counts), 'move_basis':dict(basis), 'alternate_senses':alt_count, 'compiled_unique':len(compiled), 'compiled_in_headwords':sum(covered.values()), 'compiled_outside_headwords':len(compiled.keys()-heads.keys()), 'headwords_without_compiled_record':len(heads.keys()-compiled.keys()), 'compiled_allocation':dict(covered), 'raw_cache_verified':verify_cache}


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--verify-cache', action='store_true')
    args = parser.parse_args()
    print(json.dumps(validate(load(OVERLAY), verify_cache=args.verify_cache), indent=2))
