import importlib.util
import json
from pathlib import Path
import sys
import unittest

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE))


def module(filename):
    spec = importlib.util.spec_from_file_location(filename, HERE / filename)
    mod = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(mod)
    return mod


build = module('build-wordlist.py')
ipa = module('enrich-ipa.py')
curated = module('compile-curated.py')


class PipelineTest(unittest.TestCase):
    def test_actual_headword_contract(self):
        path = build.ROOT / 'content/vocab/headwords.json'
        rows = json.loads(path.read_text(encoding='utf-8'))
        self.assertGreaterEqual(len(rows), 10500)
        self.assertLessEqual(path.stat().st_size, 2_000_000)
        words = {r['lemma'] for r in rows}
        self.assertEqual(len(words), len(rows))
        self.assertTrue(all(build.eligible(w) and build.normalize(w) == w for w in words))
        self.assertNotIn('founds', words)
        self.assertNotIn('colour', words)
        self.assertNotIn('criticise', words)
        self.assertIn('color', words)
        self.assertIn('criticize', words)
        self.assertTrue(all(not {'meaning_vi', 'definition_en', 'examples'} & set(r) for r in rows))

    def test_source_evidence_and_real_notices(self):
        sources = json.loads((build.ROOT / 'content/sources/sources.json').read_text(encoding='utf-8'))
        self.assertEqual(sources[0]['key'], 'original')
        by_key = {s['key']: s for s in sources}
        self.assertIn('GPL-3.0', by_key['ipa-dict-uk']['license'])
        self.assertIn('Robyn Speer', by_key['wordfreq']['attribution'])
        for path in (HERE / 'notices').glob('*'):
            text = path.read_text(encoding='utf-8')
            self.assertNotIn('<!doctype html', text.lower())
            self.assertNotIn('<html', text.lower())

    def test_actual_ipa_manifest_counts_and_hashes(self):
        report = json.loads((HERE / 'coverage-ipa.json').read_text(encoding='utf-8'))
        heads = json.loads((build.ROOT / 'content/vocab/headwords.json').read_text(encoding='utf-8'))
        words = {w['lemma'] for w in heads}
        covered = {'us': set(), 'uk': set()}
        exclusions = curated.ipa_exclusions(report)
        self.assertEqual(report['input_sha256'], build.digest((build.ROOT / 'content/vocab/headwords.json').read_bytes()))
        for batch in report['batches']:
            path = HERE / 'ipa' / batch['file']
            self.assertEqual(build.digest(path.read_bytes()), batch['sha256'])
            rows = json.loads(path.read_text(encoding='utf-8'))
            self.assertEqual(len(rows), batch['rows'])
            self.assertLessEqual(len(rows), 500)
            for row in rows:
                dialect = batch['dialect']
                self.assertTrue(ipa.valid_ipa(row['ipa_' + dialect]))
                self.assertFalse(row['reviewed'])
                self.assertEqual(row['source'], batch['source'])
                if exclusions.get((batch['file'], row['lemma'])) == row:
                    continue
                self.assertIn(row['lemma'], words)
                self.assertNotIn(row['lemma'], covered[dialect])
                covered[dialect].add(row['lemma'])
        for dialect in covered:
            self.assertEqual(len(covered[dialect]), report['counts'][dialect])
            self.assertEqual(words - covered[dialect], set(report['missing'][dialect]))
        self.assertEqual(len(covered['us'] & covered['uk']), report['both'])

    def test_pos_evidence_matches_both_manifests(self):
        report = curated.read_json(curated.MANIFEST)
        wordlist = curated.read_json(HERE / 'coverage-wordlist.json')
        self.assertEqual(report['pos_evidence'], wordlist['pos_evidence'])
        curated.validate_pos_evidence(report)
        overlay = curated.read_json(build.ROOT / report['pos_evidence']['file'])
        heads, _ = curated.historical_headwords(report)
        empty = {row['lemma'] for row in heads if not row['pos_candidates']}
        self.assertEqual(empty, {row['lemma'] for row in overlay['deferred']})
        current = curated.read_json(build.ROOT / 'content/vocab/headwords.json')
        self.assertEqual(sum(not row['pos_candidates'] for row in current), wordlist['no_pos'])
        self.assertEqual(len(empty), overlay['after_no_pos'])
        for row in overlay['rows']:
            if row['evidence'][0]['source'] == 'wiktionary-en':
                self.assertEqual(set(row['selected_pos']), set(row['evidence'][0]['pos_sections']))
            else:
                self.assertEqual(row['selected_pos'], ['v'])
                self.assertEqual(row['evidence'][0]['row'][0], row['lemma'])
                self.assertTrue(row['evidence'][1]['exact_english_verb_entries'])
        self.assertFalse(report['complete'])

    def test_lexical_allocation_revision(self):
        report = curated.read_json(curated.MANIFEST)
        overlay = curated.lexical_revision(report)
        if overlay is None:
            self.skipTest('No lexical allocation revision')
        historical, digest = curated.historical_headwords(report)
        self.assertEqual(digest, overlay['base_headwords_sha256'])
        self.assertEqual(len(historical), 10560)
        heads = {r['lemma']: r for r in curated.read_json(build.ROOT / 'content/vocab/headwords.json')}
        self.assertEqual(len(heads), len(historical) + len(overlay['added']) - len(overlay['retired']))
        self.assertFalse({'non', 'multi', 'neo', 'capita'} & heads.keys())
        self.assertEqual(len(curated.ipa_exclusions(report)), 8)
        sourced, _ = curated.sourced_pronunciations()
        estimates = curated.estimated_pronunciations(report)
        for dialect in ('us', 'uk'):
            self.assertFalse(sourced[dialect].keys() & estimates[dialect].keys())
            self.assertEqual(sourced[dialect].keys() | estimates[dialect].keys(), heads.keys())
        self.assertEqual(sourced['us']['dino'][0], '/ˈdaɪnoʊ/')
        self.assertIs(estimates['uk']['dino'][1]['reviewed'], False)
        allocation = overlay['allocation']
        selected = allocation['selected']
        self.assertEqual(len({r['lemma'] for r in selected}), 800)
        self.assertTrue(all(heads[r['lemma']]['cefr'] == 'C1' and r['list_receipts']
                            and {x['source'] for x in r['list_receipts']} <= {'nawl-1.2', 'bsl-1.20'}
                            and {x['source'] for x in r['list_receipts']} <= set(heads[r['lemma']]['lists'])
                            for r in selected))
        self.assertEqual(sum(allocation['allocation'].values()), len(heads))

    def test_curriculum_allocation(self):
        manifest = curated.read_json(HERE / 'coverage-wordlist.json')
        if 'curriculum_allocation' not in manifest:
            self.skipTest('No curriculum allocation')
        allocation = module('validate-curriculum-allocation.py')
        result = allocation.validate(allocation.load(allocation.OVERLAY))
        self.assertEqual(result['headwords'], manifest['lemmas'])
        self.assertEqual(sum(result['allocation'].values()), result['headwords'])
        self.assertEqual(result['compiled_in_headwords'] + result['headwords_without_compiled_record'], result['headwords'])

    def test_conversion_no_unknown_phonemes_or_fake_stress(self):
        self.assertEqual(ipa.convert_arpabet(['AH0']), '/ə/')
        self.assertEqual(ipa.convert_arpabet(['B', 'AE1', 'T']), '/bˈæt/')
        with self.assertRaises(ValueError):
            ipa.convert_arpabet(['UNKNOWN'])
        self.assertFalse(ipa.valid_ipa('/AE1/'))

    def test_estimated_ipa_is_separate_and_opt_in(self):
        sourced, report = curated.sourced_pronunciations()
        estimates = curated.estimated_pronunciations(report)
        for dialect in ('us', 'uk'):
            self.assertFalse(set(sourced[dialect]) & set(estimates[dialect]))
            for pronunciation, provenance, variants in estimates[dialect].values():
                self.assertTrue(ipa.valid_ipa(pronunciation))
                self.assertEqual(provenance['status'], 'estimated')
                self.assertIs(provenance['reviewed'], False)
                self.assertNotIn('license', provenance)
                self.assertNotIn('source_url', provenance)
                self.assertEqual(variants, [])
        payload, _ = curated.compile_batch(curated.DEFAULT_CURATED, curated.DEFAULT_OUTPUT,
                                           allow_estimated_ipa=True)
        self.assertEqual(payload, curated.DEFAULT_OUTPUT.read_bytes())

    def test_estimated_heteronym_requires_explicit_compatible_selection(self):
        _, report = curated.sourced_pronunciations()
        estimates = curated.estimated_pronunciations(report)
        entry = estimates['uk']['house']
        noun, verb = entry[1]['estimated_senses']
        item = {'lemma': 'house', 'pos': 'v'}
        with self.assertRaisesRegex(ValueError, 'Explicit sense-compatible'):
            curated.select_pronunciation(item, 'uk', entry)
        item['ipa_selection'] = {'uk': noun['ipa']}
        with self.assertRaisesRegex(ValueError, 'Explicit sense-compatible'):
            curated.select_pronunciation(item, 'uk', entry)
        item['ipa_selection']['uk'] = verb['ipa']
        pronunciation, provenance = curated.select_pronunciation(item, 'uk', entry)
        self.assertEqual(pronunciation, verb['ipa'])
        self.assertEqual(provenance['selected_estimated_senses'], [verb])
        self.assertIs(provenance['reviewed'], False)
        self.assertNotIn('source_variants', provenance)
        self.assertNotIn('selected_estimated_senses', entry[1])

    def test_spelling_pairs_backed_by_sources(self):
        records = build.spelling_records()
        self.assertEqual(records['criticise']['canonical'], 'criticize')
        self.assertEqual(records['ageing']['canonical'], 'aging')
        self.assertEqual(records['programer']['canonical'], 'programmer')
        self.assertNotIn('shorts', records)
        self.assertNotIn('savings', records)

    def test_uk_variant_requires_explicit_source_evidence(self):
        tagged = {'furore': {'uk': ['/fjʊəˈrɔːri/']}}
        variants, spelling = ipa.tagged_uk_spelling_variant(
            'furor', tagged, {'furore': 'furor'}
        )
        self.assertEqual(variants, ['/fjʊəˈrɔːri/'])
        self.assertEqual(spelling, 'furore')
        self.assertEqual(ipa.tagged_uk_spelling_variant('furor', tagged, {}), ([], None))
        self.assertEqual(ipa.tagged_uk_spelling_variant('furor', {'furore': {'us': ['/x/']}},
                                                       {'furore': 'furor'}), ([], None))

    def test_curated_word_batch_has_verifiable_ipa_and_original_examples(self):
        payload, _ = curated.compile_batch(curated.DEFAULT_CURATED, curated.DEFAULT_OUTPUT)
        self.assertEqual(payload, curated.DEFAULT_OUTPUT.read_bytes())
        rows = json.loads(payload)
        self.assertGreaterEqual(len(rows), 30)
        self.assertEqual(len({row['lemma'] for row in rows}), len(rows))
        for row in rows:
            self.assertEqual(row['word'], row['lemma'])
            self.assertEqual(row['ipa'], row['ipa_us'])
            self.assertFalse(row['reviewed'])
            self.assertEqual(row['source'], 'original')
            self.assertEqual(len(row['examples']), 2)
            for example in row['examples']:
                self.assertEqual(example['source'], 'original')
                self.assertTrue(example['en'].strip())
                self.assertTrue(example['vi'].strip())
            for dialect in ('us', 'uk'):
                self.assertTrue(ipa.valid_ipa(row['ipa_' + dialect]))
                provenance = row['ipa_provenance'][dialect]
                self.assertIn('source', provenance)
                self.assertIn('license', provenance)
                self.assertIn('batch_file', provenance)
                self.assertEqual(len(provenance['batch_sha256']), 64)
            if row['ipa_provenance']['uk']['source'] == 'ipa-dict-uk':
                self.assertIn('GPL-3.0', row['ipa_provenance']['uk']['license'])

    def test_curated_ipa_selection_requires_attested_variant(self):
        provenance = {'source': 'kaikki-simple', 'batch_sha256': 'example'}
        sourced = ('/juːz/', provenance, ['/juːz/', '/juːs/'])
        self.assertEqual(curated.select_pronunciation({'lemma': 'use'}, 'uk', sourced),
                         ('/juːz/', provenance))
        selected = {'lemma': 'use', 'ipa_selection': {'uk': '/juːs/'}}
        self.assertEqual(curated.select_pronunciation(selected, 'uk', sourced),
                         ('/juːs/', {**provenance, 'source_variants': sourced[2]}))
        selected['ipa_selection']['uk'] = '/juz/'
        with self.assertRaisesRegex(ValueError, 'Unattested IPA selection'):
            curated.select_pronunciation(selected, 'uk', sourced)

    def test_curated_normalization_retains_attested_source(self):
        provenance = {'source': 'kaikki-simple', 'batch_sha256': 'example'}
        sourced = ('/ˈnʌm.bə(r)/', provenance, ['/ˈnʌm.bə(r)/', '/ˈnʌmə/'])
        rules = ['omit-optional-r-nonrhotic']
        item = {'lemma': 'number', 'ipa_normalization': {'uk': rules}}
        self.assertEqual(curated.select_pronunciation(item, 'uk', sourced),
                         ('/ˈnʌm.bə/', {**provenance, 'source_transcription': sourced[0],
                                       'normalization': rules}))
        self.assertEqual(curated.select_pronunciation({'lemma': 'number'}, 'uk', sourced),
                         (sourced[0], provenance))
        item['ipa_normalization']['uk'] = ['invent-phoneme']
        with self.assertRaisesRegex(ValueError, 'Inapplicable IPA normalization'):
            curated.select_pronunciation(item, 'uk', sourced)
        item['ipa_normalization']['uk'] = rules
        with self.assertRaisesRegex(ValueError, 'Unsupported IPA normalization source'):
            curated.select_pronunciation(item, 'uk', (sourced[0], {'source': 'ipa-dict-uk'}, []))

    def test_core036_sense_evidence_is_scoped_and_attested(self):
        path = HERE / 'curated/core-036.json'
        rows, provenance = curated.core036_sense_evidence(path)
        self.assertEqual(set(rows), {('i', 'pron'), ('hence', 'adv'), ('wound', 'n')})
        self.assertEqual(rows['i', 'pron']['word'], 'I')
        self.assertEqual(rows['wound', 'n']['ipa_uk'], '/ˈwuːnd/')
        self.assertEqual(rows['wound', 'n']['ipa_us'], '/ˈwund/')
        self.assertEqual(provenance['source'], 'wiktionary-en')
        self.assertEqual(curated.core036_sense_evidence(HERE / 'curated/core-035.json'), ({}, {}))
        from unittest.mock import patch
        with patch.object(curated, 'sha256', return_value='invalid'):
            with self.assertRaisesRegex(ValueError, 'sense evidence checksum mismatch'):
                curated.core036_sense_evidence(path)


if __name__ == '__main__':
    unittest.main()
