"""Candidate-only §6.1 audit. No catalog or live database changes."""
import csv
import gzip
import hashlib
import importlib
import json
import re
import sys
import unicodedata
from collections import Counter, defaultdict
from pathlib import Path

HERE = Path(__file__).resolve().parent
ROOT = HERE.parents[2]
BASE = ROOT / 'scripts/vocab'
sys.path.insert(0, str(BASE))
b = importlib.import_module('build-wordlist')
c = importlib.import_module('compile-curated')

# Pinned English Wiktionary noun/interjection senses inspected on 2026-11-26.
# Definitions and examples below are original.
DATA = [
    ('wow','interj',95576806,'expression of surprise or admiration',
     'ồ, chà (thán từ bày tỏ sự ngạc nhiên hoặc thán phục)',
     'An exclamation when something surprises or impresses you.',
     'Wow, the new classroom looks completely different!','Ồ, phòng học mới trông khác hẳn!',
     'Wow, you finished that puzzle in five minutes!','Chà, bạn giải xong câu đố đó trong năm phút!',
     '/ˈwaʊ/'),
    ('acting','n',94545352,'uncountable noun, drama profession',
     'nghề diễn xuất, nghệ thuật diễn xuất',
     'The art or profession of performing a character on stage or screen.',
     'She studied acting before joining a local theater group.','Cô học diễn xuất trước khi tham gia một đoàn kịch địa phương.',
     'His acting improved after several months of rehearsals.','Khả năng diễn xuất của anh cải thiện sau vài tháng tập luyện.',
     '/ˈæktɪŋ/'),
    ('funding','n',89233111,'noun, money allocated to support an activity',
     'kinh phí, nguồn tiền tài trợ',
     'Financial resources available for a particular activity or project.',
     'The community center secured funding to replace its broken heating system.','Trung tâm cộng đồng đã nhận được kinh phí để thay hệ thống sưởi bị hỏng.',
     'The proposed laboratory needs more funding before construction can begin.','Phòng thí nghiệm dự kiến cần thêm kinh phí trước khi có thể khởi công.',
     '/ˈfʌndɪŋ/'),
    ('pricing','n',95749893,'noun, price level or system of prices',
     'mức giá, cách định giá',
     'The prices charged for goods or services, considered as a system.',
     'The hotel offers different pricing for weekday and weekend stays.','Khách sạn áp dụng mức giá khác nhau cho các đêm trong tuần và cuối tuần.',
     'Clear pricing helps customers compare the two subscription plans.','Mức giá minh bạch giúp khách hàng so sánh hai gói đăng ký.',
     '/ˈpɹaɪsɪŋ/'),
    ('broadcasting','n',92336982,'uncountable noun, radio and television profession',
     'ngành phát thanh và truyền hình',
     'The field of producing and transmitting radio or television programs.',
     'Her career in broadcasting began at a small regional radio station.','Sự nghiệp trong ngành phát thanh và truyền hình của cô bắt đầu tại một đài phát thanh nhỏ trong khu vực.',
     'The college offers a practical course in broadcasting.','Trường cao đẳng mở một khóa học thực hành về phát thanh và truyền hình.',
     '/ˈbɹɔːdkɑːstɪŋ/'),
    ('starter','n',94572948,'countable noun, first course of a meal',
     'món khai vị (thường dùng trong tiếng Anh Anh)',
     'A small dish served before the main course.',
     'We shared a mushroom starter before ordering our main dishes.','Chúng tôi ăn chung một món khai vị từ nấm trước khi gọi món chính.',
     'The set menu includes a starter and a dessert.','Thực đơn trọn gói gồm một món khai vị và một món tráng miệng.',
     '/ˈstɑːtɐ/'),
]

def sha(path):
    return hashlib.sha256(path.read_bytes()).hexdigest()

def read(path):
    return json.loads(path.read_bytes())

def write(path, obj):
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_bytes((json.dumps(obj, ensure_ascii=False, indent=2)+'\n').encode('utf8'))

def norm(word):
    return ''.join(ch for ch in unicodedata.normalize('NFKD', word.casefold()) if ch.isalnum())

def level(rank):
    return 'A1' if rank <= 1000 else 'A2' if rank <= 2000 else 'B1' if rank <= 4000 else 'B2' if rank <= 7000 else 'C1'

def main():
    catalog = ROOT/'content/vocab/headwords.json'
    snapshot = BASE/'.cache/s1-db-headwords-20261126.json'
    heads = {r['lemma']: r for r in read(catalog)}
    expanded = [r for p in sorted((ROOT/'content/vocab/words').glob('*.json')) for r in read(p)]
    compiled = {r['lemma']: r for r in expanded}
    assert len(compiled) == len(expanded)
    used = set(heads) | set(compiled) | c.existing_legacy_lemmas()
    used.update((r.get('lemma') or r['word']) for r in read(snapshot))
    for path in (BASE/'curated').glob('*.json'):
        used.update(r['lemma'] for r in read(path) if isinstance(r, dict) and 'lemma' in r)
    for path in (ROOT/'content/vocab/collections').glob('*.json'):
        doc = read(path)
        if isinstance(doc,dict):
            used.update((r.get('lemma') or r['word']) for lesson in doc.get('lessons',[]) for r in lesson.get('words',[]) if isinstance(r,dict) and (r.get('lemma') or r.get('word')))
    used.update(v for v,r in b.spelling_records().items() if r['canonical'] in used)
    used.update(v for h in heads.values() for v in h.get('spelling_variants',[]))
    normalized = {norm(w) for w in used}
    rank_file = b.verified_file('wordfreq-en.msgpack.gz','wordfreq')
    ranks = {}
    for bucket in b.unpack_cbpack(gzip.decompress(rank_file.read_bytes())):
        for token in bucket:
            ranks.setdefault(token, len(ranks)+1)
    cefr_file = b.verified_file('cefrj-1.6.zip','cefrj-1.6')
    raw = defaultdict(list)
    for word, pos, lv in b.cefr_rows(cefr_file):
        raw[word].append([word,pos,lv])
    outside = {w:r for w,r in ranks.items() if 1000<r<=7000 and b.eligible(w) and norm(w) not in normalized}
    roots, forms, rejected, tagged, pure = b.load_kaikki(b.verified_file('kaikki-simple.jsonl.gz','kaikki-simple'))
    root_candidates = {w:r for w,r in outside.items() if w in roots and w not in rejected and w not in pure}
    registry = {s['key']:s for s in read(ROOT/'content/sources/sources.json')}
    ipa = {}
    for d in ('us','uk'):
        key = 'ipa-dict-'+d
        path = b.verified_file(key+'.txt',key)
        source = registry[key]
        receipt = source['downloads'][0]
        ipa[d] = {}
        for i, line in enumerate(path.read_bytes().splitlines(),1):
            text = line.decode('utf8')
            if '\t' not in text:
                continue
            w, trans = text.split('\t',1)
            if w in outside:
                ipa[d][w] = dict(source=key, license=source['license'], dialect_scope=d,
                    source_url=receipt['url'], source_sha256=receipt['sha256'],
                    source_file=path.relative_to(ROOT).as_posix(), source_line=i,
                    source_line_sha256=hashlib.sha256(line).hexdigest(), source_transcription=trans)
    dual = set(ipa['us']) & set(ipa['uk'])
    seen = {re.sub(r'\W+',' ',e['en'].casefold()).strip() for r in expanded for e in r.get('examples',[])}
    words, evidence, candidates = [], [], []
    for w,pos,revision,sense,vi,definition,en1,vi1,en2,vi2,uk in DATA:
        assert w in outside and w in dual and w not in rejected and w not in raw, w
        assert not any(norm(x)==norm(w) for x in raw), w
        rank = outside[w]
        us = ipa['us'][w]['source_transcription']
        assert ',' not in us
        raw_uk = ipa['uk'][w]['source_transcription']
        assert uk.replace('ˈ','')==raw_uk.replace('ˈ',''), (w,raw_uk,uk)
        prov = {'us':dict(ipa['us'][w],normalization='none'),
                'uk':dict(ipa['uk'][w],normalization='primary stress moved before initial onset' if uk!=raw_uk else 'none')}
        item = {'word':w,'lemma':w,'pos':pos,'ipa':us,'ipa_us':us,'ipa_uk':uk,'ipa_provenance':prov,
                'meaning_vi':vi,'definition_en':definition,'examples':[{'en':en1,'vi':vi1,'source':'original'},{'en':en2,'vi':vi2,'source':'original'}],
                'collocations':[],'word_family':[],'synonyms':[],'antonyms':[],'frequency_rank':rank,
                'cefr':level(rank),'cefr_basis':'wordfreq-rank-estimate','lists':['wordfreq'],'topics':['general','core-english'],
                'source':'original','reviewed':False}
        c.validate_original(item,seen)
        words.append(item)
        evidence.append({'lemma':w,'pos':pos,'rank':rank,'cefr':level(rank),'cefrj_exact_rows':[],
                         'cefr_source_attested':False,'reviewed':False,'rank_token':w,
                         'rank_source_sha256':sha(rank_file),'sense_reference':{
                           'source':'Wiktionary contributors','url':f'https://en.wiktionary.org/w/index.php?title={w}&oldid={revision}',
                           'license':'CC BY-SA 4.0','revision':revision,'sense_summary':sense,
                           'capture':'English POS and sense read on web; revision footer observed; full wikitext not archived'},
                         'ipa':prov})
        candidates.append({'lemma':w,'pos_candidates':[pos],'rank':rank,'cefr':level(rank),'lists':['wordfreq'],
                           'cefr_basis':'wordfreq-rank-estimate','reviewed':False,'admitted':False})
    # Every specialty receipt independently checked against raw licensed list line.
    overlay_path = BASE/'s1-curriculum-allocation-20261126-v2.json'
    overlay = read(overlay_path)
    special_file = ROOT/overlay['specialty_evidence']['file']
    assert sha(special_file)==overlay['specialty_evidence']['sha256']
    assert sha(catalog)==overlay['headwords_sha256']
    special = read(special_file)['allocation']['selected']
    special_set = {r['lemma'] for r in special}
    assert len(special_set)==len(special)==800
    lists = {k:b.verified_file(k+'.csv',k).read_bytes().splitlines() for k in ('nawl-1.2','bsl-1.20')}
    receipts = Counter()
    membership = Counter()
    mapped_receipts = []
    for row in special:
        w=row['lemma']
        assert heads[w]['cefr']=='C1'
        keys = []
        for receipt in row['list_receipts']:
            k=receipt['source']
            line=lists[k][receipt['line']-1].decode('cp1252')
            assert next(csv.reader([line]))==receipt['row'] and k in heads[w]['lists'], (w,k)
            if receipt['row'][0]!=w:
                source_word=receipt['row'][0]
                mapped_receipts.append({'lemma':w,'source':k,'source_word':source_word,
                    'line':receipt['line'],'cached_dictionary_form_mapping':w in forms.get(source_word,set()),
                    'note':'Source uses the plural bacteria; canonical singular bacterium. Membership is a mapped receipt, not an exact list headword.'})
            keys.append(k)
            receipts[k]+=1
        assert keys
        membership['+'.join(sorted(keys))]+=1
    eligible_special = {w for w,h in heads.items() if h['cefr']=='C1' and set(h['lists']) & set(lists)}
    assert special_set <= eligible_special
    actual = Counter(h['cefr'] or 'null' for h in heads.values())
    targets = overlay['targets']
    stored_deficits = {lv:max(0,targets[lv]-actual[lv]) for lv in ('A1','A2','B1','B2','C1')}
    moves = Counter(r['basis'] for r in overlay['moves'])
    prior = read(ROOT/'content/_reports/s1-gap-016-candidate/candidate-catalog.json')
    survey = [{'lemma':r['lemma'],'survey_level':r['proposed_cefr'],'rank':ranks.get(r['lemma']),
               'rank_level':level(ranks[r['lemma']]) if r['lemma'] in ranks else None} for r in prior]
    exact_outside = {lv: sorted({w for w,rows in raw.items() if w==w.lower() and b.eligible(w) and norm(w) not in normalized and any(r[2]==lv for r in rows)}) for lv in ('A2','B1','B2')}
    report = {'status':'candidate_only_pending_catalog_review','date':'2026-11-26',
      'inputs':{'catalog_sha256':sha(catalog),'cached_db_snapshot_sha256':sha(snapshot),'wordfreq_sha256':sha(rank_file),
                'cefrj_sha256':sha(cefr_file),'allocation_sha256':sha(overlay_path),'specialty_evidence_sha256':sha(special_file)},
      'catalog':{'total':len(heads),'compiled':len(compiled),'canonical_counts':dict(actual),'canonical_deficits':stored_deficits,
                 'teaching_allocation_counts':overlay['counts'],'teaching_move_basis':dict(moves)},
      'capacity':{'eligible_absent_raw_tokens':{lv:sum(level(r)==lv for r in outside.values()) for lv in ('A2','B1','B2')},
                  'absent_raw_tokens_both_ipa':{lv:sum(level(outside[w])==lv for w in dual) for lv in ('A2','B1','B2')},
                  'absent_kaikki_independent_roots_after_filters':{lv:sum(level(r)==lv for r in root_candidates.values()) for lv in ('A2','B1','B2')},
                  'exact_cefrj_absent_spellings':exact_outside,
                  'exact_cefrj_absent_disposition':'Nine raw CEFR-J spellings remain outside normalized sets. Defer due to potentially offensive, insulting, sensitive or stigmatizing senses; no blanket assertion that all senses are prohibited. Sense-aware editorial moderation is needed before inclusion.',
                  'ranked_absent_tokens':[{'lemma':w,'rank':r,'rank_level':level(r),'cefrj_rows':raw.get(w,[]),'dual_ipa':w in dual,
                                          'cached_kaikki_independent_root':w in root_candidates} for w,r in outside.items()],
                  'note':'Raw tokens are an upper bound including proper names, inflections, variants and lexicalized senses. Zero accepted Simple Wiktionary roots is not proof that the English lexicon is exhausted. Full English Wiktionary sense verification was targeted, not exhaustive.'},
      'specialty':{'selected':len(special_set),'raw_list_receipts_verified':dict(receipts),'membership_breakdown':dict(membership),'mapped_receipts':mapped_receipts,
                   'eligible_c1_nawl_bsl':len(eligible_special),'unselected_eligible':len(eligible_special-special_set),
                   'compiled_selected':len(special_set & set(compiled)),
                   'selected_without_compiled':sorted(special_set-set(compiled)),
                   'selected_without_pos':sorted(w for w in special_set if not heads[w]['pos_candidates']),
                   'selected_pos_counts':dict(sorted(Counter(compiled[w]['pos'] for w in special_set & set(compiled)).items())),
                   'general_sense_examples':[{'lemma':w,'pos':compiled[w]['pos'],'meaning_vi':compiled[w]['meaning_vi'],
                       'list_receipts':next(r['list_receipts'] for r in special if r['lemma']==w)}
                       for w in ('alas','collectively','sophisticate','standardize','decree','circa','pursuant') if w in special_set and w in compiled],
                   'sense_review_findings':['alas (interjection: expression of grief or regret) is a particularly weak example of a business/academic-specific sense despite the source list membership. Review against the 143 unselected eligible items before any policy-approved replacement.',
                       'circa and pursuant have plausible academic/historical and legal uses respectively; list membership and selected senses do not prove C2.',
                       '250 selected specialty lemmas lack an expanded record, so the 800 catalog allocation should not be claimed as 800 complete specialist lessons.'],
                   'unselected_eligible_lemmas':sorted(eligible_special-special_set),
                   'limit':'NAWL/BSL membership supports teaching allocation, not CEFR C2 or a specialist sense for each compiled entry. No reassignment made.'},
      'survey_rank_check':survey,
      'candidate_counts':dict(Counter(r['cefr'] for r in words)),
      'canonical_deficits_if_all_admitted':{lv:max(0,stored_deficits[lv]-sum(r['cefr']==lv for r in words)) for lv in ('A2','B1','B2')},
      'candidate_lemmas':[r['lemma'] for r in words],
      'limitations':['CEFR from rank is estimated under §6.1; no new exact CEFR-J claim.','Funding supersedes prior survey candidate for policy consideration; older research kept intact.',
                     'Candidate-only isolated root, no catalog mutation, no seed, historical DB snapshot.','Full sense-level specialty audit not established by list membership. Human review remains pending.']}
    write(HERE/'vocab/words/gap-016-ranked.json',words)
    write(HERE/'candidate-catalog.json',candidates)
    write(HERE/'evidence.json',{'entries':evidence,'wordfreq_receipt':registry['wordfreq']['downloads'],'cefrj_receipt':registry['cefrj-1.6']['downloads']})
    write(HERE/'sources/sources.json',[registry[k] for k in ('original','wordfreq','ipa-dict-us','ipa-dict-uk','cefrj-1.6')])
    write(HERE/'resolution.json',report)
    print(json.dumps({'capacity':{k:v for k,v in report['capacity'].items() if k not in ('ranked_absent_tokens','exact_cefrj_absent_spellings')},
        'exact_cefrj_absent_counts':{k:len(v) for k,v in exact_outside.items()},
        'catalog':report['catalog'],'specialty':{k:v for k,v in report['specialty'].items() if k not in ('unselected_eligible_lemmas','selected_without_compiled')},
        'candidates':[(r['lemma'],r['frequency_rank'],r['cefr']) for r in words],
        'survey':survey},ensure_ascii=False))

if __name__=='__main__':
    main()

