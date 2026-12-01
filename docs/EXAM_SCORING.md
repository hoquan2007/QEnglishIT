# Structured exam scoring

Section 10 of `Plandataenglish.md` calls for IELTS bands, VSTEP levels and THPT scores. The runtime derives these estimates from the same answer matcher as the runner and review. Existing TOEIC scoring and stored integer score fields stay compatible. The history view recalculates structured estimates from saved answers and currently available questions. A partial selection shows raw accuracy only.

## IELTS Listening and Academic Reading

One correct answer earns one raw mark. Apply the following minimum correct counts for the indicated band to a complete 40-question skill section. The reference is IDP Vietnam's published practice conversion table. Actual IELTS thresholds may differ by test form; these are skill estimates, not an overall four-skill band.

| Band | Academic Reading | Listening |
| --- | ---: | ---: |
| 9.0 | 39 | 39 |
| 8.5 | 37 | 37 |
| 8.0 | 35 | 35 |
| 7.5 | 33 | 32 |
| 7.0 | 30 | 30 |
| 6.5 | 27 | 26 |
| 6.0 | 23 | 23 |
| 5.5 | 20 | 18 |
| 5.0 | 16 | 16 |
| 4.5 | 13 | 13 |
| 4.0 | 10 | 11 |

Below the published minimum, show `<4.0` for an attempted section; no answers shows `0.0`. No interpolation of unsupported low-band thresholds is performed.

Sources: [IDP Reading](https://ielts.idp.com/vietnam/results/scores), [IDP Listening](https://ielts.idp.com/vietnam/results/scores/listening), [IELTS scoring in detail](https://ielts.org/take-a-test/your-results/ielts-scoring-in-detail).

## VSTEP

The current practice format includes 35 Listening and 40 Reading questions. For each skill, calculate correct/total × 10 and round to the nearest 0.5; average the two skill marks and round to the nearest 0.5. Apply the level thresholds in Decision 729/QĐ-BGDĐT: below 4 = below level 3, 4–5.5 = level 3, 6–8 = level 4, 8.5–10 = level 5. The linear conversion and two-skill average are local practice estimates. Official certification assesses all four skills. Only apply this estimate when both expected sections are present and complete.

Source: [Decision 729/QĐ-BGDĐT (11 March 2015), reproduced by University of Foreign Language Studies, University of Danang](https://vstep.ufl.udn.vn/CDR/Dinhdang/2024/Dinh-dang-de-thi-danh-gia-nang-luc-su-dung-tieng-Anh-tu-bac-3-den-bac-5-theo-Khung-nang-luc-ngoai-ngu-6-bac-dung-cho-Viet-Nam--2024.12.33910).

## THPT

For a complete practice test use 10 × correct/total and display two decimal places. Each question has equal weight in this practice model.

## Practice resume

In-progress practice answer JSON may contain the reserved non-question key `__practice_checked_v1`, a JSON-encoded list of checked text question IDs. On resume only existing answered text questions are restored as checked; answered choice questions retain legacy auto-reveal behavior. The key is removed from the submitted answer snapshot. Older in-progress text answers without this marker remain editable. No schema migration is required.
