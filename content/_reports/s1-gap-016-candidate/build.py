"""Reproduce candidate-only vocabulary and evidence; never updates the catalog."""
import csv
import hashlib
import importlib.util
import json
import re
import sys
from collections import Counter
from pathlib import Path

HERE = Path(__file__).resolve().parent
ROOT = HERE.parents[2]
BASE = ROOT / 'scripts/vocab'
sys.path.insert(0,str(BASE))
spec = importlib.util.spec_from_file_location('capacity', BASE / 's1-cefr-capacity-research.py')
r = importlib.util.module_from_spec(spec)
spec.loader.exec_module(r)

# Independently authored senses and examples. IPA evidence is recorded below.
DATA = [
    ('famously','adv','B1','nổi tiếng vì một sự việc hoặc đặc điểm được nhiều người biết đến','Used when a fact about someone or something is widely known.',
     'The village is famously quiet after sunset.','Ngôi làng nổi tiếng vì rất yên tĩnh sau khi mặt trời lặn.',
     'Our founder famously began the business in a tiny garage.','Nhà sáng lập của chúng tôi nổi tiếng với việc khởi nghiệp trong một ga-ra nhỏ.',
     '/ˈfeɪ.məs.li/','/ˈfeɪ.məs.li/'),
    ('helplessness','n','B1','cảm giác bất lực, không thể tự thay đổi tình thế','A feeling of being unable to improve a difficult situation.',
     'Her helplessness faded when the volunteers arrived.','Cảm giác bất lực của cô giảm dần khi các tình nguyện viên đến.',
     'The sudden outage left the team with a sense of helplessness.','Sự cố mất điện đột ngột khiến cả nhóm cảm thấy bất lực.',
     '/ˈhelp.ləs.nəs/','/ˈhelp.ləs.nəs/'),
    ('hygienic','adj','B1','hợp vệ sinh, giúp hạn chế nguy cơ nhiễm bẩn hoặc bệnh tật','Clean enough to reduce the risk of spreading illness.',
     'The kitchen needs a hygienic surface for preparing vegetables.','Nhà bếp cần một bề mặt hợp vệ sinh để sơ chế rau củ.',
     'The clinic stores clean towels in a hygienic container.','Phòng khám cất khăn sạch trong một hộp đựng hợp vệ sinh.',
     '/haɪˈdʒen.ɪk/','/haɪˈdʒiː.nɪk/'),
    ('workstation','n','B1','vị trí làm việc được bố trí cho một người','A designated space with equipment for one person to work.',
     'Each trainee has a workstation near the window.','Mỗi học viên có một vị trí làm việc gần cửa sổ.',
     'Please wipe your workstation before the next shift begins.','Vui lòng lau sạch khu vực làm việc của bạn trước khi ca tiếp theo bắt đầu.',
     '/ˈwɝkˌsteɪʃən/','/ˈwɜːkˌsteɪ.ʃən/'),
    ('conversational','adj','B2','có phong cách tự nhiên, thân mật như lời trò chuyện','Informal and natural in style, as in everyday speech.',
     'The trainer used a conversational tone throughout the lesson.','Người hướng dẫn dùng giọng điệu tự nhiên như trò chuyện trong suốt buổi học.',
     'A conversational introduction made the technical article easier to read.','Phần mở đầu mang phong cách trò chuyện khiến bài viết kỹ thuật dễ đọc hơn.',
     '/ˌkɑːn.vɚˈseɪ.ʃən.əl/','/ˌkɒn.vəˈseɪ.ʃən.əl/'),
    ('defuse','v','B2','làm dịu căng thẳng hoặc ngăn xung đột leo thang','To reduce tension before a disagreement becomes more serious.',
     'The supervisor tried to defuse the argument with a private conversation.','Người giám sát cố làm dịu cuộc tranh cãi bằng một cuộc trò chuyện riêng.',
     'A quick clarification may defuse the tension between the two teams.','Một lời giải thích kịp thời có thể làm dịu căng thẳng giữa hai nhóm.',
     '/ˌdiːˈfjuːz/','/ˌdiːˈfjuːz/'),
    ('exceedingly','adv','B2','vô cùng, cực kỳ (cách diễn đạt khá trang trọng)','Used to emphasize an unusually high degree of something.',
     'The mountain path became exceedingly slippery after the storm.','Con đường trên núi trở nên cực kỳ trơn trượt sau cơn bão.',
     'The engineer was exceedingly careful when testing the new sensor.','Kỹ sư hết sức cẩn thận khi kiểm tra cảm biến mới.',
     '/ɪkˈsidɪŋli/','/ɪkˈsiːdɪŋli/'),
    ('fairway','n','B2','dải cỏ được cắt ngắn nối khu phát bóng với vùng cỏ quanh lỗ gôn','The closely mown playing area leading toward a golf hole’s green.',
     'The ball landed on the fairway beside a small pond.','Quả bóng rơi xuống dải cỏ ngắn bên cạnh một ao nhỏ.',
     'Workers repaired a muddy patch on the fairway before the tournament.','Công nhân sửa một đoạn lầy trên dải cỏ ngắn của sân gôn trước giải đấu.',
     '/ˈfɛɹweɪ/','/ˈfɛəweɪ/'),
    ('funding','n','B2','kinh phí, nguồn tiền hỗ trợ cho một hoạt động hoặc dự án','Money made available to support a project or activity.',
     'The library received funding for a new reading room.','Thư viện nhận được kinh phí để xây dựng một phòng đọc mới.',
     'Without further funding, the research team must reduce its travel costs.','Nếu không có thêm kinh phí, nhóm nghiên cứu phải giảm chi phí đi lại.',
     '/ˈfʌn.dɪŋ/','/ˈfʌn.dɪŋ/'),
    ('investigative','adj','B2','mang tính điều tra, nhằm tìm hiểu sự thật hoặc thu thập bằng chứng','Intended to uncover facts through detailed examination of evidence.',
     'The newspaper assigned an investigative reporter to examine the complaint.','Tờ báo giao cho một phóng viên điều tra xem xét đơn khiếu nại.',
     'The auditors used investigative techniques to trace the missing payments.','Các kiểm toán viên dùng kỹ thuật điều tra để truy tìm những khoản thanh toán bị thiếu.',
     '/ɪnˈves.təˌɡeɪ.t̬ɪv/','/ɪnˈves.tɪ.ɡə.tɪv/'),
]

def wik(word, rev):
    return f'https://en.wiktionary.org/w/index.php?title={word}&oldid={rev}'

def cam(word, path='pronunciation', us=False):
    return f'https://dictionary.cambridge.org/{"us/" if us else ""}{path}/english/{word}'

def write(path, obj):
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_bytes((json.dumps(obj, ensure_ascii=False, indent=2)+'\n').encode('utf-8'))

def main():
    b,c = r.load('build-wordlist'),r.load('compile-curated')
    cefr = b.verified_file('cefrj-1.6.zip','cefrj-1.6')
    assert r.sha(cefr)==r.CEFR_SHA and r.sha(r.SURVEY)==r.SURVEY_SHA
    raw=list(b.cefr_rows(cefr))
    heads=c.read_json(r.VOCAB/'headwords.json')
    expanded=[row for p in sorted((r.VOCAB/'words').glob('*.json')) for row in c.read_json(p)]
    existing={x['lemma'] for x in heads}|{x['lemma'] for x in expanded}|c.existing_legacy_lemmas()
    existing.update((x.get('lemma') or x['word']).lower() for x in c.read_json(r.SNAPSHOT))
    normalized={r.norm(x) for x in existing}
    raw_normalized={r.norm(w) for w,_,_ in raw}
    seen_sentences={re.sub(r'\W+',' ',e['en'].casefold()).strip() for x in expanded for e in x.get('examples',[]) if e.get('en')}
    survey={}
    with r.SURVEY.open(encoding='utf-8-sig',newline='') as f:
        for line,row in enumerate(csv.DictReader(f),2):
            survey.setdefault((row['Word'],row['PoS']),[]).append({'csv_line':line,'teacher_id':row['Teacher.ID'],'level':row['Level']})
    reverse_pos={v:k for k,v in r.POS.items()}
    evidence=[]
    words=[]
    catalog=[]
    for w,pos,level,meaning,definition,en1,vi1,en2,vi2,us,uk in DATA:
        assert r.norm(w) not in normalized and r.norm(w) not in raw_normalized,w
        normalized.add(r.norm(w))
        votes=survey[(w,reverse_pos[pos])]
        assert len({v['teacher_id'] for v in votes})>=3 and {v['level'] for v in votes}=={level},w
        # Open Wiktionary receipts where both explicitly labelled dialects exist.
        open_rev={'exceedingly':94554681,'fairway':90102013}.get(w)
        def receipt(d,ipa):
            if open_rev or (w=='workstation' and d=='us'):
                return {'source':'Wiktionary contributors','source_url':wik(w,open_rev or 92401212),'license':'CC BY-SA; https://creativecommons.org/licenses/by-sa/4.0/','dialect_scope':d,'dialect_label':'General American' if d=='us' else 'Received Pronunciation','source_transcription':ipa,'normalization':'none','capture_type':'opened English pronunciation section and revision footer','observed_on':'2026-11-26'}
            url=cam(w,us=w in ('helplessness','hygienic','workstation'))
            capture='indexed pronunciation page with explicit UK/US labels'
            if w=='investigative' and d=='us':
                url=cam(w,'dictionary',True); capture='indexed American dictionary entry showing US transcription'
            if w=='defuse' and d=='us':
                url=cam(w,'dictionary',True)+'?topic=calm-and-relaxed'; capture='indexed American dictionary entry showing US transcription'
            return {'source':'Cambridge Dictionary factual pronunciation corroboration','source_url':url,'license':'Individual factual IPA notation only; no dictionary dataset redistribution license asserted','dialect_scope':d,'source_transcription':{'conversational':{'us':'/ˌkɑːn.vɚˈseɪ.ʃ ə n.ə l/','uk':'/ˌkɒn.vəˈseɪ.ʃ ə n.ə l/'},'workstation':{'uk':'/ˈwɜːkˌsteɪ.ʃ ə n/'}}.get(w,{}).get(d,ipa),'normalization':'remove display spaces only' if w=='conversational' or w=='workstation' else 'none','capture_type':capture,'observed_on':'2026-11-26'}
        pos_source=wik(w,open_rev) if open_rev else (wik(w,92401212) if w=='workstation' else (cam(w,'dictionary') if w=='funding' else f'https://en.wiktionary.org/wiki/{w}'))
        item={'word':w,'lemma':w,'pos':pos,'ipa':us,'ipa_us':us,'ipa_uk':uk,'ipa_provenance':{'us':receipt('us',us),'uk':receipt('uk',uk)},'meaning_vi':meaning,'definition_en':definition,'examples':[{'en':en1,'vi':vi1,'source':'original'},{'en':en2,'vi':vi2,'source':'original'}],'collocations':[],'word_family':[],'synonyms':[],'antonyms':[],'cefr':level,'cefr_basis':'supplemental-expert-survey-proposed','lists':[],'topics':['general','core-english'],'source':'original','reviewed':False}
        c.validate_original(item,seen_sentences)
        words.append(item)
        evidence.append({'lemma':w,'pos':pos,'proposed_cefr':level,'exact_cefrj_matches':[],'source_pos':reverse_pos[pos],'votes':votes,'sense_level_attested':False,'pos_and_sense_reference':pos_source,'ipa_provenance':item['ipa_provenance'],'open_licensed_both_ipa':bool(open_rev),'status':'candidate_pending_catalog_policy_approval' if open_rev else 'candidate_pending_catalog_policy_and_ipa_reuse_review'})
        catalog.append({'lemma':w,'pos_candidates':[pos],'proposed_cefr':level,'exact_cefrj':False,'level_basis':'supplemental unanimous teacher ratings','reviewed':False,'admitted':False})
    write(HERE/'vocab/words/gap-016-candidate.json',words)
    write(HERE/'sources/sources.json',[s for s in c.read_json(ROOT/'content/sources/sources.json') if s['key']=='original'])
    write(HERE/'candidate-catalog.json',catalog)
    write(HERE/'evidence.json',{'survey_attribution':c.read_json(r.SURVEY.parent/'attribution.json'),'cefrj_sha256':r.sha(cefr),'entries':evidence,'notes':['Survey is word/POS level; chosen sense is editorial and not separately rated.','Wiktionary IPA receipts are attributed to contributors at pinned revisions. Cambridge receipts document individual factual transcriptions from indexed pages only; direct fetch returned 403, no dictionary text or audio copied and no open redistribution license claimed.','Funding is an independent uncountable noun for project finance, not a verbal inflection. Other candidates are independent lexical entries.','No model-estimated IPA or CEFR. No catalog or live database change.']})
    print(json.dumps({'words':len(words),'levels':dict(Counter(x['cefr'] for x in words)),'open_dual_ipa':sum(x['open_licensed_both_ipa'] for x in evidence),'existing_catalog':len(heads),'existing_expanded':len(expanded),'normalized_collisions':0,'examples':len(words)*2},ensure_ascii=False))

if __name__=='__main__':
    main()
