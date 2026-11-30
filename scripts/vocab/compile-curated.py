"""Compile original, edited vocabulary into source-traceable word batches.

Author glosses and bilingual examples in curated/*.json. IPA is read only from
active, checksum-verified pronunciation batches. Explicitly opted-in estimates
are read from separate, checksum-verified fallback batches.
The command makes no database or network calls and never marks a word reviewed.
"""

import argparse
import gzip
import hashlib
import json
import os
from pathlib import Path
import re
import tempfile


ROOT = Path(__file__).resolve().parents[2]
VOCAB = ROOT / 'content' / 'vocab'
IPA = ROOT / 'scripts' / 'vocab' / 'ipa'
MANIFEST = ROOT / 'scripts' / 'vocab' / 'coverage-ipa.json'
DEFAULT_CURATED = ROOT / 'scripts' / 'vocab' / 'curated' / 'it-core-001.json'
DEFAULT_OUTPUT = VOCAB / 'words' / 'words-it-core-001.json'
POS = {'n', 'v', 'adj', 'adv', 'prep', 'conj', 'pron', 'det', 'num', 'interj', 'phr'}


def read_json(path):
    return json.loads(path.read_text(encoding='utf-8-sig'))


def sha256(content):
    return hashlib.sha256(content).hexdigest()


def lexical_revision(report):
    reference = report.get('lexical_revision')
    if reference is None:
        return None
    path = ROOT / reference['file']
    if (not path.is_relative_to(IPA.parent) or sha256(path.read_bytes()) != reference['sha256']
            or read_json(IPA.parent / 'coverage-wordlist.json').get('lexical_revision') != reference):
        raise ValueError('Lexical revision checksum or manifest mismatch')
    overlay = read_json(path)
    if (overlay['base_headwords_sha256'] != reference['base_headwords_sha256']
            or overlay['headwords_sha256'] != reference['headwords_sha256']
            or len(overlay['added']) != reference['added_rows']
            or len(overlay['retired']) != reference['retired_rows']
            or len(overlay.get('updated', [])) != reference.get('updated_rows', 0)):
        raise ValueError('Lexical revision metadata mismatch')
    return overlay


def historical_headwords(report):
    path = VOCAB / 'headwords.json'
    heads = read_json(path)
    overlay = lexical_revision(report)
    if overlay is None:
        return heads, sha256(path.read_bytes())
    by_lemma = {row['lemma']: row for row in heads}
    added = {item['row']['lemma']: item['row'] for item in overlay['added']}
    if (len(by_lemma) != len(heads) or len(added) != len(overlay['added'])
            or sha256(path.read_bytes()) != overlay['headwords_sha256']
            or any(by_lemma.get(lemma) != row for lemma, row in added.items())):
        raise ValueError('Lexical revision added rows mismatch')
    updated = {}
    for item in overlay.get('updated', []):
        before, after = item['before'], item['after']
        lemma = before['lemma']
        if (lemma in updated or lemma in added or after['lemma'] != lemma
                or by_lemma.get(lemma) != after or not item.get('evidence')):
            raise ValueError(f'Lexical revision updated row mismatch: {lemma}')
        updated[lemma] = before
    historical = [updated.get(row['lemma'], row) for row in heads if row['lemma'] not in added]
    for item in sorted(overlay['retired'], key=lambda item: item['index']):
        if item['row']['lemma'] in by_lemma or not 0 <= item['index'] <= len(historical):
            raise ValueError('Lexical revision retired row mismatch')
        historical.insert(item['index'], item['row'])
    data = ('[\n' + ',\n'.join(json.dumps(row, ensure_ascii=False, separators=(',', ':'))
                               for row in historical) + '\n]\n').encode('utf-8')
    if sha256(data) != overlay['base_headwords_sha256']:
        raise ValueError('Lexical revision does not reproduce prior headwords')
    return historical, sha256(data)


def ipa_exclusions(report):
    overlay = lexical_revision(report)
    if overlay is None:
        return {}
    batches = {batch['file']: batch for batch in report['batches'] + report.get('fallback', {}).get('batches', [])}
    exclusions = {}
    for item in overlay['ipa_exclusions']:
        batch = batches.get(item['file'])
        key = (item['file'], item['row']['lemma'])
        if (key in exclusions or batch is None or batch['sha256'] != item['batch_sha256']
                or batch['dialect'] != item['dialect'] or not item['reason']
                or sha256((IPA / item['file']).read_bytes()) != item['batch_sha256']
                or item['row'] not in read_json(IPA / item['file'])):
            raise ValueError(f'Invalid archived IPA row: {key}')
        exclusions[key] = item['row']
    return exclusions


def validate_pos_evidence(report):
    reference = report.get('pos_evidence')
    if reference is None:
        return
    path = ROOT / reference['file']
    if not path.is_relative_to(IPA.parent) or sha256(path.read_bytes()) != reference['sha256']:
        raise ValueError('POS evidence checksum mismatch')
    overlay = read_json(path)
    heads, head_sha = historical_headwords(report)
    if (overlay['headwords_sha256'] != head_sha
            or overlay['base_headwords_sha256'] != reference['base_headwords_sha256']
            or len(overlay['rows']) != reference['updated_rows']):
        raise ValueError('POS evidence revision mismatch')
    by_lemma = {row['lemma']: row for row in heads}
    changed = set()
    for row in overlay['rows']:
        lemma = row['lemma']
        if (lemma in changed or lemma not in by_lemma
                or by_lemma[lemma]['pos_candidates'] != row['after']
                or set(row['before']) | set(row['selected_pos']) != set(row['after'])
                or not set(row['selected_pos']) <= POS or not row['evidence']):
            raise ValueError(f'Invalid POS evidence row: {lemma}')
        changed.add(lemma)
        by_lemma[lemma]['pos_candidates'] = row['before']
    base = ('[\n' + ',\n'.join(json.dumps(row, ensure_ascii=False, separators=(',', ':'))
                               for row in heads) + '\n]\n').encode('utf-8')
    if sha256(base) != overlay['base_headwords_sha256']:
        raise ValueError('POS evidence does not reproduce the original headwords')


def sourced_pronunciations():
    report = read_json(MANIFEST)
    if sha256((VOCAB / 'headwords.json').read_bytes()) != report['input_sha256']:
        raise ValueError('Headword checksum differs from the IPA manifest; regenerate IPA first')
    validate_pos_evidence(report)
    exclusions = ipa_exclusions(report)
    catalog = {source['key']: source for source in read_json(ROOT / 'content/sources/sources.json')}
    pronunciations = {'us': {}, 'uk': {}}
    for batch in report['batches']:
        path = IPA / batch['file']
        if not path.is_file() or sha256(path.read_bytes()) != batch['sha256']:
            raise ValueError(f'IPA manifest checksum mismatch: {batch["file"]}')
        if batch['source'] not in catalog or not catalog[batch['source']].get('license_evidence'):
            raise ValueError(f'Missing verified license for {batch["source"]}')
        dialect = batch['dialect']
        rows = read_json(path)
        if len(rows) != batch['rows']:
            raise ValueError(f'IPA batch count mismatch: {batch["file"]}')
        for record in rows:
            lemma = record['lemma']
            if exclusions.get((batch['file'], lemma)) == record:
                continue
            if lemma in pronunciations[dialect] or record['source'] != batch['source']:
                raise ValueError(f'Duplicate or mismatched IPA source: {lemma} ({dialect})')
            provenance = {
                'source': batch['source'],
                'license': catalog[batch['source']]['license'],
                'batch_file': 'scripts/vocab/ipa/' + batch['file'],
                'batch_sha256': batch['sha256'],
            }
            if record.get('pronunciation_spelling'):
                provenance['pronunciation_spelling'] = record['pronunciation_spelling']
            pronunciation = record['ipa_' + dialect]
            # The word schema stores one IPA transcription. Preserve the
            # source's alternatives when selecting the first listed variant.
            if pronunciation.startswith('/') and pronunciation.endswith('/') and ', ' in pronunciation:
                provenance['source_transcription'] = pronunciation
                pronunciation = '/' + pronunciation[1:-1].split(', ', 1)[0] + '/'
            variants = record.get('ipa_' + dialect + '_variants', [])
            pronunciations[dialect][lemma] = (pronunciation, provenance, variants)
    return pronunciations, report


def estimated_pronunciations(report):
    fallback = report.get('fallback', {})
    estimates = {'us': {}, 'uk': {}}
    if not fallback:
        return estimates
    exclusions = ipa_exclusions(report)
    for batch in fallback['batches']:
        dialect = batch['dialect']
        path = IPA / batch['file']
        if (dialect not in estimates or batch['source'] != 'llm-ipa-fallback'
                or batch['status'] != 'estimated' or not path.is_relative_to(IPA / 'llm-fallback')
                or not path.is_file() or sha256(path.read_bytes()) != batch['sha256']):
            raise ValueError(f'Invalid estimated IPA batch: {batch["file"]}')
        rows = read_json(path)
        if len(rows) != batch['rows'] or not 1 <= len(rows) <= 500:
            raise ValueError(f'Estimated IPA batch count mismatch: {batch["file"]}')
        for row in rows:
            lemma = row['lemma']
            if exclusions.get((batch['file'], lemma)) == row:
                continue
            pronunciation = row['ipa_' + dialect]
            if (lemma not in report['missing'][dialect] or lemma in estimates[dialect]
                    or row['source'] != 'llm-ipa-fallback' or row['status'] != 'estimated'
                    or row['reviewed'] is not False or not row.get('method')
                    or any(key in row for key in ('license', 'evidence_url', 'source_url', 'revision_id'))
                    or not re.fullmatch(r'/[^/\d\nA-Z]+/', pronunciation)):
                raise ValueError(f'Invalid estimated IPA row: {lemma} ({dialect})')
            provenance = {
                'source': 'llm-ipa-fallback', 'status': 'estimated', 'reviewed': False,
                'method': row['method'], 'batch_file': 'scripts/vocab/ipa/' + batch['file'],
                'batch_sha256': batch['sha256'],
            }
            if 'estimated_senses' in row:
                senses = row['estimated_senses']
                if (not isinstance(senses, list) or not senses
                        or any(not isinstance(sense, dict)
                               or not isinstance(sense.get('ipa'), str)
                               or not re.fullmatch(r'/[^/\d\nA-Z]+/', sense['ipa'])
                               or not isinstance(sense.get('pos'), list)
                               or not sense['pos']
                               or any(not isinstance(pos, str) or pos not in POS for pos in sense['pos'])
                               or not isinstance(sense.get('sense'), str)
                               or not sense['sense'].strip()
                               for sense in senses)
                        or pronunciation != senses[0]['ipa']):
                    raise ValueError(f'Invalid estimated IPA senses: {lemma} ({dialect})')
                provenance['estimated_senses'] = senses
            estimates[dialect][lemma] = (pronunciation, provenance, [])
    remaining = {d: set(report['missing'][d]) - estimates[d].keys() for d in estimates}
    if (any(len(estimates[d]) != fallback['counts'][d]
            or remaining[d] != set(fallback['missing'][d]) for d in estimates)
            or fallback['both'] != report['headwords'] - len(remaining['us'] | remaining['uk'])
            or fallback['complete'] != (not any(remaining.values()))):
        raise ValueError('Estimated IPA manifest coverage mismatch')
    return estimates


def select_pronunciation(item, dialect, sourced):
    pronunciation, provenance, variants = sourced
    selection = item.get('ipa_selection', {}).get(dialect)
    if 'estimated_senses' in provenance:
        matches = [sense for sense in provenance['estimated_senses']
                   if sense['ipa'] == selection and item.get('pos') in sense['pos']]
        if not matches:
            raise ValueError(f'Explicit sense-compatible estimated IPA selection required: {item["lemma"]} ({dialect})')
        pronunciation = selection
        provenance = {**provenance, 'selected_estimated_senses': matches}
    elif selection is not None and selection != pronunciation:
        if selection not in variants:
            raise ValueError(f'Unattested IPA selection: {item["lemma"]} ({dialect})')
        pronunciation = selection
        provenance = {**provenance, 'source_variants': variants}
    rules = item.get('ipa_normalization', {}).get(dialect, [])
    if not rules:
        return pronunciation, provenance
    if dialect != 'uk' or provenance['source'] != 'kaikki-simple':
        raise ValueError(f'Unsupported IPA normalization source: {item["lemma"]} ({dialect})')
    replacements = {
        'apostrophe-to-primary-stress': ("'", 'ˈ'),
        'greek-epsilon-to-ipa-epsilon': ('ε', 'ɛ'),
        'affricate-ligature-expansion': ('ʤ', 'dʒ'),
        'omit-optional-r-nonrhotic': ('(r)', ''),
    }
    original = pronunciation
    for rule in rules:
        if rule not in replacements or replacements[rule][0] not in pronunciation:
            raise ValueError(f'Inapplicable IPA normalization: {item["lemma"]} ({rule})')
        old, new = replacements[rule]
        pronunciation = pronunciation.replace(old, new)
    return pronunciation, {**provenance, 'source_transcription': original, 'normalization': rules}


def existing_legacy_lemmas():
    seen = set()
    for file in VOCAB.glob('*.json'):
        if file.name == 'headwords.json':
            continue
        for lesson in read_json(file).get('lessons', []):
            for word in lesson.get('words', []):
                seen.add(word['word'].lower().strip())
    return seen


def core036_sense_evidence(curated):
    if curated.resolve() != (ROOT / 'scripts/vocab/curated/core-036.json').resolve():
        return {}, {}
    path = IPA / 'wiktionary-en/core036-sense.json'
    expected = '9852995084b74585e5f2f0d4db824628847d16dcb0eb15f071ec2b78158453fb'
    if sha256(path.read_bytes()) != expected:
        raise ValueError('Core036 sense evidence checksum mismatch')
    document = read_json(path)
    catalog = {s['key']: s for s in read_json(ROOT / 'content/sources/sources.json')}
    source = catalog[document['source']]
    if not source.get('license_evidence') or source['license'] != document['license']:
        raise ValueError('Core036 sense evidence license mismatch')
    rows = {(r['lemma'], r['pos']): r for r in document['entries']}
    provenance = {'source': document['source'], 'license': source['license'],
                  'batch_file': 'scripts/vocab/ipa/wiktionary-en/core036-sense.json',
                  'batch_sha256': expected}
    return rows, provenance


def core051_uk_editorial_evidence(curated):
    if curated.resolve() != (ROOT / 'scripts/vocab/curated/core-051.json').resolve():
        return {}, {}
    path = IPA / 'kaikki-simple/core051-uk-editorial.json'
    expected = 'ef0e37bdc603da25a794b27705ac3b44c8f2d8bc893e6658458aca3d873920dc'
    if sha256(path.read_bytes()) != expected:
        raise ValueError('Core051 UK editorial evidence checksum mismatch')
    document = read_json(path)
    catalog = {source['key']: source for source in read_json(ROOT / 'content/sources/sources.json')}
    source = catalog[document['source']]
    if document['source'] != 'kaikki-simple' or not source.get('license_evidence') or source['license'] != document['license']:
        raise ValueError('Core051 UK editorial evidence license mismatch')
    rows = {(row['lemma'], row['pos']): row for row in document['entries']}
    if set(rows) != {('lesbian', 'n'), ('reverend', 'n')}:
        raise ValueError('Unexpected Core051 UK editorial evidence entries')
    for row in rows.values():
        receipt = row['raw_receipt']
        if receipt['raw_transcription'] != row['ipa_uk'] or receipt['source_spelling'] != row['lemma'] or receipt['source_pos'] != 'noun':
            raise ValueError('Core051 UK editorial receipt mismatch')
        if not any(download['sha256'] == receipt['source_sha256'] and download['url'] == receipt['source_url'] for download in source['downloads']):
            raise ValueError('Core051 UK editorial source download mismatch')
        if 'UK' not in receipt['raw_tags'] and not row.get('dialect_confirmation'):
            raise ValueError('Core051 UK editorial dialect evidence missing')
    return rows, {'source': document['source'], 'license': source['license'],
                  'batch_file': 'scripts/vocab/ipa/kaikki-simple/core051-uk-editorial.json',
                  'batch_sha256': expected}



def core052_editorial_evidence(curated):
    if curated.resolve() != (ROOT / 'scripts/vocab/curated/core-052.json').resolve():
        return {}, {}
    path = IPA / 'wiktionary-en/core052-editorial.json'
    expected = '70011c4e10b7b426997eabbd03327a57e7d54b6128cbbbc7eff658c997cad71a'
    if sha256(path.read_bytes()) != expected:
        raise ValueError('Core052 editorial evidence checksum mismatch')
    document = read_json(path)
    catalog = {s['key']: s for s in read_json(ROOT / 'content/sources/sources.json')}
    source = catalog[document['source']]
    if document['source'] != 'wiktionary-en' or not source.get('license_evidence') or source['license'] != document['license']:
        raise ValueError('Core052 editorial evidence license mismatch')
    rows = {(row['lemma'], row['pos'], row['dialect']): row for row in document['entries']}
    if set(rows) != {('microscopy', 'n', 'uk'), ('penicillin', 'n', 'uk'), ('retrospect', 'n', 'uk'), ('hospitable', 'adj', 'us')}:
        raise ValueError('Unexpected Core052 editorial entries')
    return rows, {'source': document['source'], 'license': source['license'],
                  'batch_file': 'scripts/vocab/ipa/wiktionary-en/core052-editorial.json',
                  'batch_sha256': expected}


def core053_editorial_evidence(curated):
    if curated.resolve() != (ROOT / 'scripts/vocab/curated/core-053.json').resolve():
        return {}, {}
    path = IPA / 'wiktionary-en/core053-editorial.json'
    expected = '8cf9005d1c23fdb9e3943773bdcc5776bcd3f609e927f78a6331d3e73533d12c'
    if sha256(path.read_bytes()) != expected:
        raise ValueError('Core053 editorial evidence checksum mismatch')
    document = read_json(path)
    catalog = {s['key']: s for s in read_json(ROOT / 'content/sources/sources.json')}
    source = catalog[document['source']]
    if document['source'] != 'wiktionary-en' or not source.get('license_evidence') or source['license'] != document['license']:
        raise ValueError('Core053 editorial evidence license mismatch')
    rows = {(row['lemma'], row['pos'], row['dialect']): row for row in document['entries']}
    expected_keys = {
        ('misconduct', 'n', 'us'), ('misconduct', 'n', 'uk'),
        ('kilo', 'n', 'us'), ('kilo', 'n', 'uk'),
        ('feverishly', 'adv', 'us'), ('feverishly', 'adv', 'uk'),
        ('gymnastic', 'adj', 'uk'),
        ('diphtheria', 'n', 'us'), ('diphtheria', 'n', 'uk'),
        ('bombard', 'v', 'us'), ('bombard', 'v', 'uk'),
    }
    if set(rows) != expected_keys or len(document['entries']) != len(rows):
        raise ValueError('Unexpected Core053 editorial entries')
    for row in rows.values():
        if row['ipa'] not in row['excerpt'] or f"oldid={row['revision_id']}" not in row['url']:
            raise ValueError('Core053 editorial source receipt mismatch')
    return rows, {'source': document['source'], 'license': source['license'],
                  'batch_file': 'scripts/vocab/ipa/wiktionary-en/core053-editorial.json',
                  'batch_sha256': expected}


def core054_editorial_evidence(curated):
    if curated.resolve() != (ROOT / 'scripts/vocab/curated/core-054.json').resolve():
        return {}, {}
    path = IPA / 'wiktionary-en/core054-editorial.json'
    expected = '2e2aea67f2d8a6d3a55edd159d529ef433ebde48b84c4e7d9a65cff02b0c7b18'
    if sha256(path.read_bytes()) != expected:
        raise ValueError('Core054 editorial evidence checksum mismatch')
    document = read_json(path)
    catalog = {s['key']: s for s in read_json(ROOT / 'content/sources/sources.json')}
    source = catalog[document['source']]
    if document['source'] != 'wiktionary-en' or not source.get('license_evidence') or source['license'] != document['license']:
        raise ValueError('Core054 editorial evidence license mismatch')
    rows = {(row['lemma'], row['pos'], row['dialect']): row for row in document['entries']}
    expected_keys = {('rarity', 'n', 'uk'), ('charisma', 'n', 'uk')}
    if set(rows) != expected_keys or len(document['entries']) != len(rows):
        raise ValueError('Unexpected Core054 editorial entries')
    for row in rows.values():
        if row['ipa'] not in row['excerpt'] or f"oldid={row['revision_id']}" not in row['url']:
            raise ValueError('Core054 editorial source receipt mismatch')
    return rows, {'source': document['source'], 'license': source['license'],
                  'batch_file': 'scripts/vocab/ipa/wiktionary-en/core054-editorial.json',
                  'batch_sha256': expected}


def core054_uk_corroboration(curated):
    if curated.resolve() != (ROOT / 'scripts/vocab/curated/core-054.json').resolve():
        return {}, {}
    relative = 'content/_reports/core054-uk-corroboration.json'
    path = ROOT / relative
    expected = 'a2c8853f65375a4dc2d344f9d5c0b4dea78167c18833bb83319232b1a5bd907f'
    if sha256(path.read_bytes()) != expected:
        raise ValueError('Core054 UK corroboration checksum mismatch')
    entries = read_json(path)['entries']
    rows = {(row['lemma'], row['pos'], row['dialect']): row for row in entries}
    if set(rows) != {('registrar', 'n', 'uk'), ('charisma', 'n', 'uk')} or len(rows) != len(entries):
        raise ValueError('Unexpected Core054 UK corroboration entries')
    for row in rows.values():
        if len(row['sources']) != 2 or any(source['dialect'] != 'UK' for source in row['sources']):
            raise ValueError('Core054 UK corroboration dialect mismatch')
        for source in row['sources']:
            normalized = source['ipa_as_displayed'].replace('(r)', '').replace(' r/', '/').replace('.', '').replace('r', 'ɹ')
            if normalized != row['after']:
                raise ValueError('Core054 UK corroboration transcription mismatch')
    return rows, {'batch_file': relative, 'batch_sha256': expected}


def core055_editorial_evidence(curated):
    if curated.resolve() != (ROOT / 'scripts/vocab/curated/core-055.json').resolve():
        return {}, {}
    path = IPA / 'kaikki-simple/core055-uk-editorial.json'
    expected = 'c815c36c949832ddd88e2c6bf735a71d13f5d77122b402e88e3f3739c5ac1e4d'
    if sha256(path.read_bytes()) != expected:
        raise ValueError('Core055 editorial evidence checksum mismatch')
    document = read_json(path)
    catalog = {s['key']: s for s in read_json(ROOT / 'content/sources/sources.json')}
    source = catalog['kaikki-simple']
    if document['source'] != 'kaikki-simple' or not source.get('license_evidence') or source['license'] != document['license']:
        raise ValueError('Core055 editorial evidence license mismatch')
    rows = {(row['lemma'], row['pos'], row['dialect']): row for row in document['entries']}
    if set(rows) != {('populace', 'n', 'uk'), ('archipelago', 'n', 'uk'), ('causal', 'adj', 'uk')} or len(rows) != len(document['entries']):
        raise ValueError('Unexpected Core055 editorial entries')
    for row in rows.values():
        if (row['source'] != document['source'] or row['license'] != source['license']
                or row['raw_sound']['ipa'] != row['ipa'] or 'UK' not in row['raw_sound']['tags']
                or not any(download['sha256'] == row['source_sha256'] for download in source['downloads'])):
            raise ValueError('Core055 editorial source receipt mismatch')
    return rows, {'source': document['source'], 'license': source['license'],
                  'batch_file': 'scripts/vocab/ipa/kaikki-simple/core055-uk-editorial.json',
                  'batch_sha256': expected}


def core055_revision_two_evidence(curated):
    if curated.resolve() != (ROOT / 'scripts/vocab/curated/core-055.json').resolve():
        return {}
    relative = 'content/_reports/core055-proposed-ipa-evidence-v2.json'
    path = ROOT / relative
    expected = '709fdabd8491bc975cd8705039e396cc10d20ff030883aecb7ab6e6885008462'
    if sha256(path.read_bytes()) != expected:
        raise ValueError('Core055 revision-two evidence checksum mismatch')
    proposals = read_json(path)['proposed_overlays']
    rows = {(row['lemma'], row['dialect']): row for row in proposals}
    if set(rows) != {('frantic', 'uk'), ('gastric', 'uk'), ('oatmeal', 'uk'),
                     ('lipid', 'us'), ('turquoise', 'uk'), ('pristine', 'uk'),
                     ('mirage', 'uk'), ('epitome', 'uk'), ('perpendicular', 'uk')} or len(rows) != len(proposals):
        raise ValueError('Unexpected Core055 revision-two entries')
    catalog = {s['key']: s for s in read_json(ROOT / 'content/sources/sources.json')}
    source = catalog['kaikki-simple']
    raw = ROOT / 'scripts/vocab/.cache/kaikki-simple.jsonl.gz'
    raw_hash = sha256(raw.read_bytes())
    if not source.get('license_evidence') or not any(d['sha256'] == raw_hash for d in source['downloads']):
        raise ValueError('Core055 revision-two raw source license or checksum mismatch')
    by_line = {row['local_kaikki_receipts'][0]['source_line_number']: (key, row)
               for key, row in rows.items()}
    verified = {}
    with gzip.open(raw, 'rt', encoding='utf-8') as stream:
        for number, line in enumerate(stream, 1):
            if number not in by_line:
                continue
            key, row = by_line[number]
            lemma, dialect = key
            proof = row['local_kaikki_receipts'][0]
            record = json.loads(line)
            if (proof['source_sha256'] != raw_hash or proof['license'] != source['license']
                    or sha256(line.rstrip('\r\n').encode()) != proof['source_line_sha256']
                    or record.get('word') != lemma or record.get('pos') != proof['pos']
                    or record.get('lang_code') != 'en'
                    or any(sound not in record.get('sounds', []) for sound in proof['sounds'])):
                raise ValueError(f'Core055 revision-two source line mismatch: {lemma}')
            external = row['external_receipt']
            if external['dialect'].lower() != dialect or external['source'] != 'Cambridge Dictionary':
                raise ValueError(f'Core055 revision-two corroboration mismatch: {lemma}')
            pronunciation = row['proposed_ipa']
            provenance = {'source': 'kaikki-simple', 'license': source['license'],
                          'batch_file': relative, 'batch_sha256': expected,
                          'source_url': proof['dictionary_page'], 'corroboration_url': external['url']}
            # Use the explicitly attested licensed variant for epitome, rather than
            # substituting Cambridge's different initial vowel.
            if lemma == 'epitome':
                pronunciation = proof['sounds'][0]['ipa']
            elif lemma == 'gastric':
                # The archived /æ/ variant is tagged US only. Keep that receipt
                # separate and cite the factual UK IPA as editorial corroboration.
                if external['ipa_as_displayed'] != pronunciation:
                    raise ValueError('Core055 gastric external transcription mismatch')
                provenance = {'source': 'editorial-corroboration',
                              'license': 'Factual IPA notation; third-party source cited for corroboration',
                              'batch_file': relative, 'batch_sha256': expected,
                              'source_url': external['url']}
            else:
                def normalize(value):
                    return value.replace('(r)', '').replace('(w)', 'w').replace('.', '')
                matching = [sound for sound in proof['sounds']
                            if normalize(sound['ipa']) == normalize(pronunciation)
                            and (not sound.get('tags') or dialect.upper() in sound['tags'])]
                if not matching:
                    raise ValueError(f'Core055 revision-two pronunciation mismatch: {lemma}')
                if not matching[0].get('tags') and normalize(external['ipa_as_displayed']) != normalize(pronunciation):
                    raise ValueError(f'Core055 revision-two untagged IPA lacks corroboration: {lemma}')
                provenance['source_transcription'] = matching[0]['ipa']
            verified[key] = (row['current_ipa'], pronunciation, provenance)
            if verified.keys() == rows.keys():
                break
    if verified.keys() != rows.keys():
        raise ValueError('Core055 revision-two receipt coverage mismatch')
    return verified


def core056_editorial_evidence(curated):
    if curated.resolve() != (ROOT / 'scripts/vocab/curated/core-056.json').resolve():
        return {}
    path = ROOT / 'content/_reports/core056-editorial-resolution.json'
    expected = '521134d03f19de4294458d8d7f600d7a6079a05735b3585b730091174e3bbc1c'
    if sha256(path.read_bytes()) != expected:
        raise ValueError('Core056 editorial evidence checksum mismatch')
    document = read_json(path)
    rows = {row['lemma']: row['ipa_uk_change'] for row in document['findings'] if 'ipa_uk_change' in row}
    if set(rows) != {'preparedness', 'racially', 'reassurance', 'exponentially', 'patriarch'}:
        raise ValueError('Unexpected Core056 editorial entries')
    catalog = {s['key']: s for s in read_json(ROOT / 'content/sources/sources.json')}
    for row in rows.values():
        proof = row['proof']
        if not all(sha256(excerpt['text'].encode('utf-8')) == excerpt['sha256'] for excerpt in proof['excerpts']):
            raise ValueError('Core056 editorial excerpt checksum mismatch')
        if proof['source'] == 'wiktionary-en':
            source = catalog['wiktionary-en']
            if not source.get('license_evidence') or source['license'] != proof['license'] or f"oldid={proof['revision_id']}" not in proof['url']:
                raise ValueError('Core056 Wiktionary source receipt mismatch')
        elif proof['source'] != 'external corroboration' or proof['usage'] != 'Factual corroboration only; third-party page not redistributed':
            raise ValueError('Core056 unsupported editorial source')
    return rows


def apply_core056_editorial(lemma, pronunciation, provenance, row):
    if row['before'] != pronunciation or provenance['source'] != 'ipa-dict-uk':
        raise ValueError(f'Core056 original pronunciation mismatch: {lemma}')
    proof = row['proof']
    bases = {
        'racially': 'Editorial stress normalization of raw /ɹˈeɪʃəlˌi/, verified against Oxford UK.',
        'preparedness': 'Oxford UK transcription corroborates the syllabic -ed; Wiktionary RP explicitly includes optional /ɹɪ/.',
        'reassurance': 'Oxford UK transcription corroborates the cached Simple Wiktionary general-English /riəˈʃʊə(r)əns/; no /ʃj/.',
        'exponentially': 'UK-tagged Wiktionary source /ɛkspə(ʊ)ˈnɛnʃəli/ explicitly permits omission of optional /ʊ/; selected that variant to satisfy strict IPA syntax and avoid final secondary stress.',
        'patriarch': 'Both /eɪ/ and /æ/ variants attested in the UK; select the first UK variant.',
    }
    source = proof['source'] if proof['source'] == 'wiktionary-en' else 'editorial-corroboration'
    license_name = proof.get('license', 'Factual IPA notation; third-party source cited for corroboration')
    return row['after'], {'source': source, 'source_url': proof['url'], 'license': license_name,
                          'source_sha256': proof['sha256'], 'original_provenance': provenance,
                          'basis': bases[lemma]}


def validate_original(item, seen_sentences):
    lemma = item['lemma']
    selections = item.get('ipa_selection', {})
    if not isinstance(selections, dict) or any(
        accent not in ('us', 'uk') or not isinstance(value, str) or not value
        for accent, value in selections.items()
    ):
        raise ValueError(f'Invalid IPA selection: {lemma}')
    normalizations = item.get('ipa_normalization', {})
    if not isinstance(normalizations, dict) or any(
        accent != 'uk' or not isinstance(rules, list) or not rules
        or any(not isinstance(rule, str) for rule in rules)
        or len(set(rules)) != len(rules)
        for accent, rules in normalizations.items()
    ):
        raise ValueError(f'Invalid IPA normalization: {lemma}')
    if item.get('pos') not in POS or not re.fullmatch(r'[a-z]+(?:-[a-z]+)*', lemma):
        raise ValueError(f'Invalid lemma/POS: {lemma}')
    if not 1 <= len(item.get('meaning_vi', '')) <= 120:
        raise ValueError(f'Missing or long Vietnamese meaning: {lemma}')
    definition = item.get('definition_en', '')
    if not 1 <= len(definition.split()) <= 20:
        raise ValueError(f'English definition must contain 1–20 words: {lemma}')
    examples = item.get('examples')
    if not isinstance(examples, list) or len(examples) != 2:
        raise ValueError(f'Exactly two authored examples required: {lemma}')
    for example in examples:
        en, vi = example['en'].strip(), example['vi'].strip()
        if not 1 <= len(en.split()) <= 18 or not vi:
            raise ValueError(f'Example is empty or exceeds 18 English words: {lemma}')
        if not re.search(r'(?<!\w)' + re.escape(lemma) + r'(?:s|es|ed|ing)?(?!\w)', en, re.I):
            raise ValueError(f'Example lacks explicit lemma: {lemma}: {en}')
        normalized = re.sub(r'\W+', ' ', en.casefold()).strip()
        if normalized in seen_sentences:
            raise ValueError(f'Duplicate example sentence: {en}')
        seen_sentences.add(normalized)
    if not isinstance(item.get('topics'), list) or not item['topics']:
        raise ValueError(f'At least one topic required: {lemma}')
    for collocation in item.get('collocations', []):
        if not collocation.get('en') or not collocation.get('vi'):
            raise ValueError(f'Incomplete collocation: {lemma}')


def core054_supplement(curated, heads, ipa):
    if curated.resolve() != (ROOT / 'scripts/vocab/curated/core-054.json').resolve():
        return
    path = ROOT / 'scripts/vocab/core-054-source-manifest.json'
    if sha256(path.read_bytes()) != 'b1bc9462cef4c87072cbfb16db1e4a794da69225376e89b9a3bb9dc975b7834d':
        raise ValueError('Core054 supplemental source manifest checksum mismatch')
    manifest = read_json(path)
    catalog = {s['key']: s for s in read_json(ROOT / 'content/sources/sources.json')}
    for key, receipt in manifest['raw_source_receipts'].items():
        if not catalog[key].get('license_evidence') or receipt not in catalog[key]['downloads']:
            raise ValueError(f'Core054 source receipt or license mismatch: {key}')
    head_path = ROOT / manifest['headwords_file']
    if sha256(head_path.read_bytes()) != manifest['headwords_sha256']:
        raise ValueError('Core054 supplemental headword checksum mismatch')
    rows = read_json(head_path)
    new_heads = {r['lemma']: r for r in rows}
    if len(rows) != 150 or len(new_heads) != len(rows) or new_heads.keys() & heads.keys():
        raise ValueError('Core054 supplemental headword coverage or overlap mismatch')
    for batch in manifest['batches']:
        batch_path = IPA / batch['file']
        if sha256(batch_path.read_bytes()) != batch['sha256']:
            raise ValueError(f'Core054 IPA checksum mismatch: {batch_path}')
        dialect = batch['dialect']
        records = read_json(batch_path)
        if len(records) != batch['rows'] or {r['lemma'] for r in records} != new_heads.keys():
            raise ValueError(f'Core054 IPA coverage mismatch: {dialect}')
        provenance = {'source': batch['source'], 'license': catalog[batch['source']]['license'],
                      'batch_file': 'scripts/vocab/ipa/' + batch['file'], 'batch_sha256': batch['sha256']}
        for record in records:
            lemma = record['lemma']
            if lemma in ipa[dialect] or record['source'] != batch['source']:
                raise ValueError(f'Core054 IPA overlap or source mismatch: {lemma}')
            ipa[dialect][lemma] = (record['ipa_' + dialect], provenance, record['ipa_' + dialect + '_variants'])
    heads.update(new_heads)


def core055_supplement(curated, heads, ipa):
    if curated.resolve() != (ROOT / 'scripts/vocab/curated/core-055.json').resolve():
        return
    path = ROOT / 'scripts/vocab/core-055-source-manifest.json'
    if sha256(path.read_bytes()) != '509c1e2e078470704edf8c06fb4d0e42cfd28656f4fe1fca366ca3dd0d70b3b7':
        raise ValueError('Core055 supplemental source manifest checksum mismatch')
    manifest = read_json(path)
    catalog = {s['key']: s for s in read_json(ROOT / 'content/sources/sources.json')}
    for key, receipt in manifest['raw_source_receipts'].items():
        if not catalog[key].get('license_evidence') or receipt not in catalog[key]['downloads']:
            raise ValueError(f'Core055 source receipt or license mismatch: {key}')
    head_path = ROOT / manifest['headwords_file']
    if sha256(head_path.read_bytes()) != manifest['headwords_sha256']:
        raise ValueError('Core055 supplemental headword checksum mismatch')
    rows = read_json(head_path)
    new_heads = {r['lemma']: r for r in rows}
    if len(rows) != 150 or len(new_heads) != len(rows) or new_heads.keys() & heads.keys():
        raise ValueError('Core055 supplemental headword coverage or overlap mismatch')
    for batch in manifest['batches']:
        batch_path = IPA / batch['file']
        if sha256(batch_path.read_bytes()) != batch['sha256']:
            raise ValueError(f'Core055 IPA checksum mismatch: {batch_path}')
        dialect = batch['dialect']
        records = read_json(batch_path)
        if len(records) != batch['rows'] or {r['lemma'] for r in records} != new_heads.keys():
            raise ValueError(f'Core055 IPA coverage mismatch: {dialect}')
        provenance = {'source': batch['source'], 'license': catalog[batch['source']]['license'],
                      'batch_file': 'scripts/vocab/ipa/' + batch['file'], 'batch_sha256': batch['sha256']}
        for record in records:
            lemma = record['lemma']
            if lemma in ipa[dialect] or record['source'] != batch['source']:
                raise ValueError(f'Core055 IPA overlap or source mismatch: {lemma}')
            ipa[dialect][lemma] = (record['ipa_' + dialect], provenance, record['ipa_' + dialect + '_variants'])
    heads.update(new_heads)


def core056_supplement(curated, heads, ipa):
    if curated.resolve() != (ROOT / 'scripts/vocab/curated/core-056.json').resolve():
        return
    path = ROOT / 'scripts/vocab/core-056-source-manifest.json'
    if sha256(path.read_bytes()) != 'caea34bda178c1b018c981b3c765a8a9f76d96e2f31059384af8d3f0c56978d2':
        raise ValueError('Core056 supplemental source manifest checksum mismatch')
    manifest = read_json(path)
    catalog = {s['key']: s for s in read_json(ROOT / 'content/sources/sources.json')}
    for key, receipt in manifest['raw_source_receipts'].items():
        if not catalog[key].get('license_evidence') or receipt not in catalog[key]['downloads']:
            raise ValueError(f'Core056 source receipt or license mismatch: {key}')
    head_path = ROOT / manifest['headwords_file']
    if sha256(head_path.read_bytes()) != manifest['headwords_sha256']:
        raise ValueError('Core056 supplemental headword checksum mismatch')
    rows = read_json(head_path)
    new_heads = {r['lemma']: r for r in rows}
    if len(rows) != 150 or len(new_heads) != len(rows) or new_heads.keys() & heads.keys():
        raise ValueError('Core056 supplemental headword coverage or overlap mismatch')
    for batch in manifest['batches']:
        batch_path = IPA / batch['file']
        if sha256(batch_path.read_bytes()) != batch['sha256']:
            raise ValueError(f'Core056 IPA checksum mismatch: {batch_path}')
        dialect = batch['dialect']
        records = read_json(batch_path)
        if len(records) != batch['rows'] or {r['lemma'] for r in records} != new_heads.keys():
            raise ValueError(f'Core056 IPA coverage mismatch: {dialect}')
        provenance = {'source': batch['source'], 'license': catalog[batch['source']]['license'],
                      'batch_file': 'scripts/vocab/ipa/' + batch['file'], 'batch_sha256': batch['sha256']}
        for record in records:
            lemma = record['lemma']
            if lemma in ipa[dialect] or record['source'] != batch['source']:
                raise ValueError(f'Core056 IPA overlap or source mismatch: {lemma}')
            ipa[dialect][lemma] = (record['ipa_' + dialect], provenance, record['ipa_' + dialect + '_variants'])
    heads.update(new_heads)


def targeted_ipa_resolution(curated):
    """Verify the two batch-specific stress and pronunciation corrections."""
    pinned = {
        'core-055.json': ('core055-ipa-resolution-v4.json', '1358b611b95ccc841f96e34f633f3d2451cd18a97e5b052a8b29566917d1d2d0'),
        'core-057.json': ('core057-ipa-resolution-v3.json', '90f2d30f8668ee4ace5cff1f0b56017be0d48a93dedcba671f36560253a11eaa'),
    }
    if curated.name not in pinned or curated.resolve() != (ROOT / 'scripts/vocab/curated' / curated.name).resolve():
        return {}
    filename, expected = pinned[curated.name]
    relative = 'content/_reports/' + filename
    path = ROOT / relative
    if sha256(path.read_bytes()) != expected:
        raise ValueError(f'Targeted IPA resolution checksum mismatch: {filename}')
    document = read_json(path)
    if sha256(curated.read_bytes()) != document['curated_sha256']:
        raise ValueError(f'Targeted IPA resolution curated checksum mismatch: {filename}')
    catalog = {source['key']: source for source in read_json(ROOT / 'content/sources/sources.json')}
    uk_path = 'scripts/vocab/.cache/ipa-dict-uk.txt'
    dictionary_path = 'scripts/vocab/.cache/kaikki-simple.jsonl.gz'
    for source_file, key in [(uk_path, 'ipa-dict-uk'), (dictionary_path, 'kaikki-simple')]:
        digest = sha256((ROOT / source_file).read_bytes())
        if (digest != document['source_hashes'][source_file] or not catalog[key].get('license_evidence')
                or not any(download['sha256'] == digest for download in catalog[key]['downloads'])):
            raise ValueError(f'Targeted IPA source checksum or license mismatch: {key}')
    uk_lines = (ROOT / uk_path).read_text(encoding='utf-8').splitlines()
    dictionary_receipts = {row['receipt']['source_line_number'] for row in document['changes']
                           if row['kind'] != 'stress-notation'}
    dictionary_lines = {}
    with gzip.open(ROOT / dictionary_path, 'rt', encoding='utf-8') as stream:
        for number, line in enumerate(stream, 1):
            if number in dictionary_receipts:
                dictionary_lines[number] = line.rstrip('\r\n')
            if dictionary_lines.keys() == dictionary_receipts:
                break
    result = {}
    for row in document['changes']:
        lemma, before, after = row['lemma'], row['before'], row['after']
        original = row['original_raw_receipt']
        raw = uk_lines[original['source_line_number'] - 1]
        if (original['source_file'] != uk_path or original['source_sha256'] != document['source_hashes'][uk_path]
                or sha256(raw.encode()) != original['source_line_sha256']
                or raw.split('\t')[0] != lemma or before not in raw.split('\t')[1].split(', ')
                or row['dialect'] != 'uk' or lemma in result):
            raise ValueError(f'Targeted IPA original receipt mismatch: {lemma}')
        kind = row['kind']
        receipt = row['receipt']
        if kind == 'stress-notation':
            if (receipt != original or re.sub('[ˈˌ]', '', before) != re.sub('[ˈˌ]', '', after)
                    or any(before.count(mark) != after.count(mark) for mark in 'ˈˌ')):
                raise ValueError(f'Targeted IPA stress normalization mismatch: {lemma}')
            key = 'ipa-dict-uk'
            dialect_evidence = 'UK source; editorial syllable-boundary normalization'
        else:
            raw = dictionary_lines[receipt['source_line_number']]
            record = json.loads(raw)
            sound = receipt['sound']
            if (receipt['source_file'] != dictionary_path or receipt['source_sha256'] != document['source_hashes'][dictionary_path]
                    or sha256(raw.encode()) != receipt['source_line_sha256'] or record.get('word') != lemma
                    or record.get('lang_code') != 'en' or record.get('pos') != receipt['pos']
                    or sound not in record.get('sounds', []) or sound.get('ipa') != after):
                raise ValueError(f'Targeted IPA dictionary receipt mismatch: {lemma}')
            if kind == 'uk-tagged-archive' and 'UK' in sound.get('tags', []):
                dialect_evidence = 'Explicit UK-tagged IPA'
            elif kind == 'untagged-fallback' and not sound.get('tags'):
                dialect_evidence = 'Editorial fallback; archived IPA has no dialect tag'
            else:
                raise ValueError(f'Targeted IPA dialect evidence mismatch: {lemma}')
            key = 'kaikki-simple'
        provenance = {'source': key, 'license': catalog[key]['license'], 'batch_file': relative,
                      'batch_sha256': expected, 'source_url': receipt['source_url'],
                      'source_transcription': before if kind == 'stress-notation' else after,
                      'dialect_evidence': dialect_evidence, 'normalization': kind}
        result[lemma] = (before, after, provenance)
    return result


def compile_batch(curated, output, allow_estimated_ipa=False):
    heads = {row['lemma']: row for row in read_json(VOCAB / 'headwords.json')}
    ipa, report = sourced_pronunciations()
    core054_supplement(curated, heads, ipa)
    core055_supplement(curated, heads, ipa)
    core056_supplement(curated, heads, ipa)
    if allow_estimated_ipa:
        for dialect, estimates in estimated_pronunciations(report).items():
            for lemma, pronunciation in estimates.items():
                ipa[dialect].setdefault(lemma, pronunciation)
    sense_rows, sense_provenance = core036_sense_evidence(curated)
    editorial_uk_rows, editorial_uk_provenance = core051_uk_editorial_evidence(curated)
    core052_rows, core052_provenance = core052_editorial_evidence(curated)
    core053_rows, core053_provenance = core053_editorial_evidence(curated)
    core054_rows, core054_provenance = core054_editorial_evidence(curated)
    core054_uk_rows, core054_uk_receipt = core054_uk_corroboration(curated)
    core055_rows, core055_provenance = core055_editorial_evidence(curated)
    core055_revision_two = core055_revision_two_evidence(curated)
    core056_rows = core056_editorial_evidence(curated)
    targeted_ipa_rows = targeted_ipa_resolution(curated)
    source = read_json(curated)
    if not isinstance(source, list) or not 1 <= len(source) <= 500:
        raise ValueError('A curated file must have 1–500 records')
    used = existing_legacy_lemmas()
    for file in (VOCAB / 'words').glob('*.json'):
        if file.resolve() == output.resolve():
            continue
        used.update((row.get('lemma') or row['word']).lower() for row in read_json(file))
    records = []
    sentences = set()
    for item in source:
        lemma = item['lemma']
        validate_original(item, sentences)
        if lemma in used:
            raise ValueError(f'Duplicate lemma with existing vocabulary: {lemma}')
        used.add(lemma)
        head = heads.get(lemma)
        sense = sense_rows.get((lemma, item['pos']))
        if head is None or (item['pos'] not in head['pos_candidates'] and not sense):
            raise ValueError(f'Headword or dictionary POS evidence missing: {lemma}/{item["pos"]}')
        missing = [accent for accent in ('us', 'uk') if lemma not in ipa[accent]]
        if missing:
            raise ValueError(f'Missing IPA {"/".join(missing)}: {lemma}')
        us, us_source = select_pronunciation(item, 'us', ipa['us'][lemma])
        uk, uk_source = select_pronunciation(item, 'uk', ipa['uk'][lemma])
        if sense and 'ipa_uk' in sense:
            uk, uk_source = sense['ipa_uk'], {**sense_provenance, 'source_url': sense['url']}
            us, us_source = sense['ipa_us'], {**sense_provenance, 'source_url': sense['url']}
        editorial_uk = editorial_uk_rows.get((lemma, item['pos']))
        if editorial_uk:
            uk = editorial_uk['ipa_uk']
            uk_source = {**editorial_uk_provenance, 'source_url': editorial_uk['source_url']}
        editorial_us = core052_rows.get((lemma, item['pos'], 'us'))
        editorial_uk = core052_rows.get((lemma, item['pos'], 'uk'))
        if editorial_us:
            us = editorial_us['ipa']
            us_source = {**core052_provenance, 'source_url': editorial_us['url']}
        if editorial_uk:
            uk = editorial_uk['ipa']
            uk_source = {**core052_provenance, 'source_url': editorial_uk['url']}
        editorial_us = core053_rows.get((lemma, item['pos'], 'us'))
        editorial_uk = core053_rows.get((lemma, item['pos'], 'uk'))
        if editorial_us:
            us = editorial_us['ipa']
            us_source = {**core053_provenance, 'source_url': editorial_us['url']}
        if editorial_uk:
            uk = editorial_uk['ipa']
            uk_source = {**core053_provenance, 'source_url': editorial_uk['url']}
        editorial_uk = core054_rows.get((lemma, item['pos'], 'uk'))
        if editorial_uk:
            uk = editorial_uk['ipa']
            uk_source = {**core054_provenance, 'source_url': editorial_uk['url']}
        corroboration = core054_uk_rows.get((lemma, item['pos'], 'uk'))
        if corroboration:
            if uk != corroboration['before']:
                raise ValueError(f'Core054 UK corroboration original mismatch: {lemma}')
            if lemma == 'registrar':
                uk_source = {'source': 'editorial-corroboration',
                             'license': 'Factual IPA notation; third-party source cited for corroboration',
                             **core054_uk_receipt,
                             'source_url': corroboration['sources'][0]['url'],
                             'original_provenance': uk_source, 'original_transcription': uk}
            else:
                uk_source = {**uk_source, 'corroboration_file': core054_uk_receipt['batch_file'],
                             'corroboration_sha256': core054_uk_receipt['batch_sha256']}
            uk_source = {**uk_source, 'corroboration_urls': [source['url'] for source in corroboration['sources']],
                         'basis': corroboration['basis'], 'remaining_uncertainty': corroboration['uncertainty']}
            uk = corroboration['after']
        editorial_uk = core055_rows.get((lemma, item['pos'], 'uk'))
        if editorial_uk:
            uk = editorial_uk['ipa']
            uk_source = {**core055_provenance, 'source_url': editorial_uk['source_url']}
        for dialect, current, provenance in [('us', us, us_source), ('uk', uk, uk_source)]:
            revision = core055_revision_two.get((lemma, dialect))
            if revision is None:
                continue
            before, after, receipt = revision
            if before != current:
                raise ValueError(f'Core055 revision-two original pronunciation mismatch: {lemma}/{dialect}')
            revised_provenance = {**receipt, 'original_provenance': provenance,
                                  'original_transcription': current}
            if dialect == 'us':
                us, us_source = after, revised_provenance
            else:
                uk, uk_source = after, revised_provenance
        if lemma in core056_rows:
            uk, uk_source = apply_core056_editorial(lemma, uk, uk_source, core056_rows[lemma])
        if lemma in targeted_ipa_rows:
            before, after, provenance = targeted_ipa_rows[lemma]
            if uk != before:
                raise ValueError(f'Targeted IPA original pronunciation mismatch: {lemma}')
            uk, uk_source = after, {**provenance, 'original_provenance': uk_source, 'original_transcription': before}
        sense_cefr = item.get('cefr_override')
        allowed_estimates = {}
        if curated.resolve() == (ROOT / 'scripts/vocab/curated/core-052.json').resolve():
            allowed_estimates = {('fell', 'v'): 'B2'}
        elif curated.resolve() == (ROOT / 'scripts/vocab/curated/core-053.json').resolve():
            allowed_estimates = {
                ('twitter', 'v'): 'B2', ('overthrow', 'n'): 'B2',
                ('converse', 'v'): 'B2', ('overwork', 'v'): 'B1',
                ('adverbial', 'n'): 'B1', ('bombard', 'v'): 'B2',
            }
        if sense_cefr and allowed_estimates.get((lemma, item['pos'])) != sense_cefr:
            raise ValueError(f'Unsupported sense-specific CEFR estimate: {lemma}')
        record = {
            'word': sense['word'] if sense else lemma,
            'lemma': lemma,
            'pos': item['pos'],
            'ipa': us,
            'ipa_us': us,
            'ipa_uk': uk,
            'ipa_provenance': {'us': us_source, 'uk': uk_source},
            'meaning_vi': item['meaning_vi'],
            'definition_en': item['definition_en'],
            'examples': [{**example, 'source': 'original'} for example in item['examples']],
            'collocations': item.get('collocations', []),
            'word_family': item.get('word_family', []),
            'synonyms': item.get('synonyms', []),
            'antonyms': item.get('antonyms', []),
            'cefr': sense_cefr or head['cefr'],
            'cefr_basis': 'editorial-sense-estimate' if sense_cefr else ('cefrj-1.6' if 'cefrj-1.6' in head['lists'] else 'rank-estimate'),
            'frequency_rank': head['rank'],
            'lists': head['lists'],
            'topics': item['topics'],
            'source': 'original',
            'reviewed': False,
        }
        if item.get('register'):
            record['register'] = item['register']
        records.append(record)
    payload = (json.dumps(records, ensure_ascii=False, indent=2) + '\n').encode('utf-8')
    if len(payload) > 2_000_000:
        raise ValueError('Batch exceeds 2 MB')
    return payload, report


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--curated', type=Path, default=DEFAULT_CURATED)
    parser.add_argument('--output', type=Path, default=DEFAULT_OUTPUT)
    parser.add_argument('--check', action='store_true', help='Verify generated output; do not write')
    parser.add_argument('--allow-estimated-ipa', action='store_true', help='Allow explicitly estimated, unreviewed fallback IPA when source evidence is absent')
    args = parser.parse_args()
    curated, output = args.curated.resolve(), args.output.resolve()
    if not curated.is_relative_to(ROOT / 'scripts' / 'vocab'):
        parser.error('Curated input must be inside scripts/vocab')
    if not output.is_relative_to(VOCAB / 'words'):
        parser.error('Output must be inside content/vocab/words')
    payload, report = compile_batch(curated, output, allow_estimated_ipa=args.allow_estimated_ipa)
    if args.check:
        if not output.exists() or output.read_bytes() != payload:
            raise SystemExit('Compiled word batch differs from curated input or IPA evidence')
    elif not output.exists() or output.read_bytes() != payload:
        output.parent.mkdir(parents=True, exist_ok=True)
        with tempfile.NamedTemporaryFile(dir=output.parent, delete=False) as stream:
            temporary = Path(stream.name)
            stream.write(payload)
        try:
            os.replace(temporary, output)
        finally:
            temporary.unlink(missing_ok=True)
    compiled = json.loads(payload)
    print(json.dumps({
        'authored_words_with_dual_ipa': len(compiled),
        'words_with_two_bilingual_examples': sum(len(row['examples']) == 2 for row in compiled),
        'human_reviewed_words': sum(row['reviewed'] for row in compiled),
        'words_with_audio_us': sum(bool(row.get('audio_us_url')) for row in compiled),
        'words_with_audio_uk': sum(bool(row.get('audio_uk_url')) for row in compiled),
        'headwords_missing_ipa_us': len(report['missing']['us']),
        'headwords_missing_ipa_uk': len(report['missing']['uk']),
        'output': str(output),
    }, ensure_ascii=False))


if __name__ == '__main__':
    main()
