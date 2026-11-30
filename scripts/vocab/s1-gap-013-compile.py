"""Gap013 deterministic compiler, local-only. Uses actual dialect search receipts."""
import argparse
import hashlib
import importlib.util
import json
from collections import defaultdict
from pathlib import Path
import re

BASE = Path(__file__).resolve().parent
ROOT = BASE.parent.parent
CURATED = BASE / 'curated/s1-gap-013.json'
RECEIPTS = BASE / 's1-gap-013-ipa-receipts.json'
OUTPUT = ROOT / 'content/vocab/words/words-s1-gap-013.json'
EVIDENCE = BASE / 's1-gap-013-evidence.json'
ARCHIVES = {
    's1-gap-007-wiktionary-revisions.json': 'a538f0fda1807daf5cd0eb310a5b3051013e6be5e55f6deb05c2a4044c7057ab',
    's1-gap-007-wiktionary-revisions-02.json': '9ddf7745487341831db41818c8095bf3f9479268c82dfd62d75ded5152882964',
    's1-gap-007-wiktionary-revisions-03.json': 'bc4eb21b50821d92a30a675df9e09c0a188016781f802f8c3fafff6897edc343',
}
CEFR_SHA = 'c837d2c00ab8954ed8db48e79afd8ef37099570295fec36950dbf9322303a37a'

def sha(data):
    return hashlib.sha256(data).hexdigest()

def require(condition, message):
    if not condition:
        raise ValueError(message)

def load(name):
    spec = importlib.util.spec_from_file_location(name, BASE / (name + '.py'))
    mod = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(mod)
    return mod

def encode(data):
    return (json.dumps(data, ensure_ascii=False, indent=2) + '\n').encode('utf8')

def compile_gap():
    c = load('compile-curated')
    b = load('build-wordlist')
    ipa, manifest = c.sourced_pronunciations()
    cefr = b.verified_file('cefrj-1.6.zip', 'cefrj-1.6')
    require(sha(cefr.read_bytes()) == CEFR_SHA, 'CEFR-J archive checksum')
    raw = defaultdict(list)
    for word, pos, level in b.cefr_rows(cefr):
        raw[word].append({'word': word, 'raw_pos': pos, 'level': level})
    heads = {r['lemma']: r for r in c.read_json(c.VOCAB / 'headwords.json')}
    pages = {}
    for filename, digest in ARCHIVES.items():
        data = (BASE / filename).read_bytes()
        require(sha(data) == digest, f'Archive checksum: {filename}')
        for page in json.loads(data)['query']['pages']:
            if 'revisions' in page:
                pages[page['title']] = (page['revisions'][0], filename, digest)
    items = c.read_json(CURATED)
    receipts = {r['lemma']: r for r in c.read_json(RECEIPTS)}
    require(len(items) == len(receipts) and {r['lemma'] for r in items} == set(receipts), 'Receipt coverage')
    evidence = []
    for item in items:
        w, pos = item['lemma'], item['pos']
        r = receipts[w]
        level = r['cefr']
        exact = [x for x in raw[w] if b.POS.get(x['raw_pos']) == pos and x['level'] == level]
        require(exact and r['pos'] == pos and heads[w]['cefr'] == level and 'cefrj-1.6' in heads[w]['lists'], f'CEFR/POS: {w}')
        if w == 'cybercafe':
            require(r['external_sense']['pos'] == 'noun' and r['external_sense']['alternative_spelling'] == w, 'Cybercafe spelling/POS receipt')
            entry = {'lemma':w, 'pos':pos, 'cefr':level, 'cefrj_exact_pos_level':exact,
                     'external_sense':r['external_sense'], 'ipa':{}}
        else:
            rev, filename, digest = pages[w]
            content = rev['slots']['main']['content']
            english = re.split(r'^==[^=\n]+==\s*$', content.split('==English==',1)[1], maxsplit=1, flags=re.M)[0]
            heading = ''
            senses = []
            for line in english.splitlines():
                if re.fullmatch(r'={3,}[^=]+={3,}', line):
                    heading = line
                if line.startswith('# ') and r['sense_selector'].casefold() in line.casefold() and heading.strip('=') == {'n':'Noun','v':'Verb','adj':'Adjective','adv':'Adverb','num':'Numeral'}[pos]:
                    senses.append((heading, line))
            require(senses, f'Sense evidence: {w}')
            entry = {'lemma':w, 'pos':pos, 'cefr':level, 'cefrj_exact_pos_level':exact,
                     'source_archive':'scripts/vocab/'+filename, 'source_archive_sha256':digest,
                     'wiktionary_revision':rev['revid'], 'revision_content_sha256':sha(content.encode()),
                     'sense_heading':senses[0][0], 'sense_line':senses[0][1], 'ipa':{}}
        for field in ('usage_note','spelling_note'):
            if field in r:
                entry[field] = r[field]
        for d in ('us','uk'):
            transcription = r[d]
            old = ipa[d].get(w)
            if transcription is None:
                require(old is not None, f'Missing manifest IPA: {w}/{d}')
                entry['ipa'][d] = {'ipa':old[0], 'source':'existing-verified-manifest', 'provenance':old[1]}
                continue
            require(re.fullmatch(r'/[^/\n]+/', transcription), f'IPA receipt: {w}/{d}')
            # Cambridge uses a display space before optional linking r; omit it for nonrhotic UK.
            value = transcription.replace(' r/', '/') if d == 'uk' else transcription
            value = value.replace(' ə ', 'ə').replace('ə ', 'ə')
            receipt = {'ipa':value, 'source':'editorial-corroboration',
                       'license':'Factual IPA notation; third-party source cited for corroboration',
                       'source_url':r.get(d+'_url', r['url']), 'capture_type':r['capture_type'],
                       'source_result':r['source_result'], 'observed_on':'2026-11-26', 'dialect_scope':d, 'source_transcription':transcription,
                       'normalization':'remove display spaces or optional final linking r' if value != transcription else 'none'}
            if old:
                receipt.update(original_transcription=old[0], original_provenance=old[1])
            entry['ipa'][d] = receipt
        evidence.append(entry)
    data = encode({'cefrj_archive_sha256':CEFR_SHA, 'archives':ARCHIVES,
                   'ipa_receipts_sha256':sha(RECEIPTS.read_bytes()),
                   'source_limitations':'All 22 dialect transcriptions independently reconfirmed on 2026-11-26: 20 from indexed Cambridge text with explicit UK/US labels, two from opened Collins page. Six direct Cambridge openings returned HTTP 403 during reconfirmation (anchorperson, gracefulness, unthinkably, pre-industrial, handicapped, scholasticism); indexed text explicitly supplies both dialects for each. Ten lexical senses backed by pinned local Wiktionary archives; cybercafe alternative spelling and dated noun sense confirmed in opened Wiktionary page identifying revision 90676948, without a local raw revision capture. CEFR-J attests exact word/POS level, not individual sense. No third-party dictionary-content license claimed for IPA corroboration. Original definitions and examples.',
                   'entries':evidence})
    for e in evidence:
        for d, receipt in e['ipa'].items():
            if receipt['source'] == 'existing-verified-manifest':
                continue
            prov = {k:v for k,v in receipt.items() if k!='ipa'}
            prov.update(batch_file=EVIDENCE.relative_to(ROOT).as_posix(), batch_sha256=sha(data))
            ipa[d][e['lemma']] = (receipt['ipa'], prov, [])
    c.sourced_pronunciations = lambda: (ipa, manifest)
    payload, _ = c.compile_batch(CURATED.resolve(), OUTPUT.resolve())
    require(all(r['reviewed'] is False and r['cefr_basis']=='cefrj-1.6' for r in json.loads(payload)), 'Compiled CEFR/review status')
    return payload, data

if __name__ == '__main__':
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--check', action='store_true')
    args=parser.parse_args()
    payload, evidence=compile_gap()
    for path,data in ((EVIDENCE,evidence),(OUTPUT,payload)):
        if args.check:
            require(path.read_bytes()==data,f'Artifact mismatch: {path}')
        else:
            path.write_bytes(data)
    print(json.dumps({'words':len(json.loads(payload)), 'compiled_sha256':sha(payload), 'evidence_sha256':sha(evidence),'check':args.check}))

