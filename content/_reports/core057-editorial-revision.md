# Core057 editorial revision — 2026-11-26

Status: all eleven concrete reviewer findings addressed; pending independent re-review of the revised revision. Compiler integration and residual pronunciation review are open. No seed or database access.

## Findings resolved

| Severity | Lemma | Field | Revised value |
| --- | --- | --- | --- |
| P2 | understandably | meaning_vi | một cách dễ hiểu; có thể thông cảm được |
| P2 | frown | examples[1].vi | Vẻ cau mày đầy bối rối của anh biến mất khi tôi giải thích sơ đồ. |
| P3 | prodigy | meaning_vi | thần đồng; người có tài năng xuất chúng |
| P3 | awkwardly | examples[0].vi | Anh vụng về giữ thăng bằng chiếc hộp nặng tựa vào đầu gối. |
| P3 | commend | collocations[0] | commend someone for their efforts — khen ngợi ai vì những nỗ lực của họ |
| P3 | cinematography | collocations[0] | outstanding cinematography — kỹ thuật quay phim xuất sắc |
| P3 | brighten | definition_en | to become brighter or make something brighter |
| P2 | secretive | ipa_uk | /ˈsiːkrətɪv/ |
| P2 | estuary | ipa_uk | /ˈɛstjʊəri/ |
| P2 | auditory | ipa_uk | /ˈɔː.dɪ.tə.ri/ |
| P2 | wrongdoing | ipa_uk | /ˈrɒŋˌduːɪŋ/ |

All English example sentences are unchanged and still original. Seven editorial changes preserve their original senses and authoring. Four UK IPA selections are exact strings from the pinned licensed Kaikki Simple English Wiktionary data. The original four UK ipa-dict receipts remain under `superseded_ipa_dict` in the evidence. Two replacement entries carry explicit UK tags in the raw dictionary. For the other two, the raw IPA is untagged and the Cambridge UK pronunciation is corroboration only; removing Cambridge syllable-separator dots yields exactly the licensed raw form. No Cambridge text or audio was imported into the vocabulary.

| Lemma | Raw dictionary line | Dialect basis |
| --- | ---: | --- |
| estuary | 37914 | Explicit UK tag |
| auditory | 41517 | Explicit UK tag |
| wrongdoing | 51153 | Cambridge UK `/ˈrɒŋˌduː.ɪŋ/` — https://dictionary.cambridge.org/pronunciation/english/wrongdoing |
| secretive | 35126 | Cambridge UK `/ˈsiː.krə.tɪv/` — https://dictionary.cambridge.org/us/pronunciation/english/secretive |

Direct local Cambridge dictionary requests returned HTTP 403. Publicly indexed Cambridge pronunciation pages supplied the explicit UK labels. The exact selected licensed forms and raw line SHA-256 receipts are stored in the curated and evidence files; Cambridge is independently cited as corroboration, with its own licensing retained.

## Verification

- Strict validator: exit 0, 71 words/71 lemmas, 0 errors and 1 `db_skipped` warning. Database preflight was intentionally omitted.
- 71 dictionary records, 142 selected IPA receipts, 5 superseded UK ipa-dict receipts (including the pre-existing hierarchical override) verified against source line hashes. Source counts: 71 US ipa-dict, 66 UK ipa-dict, 5 UK Kaikki (3 explicitly tagged, 2 externally corroborated).
- 142 original bilingual example pairs, 71 bilingual collocations; 284 unique normalized EN/VI strings; no lemma or example overlap against 175 local files and 11 candidate files, and no lemma overlap with the historical Core054 live snapshot (not a fresh live preflight).
- Existing Core057 adapter output plus the four `editorial_uk_ipa` overlays matches the revised compiled JSON byte for byte. The existing standalone `--check` will fail until the adapter or compiler consumes those fields. No compiler, catalog, manifest, source supplement or independent review was edited.
- Residual systematic observation: original reviewer reported 41 UK stress markers after initial consonants/clusters. A literal pattern scan of the revised entries finds 39 such transcriptions (detriment, disparate, fad, frown, fruity, heroism, longitude, pelvis, puddle, realist, silky, speechless, tortoise, tragically, typewriter, veggie, wiggle, brighten, flashy, floppy, hedgehog, jellyfish, nitrate, prodigy, quilt, reptile, snowflake, stag, summertime, timid, troupe, bittersweet, braid, bulge, grassy, hem, leakage, nozzle, modesty). These are preserved raw source forms; no blanket normalization or inferred IPA was applied. Earlier unresolved expel and other UK source limitations remain documented in `core-057-evidence.json`. Further IPA review is needed before final acceptance.

## Revision hashes (SHA-256)

| Artifact | SHA-256 |
| --- | --- |
| Original compiled revision | 0fe9958dd22b431cbfe129419c70484b965476e2ff83e4d377c1168ad6948524 |
| Revised compiled `content/vocab/words/words-core-057.json` | c97b1302a5b2bc29a8d9a4dbf3935cbc806dc3e1b176ce88b91ccb0af5a6ce6e |
| Revised curated `scripts/vocab/curated/core-057.json` | 0815e42f618e3abe21fe6add610e33034662a9168848ae0e1550fb6dde7a27bb |
| Revised evidence `scripts/vocab/core-057-evidence.json` | 3aa73b57d27ab5dae5c681aad7af1dd3def7f1f7daf54b5bfe3331dccabc2863 |
| Unchanged independent review `content/_reports/core057-independent-review.md` | 59d60b6df16f565c1745bdc80ec3d2d26aea8e49c28a68e8555756d975af9efa |

Human review remains false. The original independent review is preserved. The revised batch requires a scoped compiler integration and independent re-review before being considered seed-ready.
