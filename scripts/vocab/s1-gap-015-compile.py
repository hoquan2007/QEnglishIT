"""Compile Gap015 using exact CEFR-J rows and independently corroborated IPA."""
import argparse
import hashlib
import importlib.util
import json
import unicodedata
from pathlib import Path

BASE = Path(__file__).resolve().parent
ROOT = BASE.parent.parent
CURATED = BASE / 'curated/s1-gap-015.json'
OUTPUT = ROOT / 'content/vocab/words/words-s1-gap-015.json'
EVIDENCE = BASE / 's1-gap-015-evidence.json'
CEFR_SHA = 'c837d2c00ab8954ed8db48e79afd8ef37099570295fec36950dbf9322303a37a'
ARCHIVES = {
    's1-gap-007-wiktionary-revisions-02.json':'9ddf7745487341831db41818c8095bf3f9479268c82dfd62d75ded5152882964',
    's1-gap-007-wiktionary-revisions-03.json':'bc4eb21b50821d92a30a675df9e09c0a188016781f802f8c3fafff6897edc343',
}
RECEIPTS = {
    'ness': {'level':'B1','pos':'n','rev':95837558,'selector':'A [[promontory]]',
             'us':'/nɛs/','uk':'/nɛs/','note':'Archaic geographical noun, now chiefly in place names; both dialects explicitly labeled by Collins.'},
    'habitant': {'level':'B2','pos':'n','rev':93698551,'selector':'{{synonym of|en|inhabitant//dweller}}',
                 'us':'/ˈhæbɪtənt/','uk':'/ˈhæbɪtənt/','note':'Rare/archaic resident sense; US general-resident entry and UK less-common entry, not the distinct French Canadian pronunciation. UK display spaces removed.'},
    'tropic': {'level':'B2','pos':'adj','rev':93113397,'selector':'relating to the tropics',
               'us':'/ˈtrɑpɪk/','uk':'/ˈtrɒpɪk/','note':'Less common adjective meaning tropical; Collins gives shared headword IPA and lists adjective in both dialect sections.'},
}

def sha(data):
    return hashlib.sha256(data).hexdigest()

def encode(data):
    return (json.dumps(data, ensure_ascii=False, indent=2) + '\n').encode('utf8')

def load(name):
    spec = importlib.util.spec_from_file_location(name, BASE / (name + '.py'))
    mod = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(mod)
    return mod

def norm(word):
    return ''.join(ch for ch in unicodedata.normalize('NFKD',word.lower()) if ch.isalnum())

def compile_gap():
    c, b = load('compile-curated'), load('build-wordlist')
    cefr = b.verified_file('cefrj-1.6.zip','cefrj-1.6')
    assert sha(cefr.read_bytes()) == CEFR_SHA
    raw = list(b.cefr_rows(cefr))
    heads = {r['lemma']:r for r in c.read_json(c.VOCAB / 'headwords.json')}
    used = c.existing_legacy_lemmas()
    for file in (c.VOCAB / 'words').glob('*.json'):
        if file.resolve() != OUTPUT.resolve():
            used.update((r.get('lemma') or r['word']).lower() for r in c.read_json(file))
    db_snapshot = BASE / '.cache/s1-db-headwords-20261126.json'
    used.update((r.get('lemma') or r['word']).strip().lower() for r in c.read_json(db_snapshot))
    normalized = {norm(w) for w in used}
    pages = {}
    for filename,digest in ARCHIVES.items():
        data = (BASE / filename).read_bytes()
        assert sha(data)==digest
        for page in json.loads(data)['query']['pages']:
            if 'revisions' in page:
                pages[page['title']] = (page['revisions'][0], filename, digest)
    ipa, manifest = c.sourced_pronunciations()
    entries = []
    items = c.read_json(CURATED)
    assert {r['lemma'] for r in items} == set(RECEIPTS)
    for item in items:
        w, pos = item['lemma'], item['pos']
        r = RECEIPTS[w]
        assert norm(w) not in normalized, f'Collision: {w}'
        normalized.add(norm(w))
        assert pos == r['pos'] and pos in heads[w]['pos_candidates']
        assert heads[w]['cefr']==r['level'] and 'cefrj-1.6' in heads[w]['lists']
        exact = [{'word':word,'raw_pos':p,'level':l} for word,p,l in raw
                 if word==w and b.POS.get(p)==pos and l==r['level']]
        assert exact, w
        rev,filename,digest = pages[w]
        assert rev['revid']==r['rev']
        content=rev['slots']['main']['content']
        english=content.split('==English==',1)[1]
        sense=[line for line in english.splitlines() if line.startswith('# ') and r['selector'] in line]
        assert sense, w
        entry={'lemma':w,'pos':pos,'cefr':r['level'],'cefrj_exact_pos_level':exact,
               'source_archive':'scripts/vocab/'+filename,'source_archive_sha256':digest,
               'wiktionary_revision':rev['revid'],'revision_content_sha256':sha(content.encode()),
               'sense_line':sense[0],'usage_note':r['note'],'ipa':{}}
        for d in ('us','uk'):
            old=ipa[d].get(w)
            receipt={'ipa':r[d],'source':'editorial-corroboration','dialect_scope':d,
                     'license':'Factual IPA notation; third-party source cited for corroboration',
                     'source_url':'https://www.collinsdictionary.com/dictionary/english/'+w,
                     'capture_type':'opened Collins entry with British and American sections',
                     'observed_on':'2026-11-26','source_transcription':r[d],
                     'normalization':'IPA delimiters added; habitant UK display spaces removed'}
            if old:
                receipt.update(original_transcription=old[0],original_provenance=old[1])
            entry['ipa'][d]=receipt
        entries.append(entry)
    evidence=encode({'cefrj_archive_sha256':CEFR_SHA,'archives':ARCHIVES,
                     'scope':'Exact CEFR-J headword/POS/level, not individual sense level. Pinned Wiktionary lexical evidence (CC BY-SA); opened Collins dialect transcriptions as factual IPA corroboration. Rare usage explicitly marked. Original definitions/examples; human review pending.',
                     'entries':entries})
    for entry in entries:
        for d,r in entry['ipa'].items():
            prov={k:v for k,v in r.items() if k!='ipa'}
            prov.update(batch_file=EVIDENCE.relative_to(ROOT).as_posix(),batch_sha256=sha(evidence))
            ipa[d][entry['lemma']]=(r['ipa'],prov,[])
    c.sourced_pronunciations=lambda:(ipa,manifest)
    payload,_=c.compile_batch(CURATED.resolve(),OUTPUT.resolve())
    assert all(r['cefr_basis']=='cefrj-1.6' and r['reviewed'] is False for r in json.loads(payload))
    return payload,evidence

if __name__=='__main__':
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--check',action='store_true')
    args=parser.parse_args()
    payload,evidence=compile_gap()
    for path,data in [(OUTPUT,payload),(EVIDENCE,evidence)]:
        if args.check:
            assert path.read_bytes()==data,str(path)
        else:
            path.write_bytes(data)
    print(json.dumps({'words':len(json.loads(payload)),'compiled_sha256':sha(payload),'evidence_sha256':sha(evidence),'check':args.check}))
