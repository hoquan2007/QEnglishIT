"""Compile Gap014 with pinned Octanove supplemental evidence and dialect receipts."""
import argparse
import csv
import hashlib
import importlib.util
import json
import unicodedata
from pathlib import Path

BASE = Path(__file__).resolve().parent
ROOT = BASE.parent.parent
CURATED = BASE / 'curated/s1-gap-014.json'
OUTPUT = ROOT / 'content/vocab/words/words-s1-gap-014.json'
EVIDENCE = BASE / 's1-gap-014-evidence.json'
SOURCE = BASE / 'sources/s1-gap-014-octanove-c1c2-1.0.csv'
SOURCE_SHA = '18c33a407f2f89f7b8de9671c6d45fe3ea0bce45e7d2d7dcaab48d73e0f7b380'
BLOB = '3a0505e98c9a6ef92be32466e43de4b7f14683d0'
POS = {'n':'noun', 'adj':'adjective', 'adv':'adverb'}
# Explicit dialect-labeled Cambridge search-index observations, 2026-11-26.
UK = {'explanatory':'/ɪkˈsplæn.ə.t ə r.i/', 'speculative':'/ˈspek.jə.lə.tɪv/',
      'substantially':'/səbˈstæn.ʃ ə l.i/', 'dismal':'/ˈdɪz.məl/',
      'sauna':'/ˈsɔː.nə/', 'renown':'/rɪˈnaʊn/'}
US = {'explanatory':'/ɪkˈsplæn.ə.tɔːr.i/', 'speculative':'/ˈspek.jə.lə.t̬ɪv/',
      'dismal':'/ˈdɪz.məl/', 'sauna':'/ˈsɑː.nə/', 'renown':'/rɪˈnaʊn/'}

def sha(data):
    return hashlib.sha256(data).hexdigest()

def encode(obj):
    return (json.dumps(obj, ensure_ascii=False, indent=2) + '\n').encode('utf-8')

def load(name):
    spec = importlib.util.spec_from_file_location(name, BASE / (name + '.py'))
    mod = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(mod)
    return mod

def norm(word):
    return ''.join(ch for ch in unicodedata.normalize('NFKD', word.lower()) if ch.isalnum())

def compile_gap():
    c = load('compile-curated')
    raw = SOURCE.read_bytes()
    assert sha(raw) == SOURCE_SHA
    assert hashlib.sha1(b'blob ' + str(len(raw)).encode() + b'\0' + raw).hexdigest() == BLOB
    source_rows = list(csv.DictReader(raw.decode('utf8').splitlines()))
    items = c.read_json(CURATED)
    heads = {r['lemma']:r for r in c.read_json(c.VOCAB / 'headwords.json')}
    used = c.existing_legacy_lemmas()
    for file in (c.VOCAB / 'words').glob('*.json'):
        if file.resolve() != OUTPUT.resolve():
            used.update((r.get('lemma') or r['word']).lower() for r in c.read_json(file))
    db_snapshot = BASE / '.cache/s1-db-headwords-20261126.json'
    used.update((r.get('lemma') or r['word']).strip().lower() for r in c.read_json(db_snapshot))
    normalized = {norm(w) for w in used}
    ipa, manifest = c.sourced_pronunciations()
    entries = []
    for item in items:
        w, pos = item['lemma'], item['pos']
        assert norm(w) not in normalized, f'Collision: {w}'
        normalized.add(norm(w))
        matches = [r for r in source_rows if r['headword']==w and r['pos']==POS[pos] and r['CEFR']=='C1']
        assert matches and pos in heads[w]['pos_candidates'] and heads[w]['cefr']=='C1', w
        assert 'cefrj-1.6' not in heads[w]['lists'], w
        entry = {'lemma':w, 'pos':pos, 'supplemental_cefr_rows':matches,
                 'compiled_cefr_basis':'rank-estimate', 'ipa':{}}
        for dialect, table in [('us', US), ('uk', UK)]:
            old = ipa[dialect][w]
            if w in table:
                receipt = {'ipa':table[w].replace(' ', ''), 'source_transcription':table[w],
                           'source':'editorial-corroboration', 'dialect_scope':dialect,
                           'license':'Factual IPA notation; third-party source cited for corroboration',
                           'source_url':f'https://dictionary.cambridge.org/{ "us/dictionary" if dialect=="us" else "pronunciation"}/english/{w}',
                           'capture_type':'indexed Cambridge dictionary text', 'observed_on':'2026-11-26',
                           'original_transcription':old[0], 'original_provenance':old[1]}
            else:
                receipt = {'ipa':old[0], 'source':'existing-verified-manifest', 'provenance':old[1]}
            entry['ipa'][dialect] = receipt
        entries.append(entry)
    evidence = encode({'source_file':SOURCE.relative_to(ROOT).as_posix(), 'sha256':SOURCE_SHA,
                       'git_blob':BLOB, 'source_url':'https://github.com/openlanguageprofiles/olp-en-cefrj/blob/master/octanove-vocabulary-profile-c1c2-1.0.csv',
                       'attribution':'Octanove English Vocabulary Profile C1/C2 v1.0, Octanove Labs',
                       'license':'CC BY-SA 4.0', 'source_rows':len(source_rows),
                       'scope':'Supplemental C1 exact headword/POS, not CEFR-J 1.6 or sense-level attestation. Cambridge IPA facts corroborate 11 dialect fields; substantially US retains existing manifest evidence. Human review pending.',
                       'entries':entries})
    for entry in entries:
        for dialect, receipt in entry['ipa'].items():
            if receipt['source'] == 'editorial-corroboration':
                provenance = {k:v for k,v in receipt.items() if k!='ipa'}
                provenance.update(batch_file=EVIDENCE.relative_to(ROOT).as_posix(), batch_sha256=sha(evidence))
                ipa[dialect][entry['lemma']] = (receipt['ipa'], provenance, [])
    c.sourced_pronunciations = lambda: (ipa, manifest)
    payload, _ = c.compile_batch(CURATED.resolve(), OUTPUT.resolve())
    assert all(r['cefr']=='C1' and r['cefr_basis']=='rank-estimate' and r['reviewed'] is False for r in json.loads(payload))
    return payload, evidence

if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--check', action='store_true')
    args = parser.parse_args()
    payload, evidence = compile_gap()
    for path, data in [(OUTPUT, payload), (EVIDENCE, evidence)]:
        if args.check:
            assert path.read_bytes() == data, str(path)
        else:
            path.write_bytes(data)
    print(json.dumps({'words':len(json.loads(payload)), 'compiled_sha256':sha(payload), 'evidence_sha256':sha(evidence), 'check':args.check}))
