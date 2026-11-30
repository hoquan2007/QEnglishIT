"""Research-only CEFR capacity and independent teacher-vote candidates."""
import csv
import hashlib
import importlib.util
import json
import unicodedata
from collections import Counter, defaultdict
from pathlib import Path

BASE = Path(__file__).resolve().parent
ROOT = BASE.parent.parent
VOCAB = ROOT / 'content/vocab'
TARGET = {'A1':900,'A2':1300,'B1':2300,'B2':3000,'C1':2200}
REPORT = ROOT / 'content/_reports/s1-cefr-capacity-research-20261126.json'
SURVEY = BASE / 'sources/s1-cefr-survey-12501/SurveyResults.csv'
SNAPSHOT = BASE / '.cache/s1-db-headwords-20261126.json'
CEFR_SHA = 'c837d2c00ab8954ed8db48e79afd8ef37099570295fec36950dbf9322303a37a'
SURVEY_SHA = '1105841fab231920de46c994d1b9df24ad4f25c80adff00e5ec4e05241e897b9'
POS = dict(NOUN='n',VERB='v',ADJ='adj',ADV='adv',ADP='prep',DET='det',PRON='pron',CONJ='conj')
SHORTLIST = {'conversational':'ADJ','defuse':'VERB','hygienic':'ADJ','workstation':'NOUN',
             'exceedingly':'ADV','fairway':'NOUN','famously':'ADV','funding':'NOUN',
             'helplessness':'NOUN','investigative':'ADJ'}
CONFIRMED_POS = {'conversational','defuse','hygienic','workstation'}

def load(name):
    spec = importlib.util.spec_from_file_location(name, BASE / (name+'.py'))
    mod = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(mod)
    return mod

def sha(path):
    return hashlib.sha256(path.read_bytes()).hexdigest()

def norm(w):
    return ''.join(c for c in unicodedata.normalize('NFKD',w.casefold()) if c.isalnum())

def counts(values):
    return dict(sorted(Counter(v or 'null' for v in values).items()))

def deficits(values):
    return {level:max(0,target-values.get(level,0)) for level,target in TARGET.items()}

def main():
    b,c=load('build-wordlist'),load('compile-curated')
    cefr=b.verified_file('cefrj-1.6.zip','cefrj-1.6')
    assert sha(cefr)==CEFR_SHA and sha(SURVEY)==SURVEY_SHA
    heads={r['lemma']:r for r in c.read_json(VOCAB/'headwords.json')}
    compiled={}
    for file in sorted((VOCAB/'words').glob('*.json')):
        for r in c.read_json(file):
            assert r['lemma'] not in compiled, r['lemma']
            compiled[r['lemma']]=r
    used=set(heads)|set(compiled)|c.existing_legacy_lemmas()
    used.update((r.get('lemma') or r['word']).lower() for r in c.read_json(SNAPSHOT))
    normalized={norm(w) for w in used}
    raw=list(b.cefr_rows(cefr))
    official={(w,b.POS.get(pos),level) for w,pos,level in raw}
    stored=counts(r['cefr'] for r in heads.values())
    catalog_exact_membership=counts(r['cefr'] for r in heads.values() if 'cefrj-1.6' in r['lists'])
    compiled_counts=counts(r.get('cefr') for r in compiled.values())
    compiled_exact=counts(r.get('cefr') for w,r in compiled.items() if (w,r['pos'],r.get('cefr')) in official)
    compiled_cefrj_basis=counts(r.get('cefr') for r in compiled.values() if r.get('cefr_basis')=='cefrj-1.6')
    limits={}
    for level in ['A1','A2','B1','B2']:
        rows=[(w,p) for w,p,l in raw if l==level]
        words={w for w,p in rows}
        eligible={w for w in words if w==w.lower() and b.eligible(w)}
        outside=sorted(eligible-set(heads))
        limits[level]={'source_rows':len(rows),'unique_raw_spellings':len(words),
            'eligible_lowercase_spellings':len(eligible),'optimistic_minimum_shortfall':max(0,TARGET[level]-len(words)),
            'eligible_outside_catalog':outside,'cross_level_catalog_matches':sum(heads[w]['cefr']!=level for w in eligible&set(heads))}
    votes=defaultdict(list)
    with SURVEY.open(encoding='utf-8-sig',newline='') as stream:
        for line,r in enumerate(csv.DictReader(stream),2):
            votes[(r['Word'],r['PoS'])].append({'csv_line':line,'teacher_id':r['Teacher.ID'],'level':r['Level']})
    ipa,_=c.sourced_pronunciations()
    results={}
    external=[]
    for threshold in (3,4,5):
        accepted=[]
        for (w,tag),group in sorted(votes.items()):
            levels={v['level'] for v in group}
            teachers={v['teacher_id'] for v in group}
            if w!=w.lower() or not b.eligible(w) or len(teachers)<threshold or len(levels)!=1 or not levels<=set(['A1','A2','B1','B2']):
                continue
            accepted.append((w,tag,group))
        outside=[(w,tag,group) for w,tag,group in accepted if norm(w) not in normalized]
        results[str(threshold)]={'unanimous_word_pos_groups':len(accepted),
            'outside_catalog_exact':sum(w not in heads for w,_,_ in accepted),
            'outside_all_normalized_sets':len(outside)}
        if threshold==3:
            for w,tag,group in outside:
                if SHORTLIST.get(w)!=tag:
                    continue
                pos=POS[tag]
                other=[{'source_pos':p,'level':l} for ww,p,l in raw if ww==w]
                external.append({'lemma':w,'pos':pos,'survey_level':group[0]['level'],
                    'teacher_votes':group,'cefrj_raw_matches':other,
                    'level_basis':'supplemental unanimous three-teacher word/POS survey',
                    'sense_level_attested':False,'compiled':False,
                    'pos_corroboration':{'source_url':'https://www.collinsdictionary.com/dictionary/english/'+w,
                       'capture':'indexed dictionary POS; observed 2026-11-26'} if w in CONFIRMED_POS else None,
                    'manifest_ipa_available':{d:w in ipa[d] for d in ('us','uk')},
                    'status':'candidate; requires catalog admission, dialect IPA and source-sense review'})
    sources=[
      {'name':'CEFR-J official download','url':'https://cefr-j.org/download_eng.html','finding':'Official page still lists version 1.6 (2020-03-24); no newer A1-B2 list identified.'},
      {'name':'EFLLex','url':'https://cental.uclouvain.be/cefrlex/efllex/download/','finding':'15,280 lemma/POS entries with observed normalized frequencies by textbook CEFR band; CC BY-NC-SA 4.0. No direct single-level assignment and noncommercial limitation. Research signal only.'},
      {'name':'English Vocabulary Profile','url':'https://englishprofile.org/?menu=contact-us','finding':'Sense-level resource; publisher explicitly does not license EVP data for commercial purposes. No bulk import.'},
      {'name':'Oxford 3000/5000','url':'https://www.oxfordlearnersdictionaries.com/us/about/wordlists/oxford3000-5000.html','finding':'Expert CEFR-aligned wordlists; no open redistribution license established. Public lookup is not evidence of bulk reuse permission.'},
      {'name':'Israeli Ministry curriculum','url':'https://meyda.education.gov.il/files/Mazkirut_Pedagogit/English/Curriculum2020.pdf','finding':'Bands I/II/III correspond to A1/A2 and B1/B2 curriculum targets. A band is not automatically a per-sense level. No open redistribution license established.'},
      {'name':'YAKKI','url':'https://www.yakki.app/en/science/wordlist.html','finding':'Publisher claims CC BY-SA 4.0 for median of CEFR-J/Octanove, Israel lexical bands and Oxford sources; keyed on spelling, not POS/sense. Oxford-only entries excluded for rights uncertainty. Derived estimate only; underlying rights require review.'},
      {'name':'CEFR-Annotated WordNet','url':'https://zenodo.org/records/17395388','finding':'LLM matches WordNet senses to EVP, not independent direct CEFR ratings; upstream EVP rights and model errors prevent canonical import.'},
      {'name':'Guzey et al. expert survey','url':'https://doi.org/10.5281/zenodo.12501','finding':'CC BY 4.0 raw individual teacher votes. Exact three-teacher unanimous evidence is supplemental and does not establish individual sense CEFR.'}]
    report={'status':'research_only_no_allocation_change','date':'2026-11-26',
        'input_hashes':{'catalog':sha(VOCAB/'headwords.json'),'cefrj':CEFR_SHA,'survey':SURVEY_SHA,'cached_db_snapshot':sha(SNAPSHOT)},
        'targets':TARGET,'catalog_total':len(heads),'catalog_stored_counts':stored,'catalog_stored_deficits':deficits(stored),
        'catalog_cefrj_membership_counts':catalog_exact_membership,'catalog_cefrj_membership_deficits':deficits(catalog_exact_membership),
        'compiled_total':len(compiled),'compiled_counts':compiled_counts,'compiled_deficits':deficits(compiled_counts),
        'compiled_exact_raw_cefrj_word_pos_level_counts':compiled_exact,'compiled_cefrj_basis_counts':compiled_cefrj_basis,
        'source_capacity':limits,'survey_thresholds':results,'shortlist':external,'public_source_research':sources,
        'conclusion':'Gap014/015 authoring changes expanded coverage, not stored headword allocation. B2 target exceeds the number of all raw B2 spellings before deduplication or exclusions. New catalog additions or a separately approved supplemental allocation policy are required; do not force a label or count variants twice.',
        'limitations':'Cached DB snapshot is historical, no live queries. Shortlist is preliminary: no sense-level CEFR attestation, no new catalog entries or compiled records, and no new IPA receipts. No database writes.'}
    REPORT.write_bytes((json.dumps(report,ensure_ascii=False,indent=2)+'\n').encode('utf8'))
    print(json.dumps({'report':str(REPORT),'sha256':sha(REPORT),'catalog_counts':stored,'compiled_counts':compiled_counts,'shortlist':[(r['lemma'],r['survey_level']) for r in external],'survey_thresholds':results},ensure_ascii=False))

if __name__=='__main__':
    main()
