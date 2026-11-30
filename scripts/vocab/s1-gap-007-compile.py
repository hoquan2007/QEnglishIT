"""Compile Gap007 only, with pinned CEFR-J and explicit dialect receipts."""
import argparse
import hashlib
import importlib.util
import json
from pathlib import Path
import re
from collections import defaultdict

BASE = Path(__file__).resolve().parent
ROOT = BASE.parent.parent
CURATED = BASE / 'curated/s1-gap-007.json'
SELECTION = BASE / 's1-gap-007-sense-selection.json'
OUTPUT = ROOT / 'content/vocab/words/words-s1-gap-007.json'
EVIDENCE = BASE / 's1-gap-007-evidence.json'
ARCHIVES = {
    's1-gap-007-wiktionary-revisions.json': 'a538f0fda1807daf5cd0eb310a5b3051013e6be5e55f6deb05c2a4044c7057ab',
    's1-gap-007-wiktionary-revisions-02.json': '9ddf7745487341831db41818c8095bf3f9479268c82dfd62d75ded5152882964',
    's1-gap-007-wiktionary-revisions-03.json': 'bc4eb21b50821d92a30a675df9e09c0a188016781f802f8c3fafff6897edc343',
}
CEFR_SHA = 'c837d2c00ab8954ed8db48e79afd8ef37099570295fec36950dbf9322303a37a'
# Exact factual IPA observed in search-index excerpts on 2026-11-26.
# Cambridge direct page requests for the first eight terms returned HTTP 403.
# These are local observation receipts, not upstream page archives or licensed dumps.
CAMBRIDGE = {
    'preposition': {'us': ('/ˌprep.əˈzɪʃ.ə n/', 'vi'), 'uk': ('/ˌprep.əˈzɪʃ.ə n/', 'vi')},
    'prefix': {'uk': ('/ˈpriː.fɪks/', 'vi')},
    'confine': {'uk': ('/kənˈfaɪn/', 'vi')},
    'instinct': {'uk': ('/ˈɪn.stɪŋkt/', 'uk')},
    'multiply': {'uk': ('/ˈmʌl.tɪ.plaɪ/', 'vi')},
    'pedal': {'uk': ('/ˈped.ə l/', '')},
    'impact': {'uk': ('/ˈɪm.pækt/', '')},
    'windy': {'us': ('/ˈwɪn.di/', ''), 'uk': ('/ˈwɪn.di/', '')},
    'toothache': {'us': ('/ˈtuːθ.eɪk/', ''), 'uk': ('/ˈtuːθ.eɪk/', '')},
    'stomachache': {'us': ('/ˈstʌm.ək.eɪk/', ''), 'uk': ('/ˈstʌm.ək.eɪk/', '')},
    'ache': {'uk': ('/eɪk/', 'vi')},
    'antonym': {'us': ('/ˈæn.t̬ə n.ɪm/', 'vi'), 'uk': ('/ˈæn.tə.nɪm/', 'vi')},
    'uplifted': {'us': ('/ʌpˈlɪf.tɪd/', ''), 'uk': ('/ʌpˈlɪf.tɪd/', '')},
    'addict': {'uk': ('/ˈæd.ɪkt/', 'vi')},
    'dehumanize': {'us': ('/ˌdiːˈhjuː.mə.naɪz/', '')},
}
# Exact IPA on dialect-labelled lines in the pinned revision archives.
WIKI = {
    'drawer': {'us': ('/dɹɔɹ/', 'a=US'), 'uk': ('/dɹɔː(ɹ)/', 'a=UK')},
    'cave': {'us': ('/keɪv/', 'a=RP,GA'), 'uk': ('/keɪv/', 'a=RP,GA')},
    'compress': {'us': ('/ˈkɑmpɹɛs/', 'a=US'), 'uk': ('/ˈkɒmpɹɛs/', 'a=RP')},
    'dehumanize': {'uk': ('/diːˈhjuːmənaɪz/', 'a=UK')},
    'furor': {'us': ('/ˈfjʊɹˌoɹ/', 'a=GA'), 'uk': ('/ˈfjʊəɹɔː/', 'a=RP')},
    'glacis': {'us': ('/ˈɡleɪsɪs/', 'a=RP,GA'), 'uk': ('/ˈɡleɪsɪs/', 'a=RP,GA')},
}

def sha(data):
    return hashlib.sha256(data).hexdigest()

def require(condition, message):
    if not condition:
        raise ValueError(message)

def load(name):
    spec = importlib.util.spec_from_file_location(name, BASE / (name + '.py'))
    module = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(module)
    return module

def encode(data):
    return (json.dumps(data, ensure_ascii=False, indent=2) + '\n').encode('utf-8')

def compile_gap():
    c = load('compile-curated')
    b = load('build-wordlist')
    p, manifest = c.sourced_pronunciations()
    archive = b.verified_file('cefrj-1.6.zip', 'cefrj-1.6')
    require(sha(archive.read_bytes()) == CEFR_SHA, 'CEFR-J archive mismatch')
    raw = defaultdict(list)
    for w, pos, level in b.cefr_rows(archive):
        raw[w].append({'word': w, 'raw_pos': pos, 'level': level})
    heads = {r['lemma']: r for r in c.read_json(c.VOCAB / 'headwords.json')}
    pages = {}
    for file, digest in ARCHIVES.items():
        data = (BASE / file).read_bytes()
        require(sha(data) == digest, f'Archive mismatch: {file}')
        for page in json.loads(data)['query']['pages']:
            if 'revisions' in page:
                pages[page['title']] = (page['revisions'][0], file, digest)
    selections = {r['lemma']: r for r in c.read_json(SELECTION)}
    curated = c.read_json(CURATED)
    require(set(selections) == {r['lemma'] for r in curated}, 'Selection coverage mismatch')
    entries = []
    for item in curated:
        w, pos = item['lemma'], item['pos']
        sel = selections[w]
        level = sel['cefr']
        exact = [r for r in raw[w] if b.POS.get(r['raw_pos']) == pos and r['level'] == level]
        require(exact and sel['pos'] == pos and heads[w]['cefr'] == level and
                'cefrj-1.6' in heads[w]['lists'] and level in ('A2','B1','B2'), f'CEFR/POS: {w}')
        rev, file, digest = pages[w]
        raw_text = rev['slots']['main']['content']
        english = re.split(r'^==[^=\n]+==\s*$', raw_text.split('==English==', 1)[1],
                           maxsplit=1, flags=re.M)[0]
        heading = ''
        matches = []
        desired = {'n': 'Noun', 'v': 'Verb', 'adj': 'Adjective'}[pos]
        for line in english.splitlines():
            if re.fullmatch(r'={3,}[^=]+={3,}', line):
                heading = line
            if line.startswith('#') and not line.startswith(('#:', '#*')) and sel['sense_selector'] in line and heading.strip('=') == desired:
                matches.append((heading, line))
        require(matches, f'Sense/POS evidence absent: {w}')
        entry = {'lemma': w, 'pos': pos, 'cefr': level, 'cefrj_exact_pos_level': exact,
                 'wiktionary_revision': rev['revid'], 'revision_content_sha256': sha(raw_text.encode()),
                 'source_archive': 'scripts/vocab/' + file, 'source_archive_sha256': digest,
                 'sense_heading': matches[0][0], 'sense_line': matches[0][1], 'ipa': {}}
        for d in ('us','uk'):
            old = p[d].get(w)
            if d in WIKI.get(w, {}):
                transcription, label = WIKI[w][d]
                lines = [line for line in english.splitlines() if '{{IPA' in line and transcription in line and label in line]
                require(len(lines) == 1, f'Dialect line absent or ambiguous: {w}/{d}')
                value = transcription.replace('(ɹ)', '')
                receipt = {'source': 'wiktionary-en', 'license': 'CC BY-SA 4.0',
                           'source_url': f'https://en.wiktionary.org/w/index.php?title={w}&oldid={rev["revid"]}',
                           'revision_id': rev['revid'], 'source_archive_sha256': digest,
                           'source_line': lines[0], 'dialect_scope': d, 'source_transcription': transcription,
                           'normalization': 'omit optional linking r' if value != transcription else 'none'}
            elif d in CAMBRIDGE.get(w, {}):
                transcription, locale = CAMBRIDGE[w][d]
                value = transcription.replace(' ', '')
                receipt = {'source': 'editorial-corroboration',
                           'license': 'Factual IPA notation; third-party source cited for corroboration',
                           'source_url': 'https://dictionary.cambridge.org/' + (locale + '/' if locale else '') + 'pronunciation/english/' + w,
                           'capture_type': 'indexed_page_factual_ipa_observation',
                           'observed_on': '2026-11-26', 'dialect_scope': d,
                           'source_transcription': transcription,
                           'normalization': 'remove display spaces' if value != transcription else 'none'}
            elif w == 'ravage' and d == 'uk':
                value = '/ˈræv.ɪdʒ/'
                receipt = {'source': 'editorial-corroboration',
                           'license': 'Factual IPA notation; third-party source cited for corroboration',
                           'source_url': 'https://dictionary.cambridge.org/pronunciation/english/ravage',
                           'corroboration_url': 'https://lightdictionary.com/w/ravage',
                           'capture_type': 'indexed_page_factual_ipa_observation',
                           'observed_on': '2026-11-26', 'dialect_scope': d,
                           'source_transcription': value, 'normalization': 'none',
                           'sense_note': 'Wiktionary shared pronunciation and noun definition; normally plural in modern usage.'}
            else:
                require(old is not None, f'Missing source: {w}/{d}')
                value, prov, _ = old
                receipt = {'source': 'existing-verified-manifest', 'provenance': prov}
            if old and receipt['source'] != 'existing-verified-manifest':
                receipt['original_transcription'], receipt['original_provenance'] = old[:2]
            entry['ipa'][d] = {'ipa': value, **receipt}
        entries.append(entry)
    evidence = {'cefrj_archive_sha256': CEFR_SHA, 'archives': ARCHIVES,
                'source_limitations': 'Cambridge search-index factual IPA observations, not raw Cambridge pages; direct page fetch blocked HTTP 403 for initial eight. Existing manifest entries are checksum verified, not human reviewed.',
                'entries': entries}
    evidence_bytes = encode(evidence)
    evidence_sha = sha(evidence_bytes)
    for e in entries:
        for d, receipt in e['ipa'].items():
            if receipt['source'] == 'existing-verified-manifest':
                continue
            prov = {k: v for k, v in receipt.items() if k != 'ipa'}
            prov.update(batch_file=EVIDENCE.relative_to(ROOT).as_posix(), batch_sha256=evidence_sha)
            p[d][e['lemma']] = (receipt['ipa'], prov, [])
    c.sourced_pronunciations = lambda: (p, manifest)
    payload, _ = c.compile_batch(CURATED.resolve(), OUTPUT.resolve())
    compiled = json.loads(payload)
    require(len(compiled) == len(entries) and all(r['reviewed'] is False and r['cefr_basis'] == 'cefrj-1.6' for r in compiled), 'Compiled coverage mismatch')
    return payload, evidence_bytes

if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--check', action='store_true')
    args = parser.parse_args()
    payload, evidence = compile_gap()
    for path, data in ((EVIDENCE, evidence), (OUTPUT, payload)):
        if args.check:
            require(path.read_bytes() == data, f'Artifact differs: {path}')
        else:
            path.write_bytes(data)
    print(json.dumps({'words': len(json.loads(payload)), 'compiled_sha256': sha(payload),
                      'evidence_sha256': sha(evidence), 'check': args.check}))

