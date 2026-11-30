import csv
import hashlib
import io
import json
import tarfile
from collections import Counter, defaultdict
from pathlib import Path
import argparse

BASE = Path(__file__).resolve().parent
ROOT = BASE.parent.parent
SOURCE = BASE / 'sources/s1-cefr-survey-12501'
OUTPUT = BASE / 's1-gap-010-cefr-survey-overlay.json'
ARCHIVE = BASE / '.cache/s1-cefr-expert-survey-12501.tar.gz'
METADATA = BASE / '.cache/s1-cefr-expert-survey-12501-metadata.json'
POS = dict(NOUN='n', VERB='v', ADJ='adj', ADV='adv', ADP='prep', DET='det', PRON='pron', CONJ='conj')
LEVELS = {'A1','A2','B1','B2','C1','C2'}
TARGETS = {'A2':1300,'B1':2300,'B2':3000}

def sha(data): return hashlib.sha256(data).hexdigest()
def read(path): return json.loads(path.read_bytes())
def encode(data): return (json.dumps(data,ensure_ascii=False,indent=2)+'\n').encode('utf-8')
def write(path,data,check):
    if check:
        assert path.read_bytes()==data, f'artifact mismatch: {path}'
    else:
        path.parent.mkdir(parents=True,exist_ok=True)
        path.write_bytes(data)

def build(check):
    meta = (SOURCE/'metadata.json').read_bytes() if check else METADATA.read_bytes()
    assert sha(meta)=='7d23fdb31a5f65e696ebf4a61860bc9bd40c3c63fbb52651deb46f45ba36c146'
    metadata=json.loads(meta)
    assert metadata['metadata']['license']['id']=='cc-by-4.0'
    if check:
        raw=(SOURCE/'SurveyResults.csv').read_bytes()
    else:
        archive=ARCHIVE.read_bytes()
        assert sha(archive)=='95eccf38b5bb11d54d23960ce8e45055cc03c88edf8361d5c096e3182182c90c'
        assert 'md5:'+hashlib.md5(archive).hexdigest()==metadata['files'][0]['checksum']
        with tarfile.open(fileobj=io.BytesIO(archive)) as tf:
            raw=tf.extractfile('SurveyResults.csv').read()
    assert len(raw)==416854
    write(SOURCE/'metadata.json',meta,check)
    write(SOURCE/'SurveyResults.csv',raw,check)
    source_receipt={'doi':metadata['doi'],'title':metadata['title'],'creators':metadata['metadata']['creators'],'publication_date':metadata['metadata']['publication_date'],'license':'CC BY 4.0','license_url':'https://creativecommons.org/licenses/by/4.0/','archive_url':metadata['files'][0]['links']['self'],'archive_sha256':'95eccf38b5bb11d54d23960ce8e45055cc03c88edf8361d5c096e3182182c90c','archive_published_md5':metadata['files'][0]['checksum'],'raw_csv_sha256':sha(raw),'metadata_sha256':sha(meta),'modifications':'SurveyResults.csv and metadata copied verbatim. Overlay filters raw teacher votes, maps POS and joins existing records.'}
    write(SOURCE/'attribution.json',encode(source_receipt),check)
    rows=list(csv.DictReader(io.StringIO(raw.decode('utf-8-sig'))))
    groups=defaultdict(list)
    for n,r in enumerate(rows,2): groups[(r['Word'],r['PoS'])].append({'csv_line':n,**r})
    hp=ROOT/'content/vocab/headwords.json'; heads={r['lemma']:r for r in read(hp)}
    compiled={}
    for f in sorted((ROOT/'content/vocab/words').glob('*.json')):
        for r in read(f):
            assert r['lemma'] not in compiled,r['lemma']
            compiled[r['lemma']]=(r,f)
    allocation=read(BASE/'s1-allocation-evidence-20261126-v3.json')
    specialty={r['lemma'] for r in allocation['allocation']['selected']}
    curriculum=read(BASE/'s1-curriculum-allocation-20261126-v2.json')
    moves={r['lemma']:r for r in curriculum['moves']}
    evidence=[]; deferred=[]; effective=Counter(r['cefr'] or 'null' for r in heads.values())
    for (word,tag),votes in sorted(groups.items()):
        h=heads.get(word); pos=POS.get(tag); levels={r['Level'] for r in votes}
        if not h or 'cefrj-1.6' in h['lists'] or not pos or len({r['Teacher.ID'] for r in votes})<3 or len(levels)!=1 or not levels<=LEVELS: continue
        level=next(iter(levels)); record=compiled.get(word)
        if not record:
            if pos in h['pos_candidates']: deferred.append({'lemma':word,'pos':pos,'stored_level':h['cefr'],'survey_level':level,'votes':votes,'reason':'No compiled sense to match; authoring and IPA evidence required.'})
            continue
        row,file=record
        if row['pos']!=pos or row.get('cefr_basis')!='rank-estimate': continue
        entry={'lemma':word,'pos':pos,'stored_level':h['cefr'],'survey_level':level,'level_basis':'unanimous-expert-survey-word-pos','sense_attestation':False,'human_reviewed':False,'votes':votes,'compiled_file':file.relative_to(ROOT).as_posix(),'compiled_sha256':sha(file.read_bytes()),'compiled_definition_en':row.get('definition_en'),'compiled_meaning_vi':row.get('meaning_vi'),'preserved_lists':h['lists'],'specialty_member':word in specialty,'existing_curriculum_move':moves.get(word,{}).get('to')}
        evidence.append(entry)
        effective[h['cefr'] or 'null']-=1; effective[level]+=1
    stored=Counter(r['cefr'] or 'null' for r in heads.values()); official=Counter(r['cefr'] or 'null' for r in heads.values() if 'cefrj-1.6' in r['lists'])
    deficits=lambda counts:{k:max(0,v-counts[k]) for k,v in TARGETS.items()}
    unknown=[{'lemma':w,'exact_raw_rows':[r for (word,_),vs in groups.items() if word==w for r in vs]} for w,h in heads.items() if not h['cefr']]
    result={'status':'supplemental-evidence-proposal','source':source_receipt,'policy':'Use exact case-sensitive lemma and POS, at least three distinct teachers and unanimous raw A1-C2 votes; exclude existing CEFR-J membership, require matching compiled POS and rank-estimate basis. Apply uniformly to every eligible compiled record in this proposed effective count, including moves that increase deficits. Raw survey does not identify individual senses; no official CEFR or sense-level attestation claimed. Stored headwords and specialty/curriculum membership unchanged. No ML predictions or averaged labels used.','headwords_sha256':sha(hp.read_bytes()),'raw_vote_count':len(rows),'word_pos_groups':len(groups),'distinct_teachers':len({r['Teacher.ID'] for r in rows}),'entries':evidence,'deferred_uncompiled':deferred,'unknowns':unknown,'counts':{'eligible_compiled':len(evidence),'changed_level':sum(x['stored_level']!=x['survey_level'] for x in evidence),'stored':dict(stored),'proposed_effective':dict(effective),'stored_deficits':deficits(stored),'proposed_effective_deficits':deficits(effective),'exact_cefrj_counts':dict(official),'exact_cefrj_deficits':deficits(official),'specialty_members_affected':sum(x['specialty_member'] and x['stored_level']!=x['survey_level'] for x in evidence)}}
    write(OUTPUT,encode(result),check)
    print(json.dumps(result['counts']))
    print('overlay_sha256',sha(OUTPUT.read_bytes()),'deferred',len(deferred),'unknown',len(unknown))

if __name__=='__main__':
    parser=argparse.ArgumentParser(); parser.add_argument('--check',action='store_true'); build(parser.parse_args().check)
