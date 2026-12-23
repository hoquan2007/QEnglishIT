# Tiến độ clone — QEnglishIT

Cập nhật: 24/12/2026 (rà soát và viết mới bài học; kiểm tra toàn bộ audio, English City, Đời sống hằng ngày)

## Rà soát và viết mới bài học, ngày 24/12/2026

- Đọc lại toàn bộ ngữ pháp, khóa học, luyện âm, động từ bất quy tắc, tài liệu, blog, bài đọc và bài nghe; sửa câu có hai đáp án đúng, quy tắc sai, bản dịch sai và lời khuyên thi trái quy định của ETS.
- Viết mới 273 bài đọc và 262 bài nghe từng được sinh từ khuôn mẫu; slug giữ nguyên, tiêu đề và nội dung mới. Mỗi gói bài được một lượt kiểm tra độc lập giải lại câu hỏi và soát bản dịch.
- 262 bài nghe mới có audio Kokoro ở đường dẫn `listening/<slug>-r2.mp3`, đã cho Whisper nghe lại; 4 bài nghe khác sửa câu và thu lại ở `-v2`.
- Ngữ pháp: 122 chủ điểm, web và repo khớp nhau (`content/grammar/batch-j.json` chứa hai chủ điểm trước đây chỉ có trên web).
- Chưa rà kỹ: đề thi (mới kiểm tra tự động), từ vựng, cụm từ, bài mẫu nói và viết, video ngắn.

## Kiểm tra toàn bộ audio, ngày 23/12/2026

Tải về 17.040 file đang chạy trên web và cho Whisper large-v3-turbo nghe lại từng file, so với chữ.

| Nhóm | Số file | Kết quả |
|---|---|---|
| Phát âm từ vựng | 15.966 | 14.708 đọc đúng; 1.258 nghe không ra từ, chủ yếu do bị cắt âm đầu |
| Nhóm nghe trong đề | 483 | đúng nội dung |
| Bài nghe | 547 | đúng nội dung |
| Luyện âm IPA | 44 | cả 44 file quá nhanh (khoảng 2 giây) và mất gần nửa số từ mẫu; bảng này chưa có trang nào dùng |

Đã sửa và bổ sung bằng Kokoro-82M bản đầy đủ trên GPU, file nào cũng nghe kiểm trước khi tải lên:
- Tạo lại các file từ vựng lỗi (và các file quá ngắn đáng ngờ) ở đường dẫn mới `-v2`; file cũ vẫn còn trong Storage.
- Thêm audio cho 4.252 mục từ và cụm từ chưa có: **12.244/12.244 mục có đủ giọng Mỹ và Anh**.
- Thêm audio cho 1.637 nhóm nghe: **1.841/1.841 nhóm nghe của đề đã xuất bản có audio thật** (17,6 giờ).
- 115/115 bài luyện âm có audio mới, nghỉ giữa các từ.
- 34 từ máy không phân biệt được, hầu hết là từ đồng âm (medal/metal, moor/more), được giữ theo bản nghe tốt nhất.
- 27.228 URL đều mở được. Storage khoảng 690 MB (gói miễn phí 1 GB).

Phần mã: `src/lib/tts.ts` chờ giọng đọc của trình duyệt nạp xong, ưu tiên giọng tự nhiên và đọc cả chữ A/B/C/D; `AudioBar` hiện tiến độ thật, đổi tốc độ không phát lại, file lỗi thì chuyển sang giọng trình duyệt.

Công cụ: `scripts/audio/` gồm `export-inventory`, `download-live`, `asr-check.py`, `plan-missing`, `synth-gpu.py`, `verify-new.py`, `retry-words`, `upload-clips`. Còn 3.883 nhóm nghe của đề nháp chưa có audio.

## English City và Đời sống hằng ngày

Xem `docs/ENGLISH_CITY.md`. Đã chơi thử tự động đủ 13 nhiệm vụ hội thoại, lái xe, taxi, ngày/đêm, điện thoại cảm ứng. Chưa kiểm tra: trò chuyện tự do bằng AI (máy này chưa có `ANTHROPIC_API_KEY`) và micro thật.

## Xuất bản 23 đề mới, ngày 04/12/2026

Chủ dự án duyệt trong chat và chọn phạm vi **23 đề**: Full045–062 và Mini026–030. Đề xuất bản trước, audio thật bổ sung sau.

Ghi nhận duyệt:
- Trước khi ghi, đã đối chiếu revision trên DB với `content/_reviews/<slug>.result.json`; 23/23 khớp.
- `content_qa.admin_sample_review` chuyển sang `pass`, detail ghi `approved`, `approved_by: project owner (chat approval)` và `publication_ready: true`.
- `tests.is_published=true`: 23/23.

Hai đề có `independent_answer_review=fail` từ lần review gần nhất của phiên khác. Trọng tài đã đọc lại và xác nhận đáp án đúng:
- Full049 Q131: đáp án "precisely" bổ nghĩa cho "state"; solver chọn "precise". Câu này nên được admin cân nhắc viết lại cho rõ hơn.
- Mini028 Q85: đáp án "must be verified" (bị động); solver chọn "verify".

Kiểm tra production:
- `/de-thi/toeic_full` hiện **20 đề đã xuất bản**: 18 đề mới cộng Test 01/02.
- `/de-thi/toeic_mini` hiện 6 đề.
- `/luyen-de-toeic/qe-full-053` mở được bài làm; Part 1 hiện mô tả ảnh, thanh audio dùng TTS trình duyệt khi chưa có `audio_url`. Console không có lỗi.

Media: chưa có ảnh Part 1, vì trên máy không có công cụ tạo ảnh, nên giao diện dùng `image_description`.

Audio Kokoro thật được tạo nền theo pipeline `scripts/audio` (precedent Full009/Mini023):
- Driver `scripts/audio/.cache/audio-20261204-tools/run-all.sh` chạy lần lượt Mini026–030 rồi Full045–062. Mỗi đề đi qua: TTS, verify local, upload thử, preflight live, upload thật và đọc lại.
- Đề nào xong thì có `audio-live-verified.json` trong `scripts/audio/.cache/<slug>-audio-20261204/`.
- **Mini026 xong lúc 02:01**: 30/30 track, 6.057.126 byte, nội dung khớp DB. Production phát MP3 thật từ Storage (g1.mp3, 11,5 giây).
- Tốc độ khoảng 75 giây mỗi track, nên các đề còn lại cần khoảng một ngày CPU. Nếu tiến trình dừng, chạy lại `run-all.sh` sẽ tiếp từ checkpoint.

## Seed nháp Full053–062 lên production, ngày 03/12/2026

PR #5 đã merge vào `main` (dc296e2) và Vercel deploy production thành công. `/luyen-de-toeic` và `/de-thi/toeic_full` hoạt động, console không có lỗi.

Quy trình seed:
- Chạy dry-run strict từng đề, 0 lỗi.
- Chạy `npm run seed -- tests --only qe-full-NNN --strict` cho 053…062.
- Integrity cho 0 fingerprint trùng.

Kết quả kiểm tra trên Supabase:
- Cả 10 đề đều có `is_published=false` và 200 câu mỗi đề; level và difficulty khớp spec.
- `toeic_full` có **62 đề**, trong đó 2 đề đã xuất bản. Toàn DB có 371 đề và 28.205 câu.
- `sync-reviews --only qe-full-053…062` ghi 10 review độc lập, đều pass 200/200. `content_qa` 20/20, phần lấy mẫu admin vẫn pending.

Việc còn lại trước khi xuất bản: audio, ảnh Part 1, admin duyệt mẫu và bật `is_published`.

## Soạn Full053–062, ngày 03/12/2026 (nháp cục bộ, chưa seed)

Đợt này soạn **10 đề Full (2.000 câu)** và hoàn tất chỉ tiêu **TOEIC Full 62/62**, gồm 2 đề legacy. Phân bổ difficulty đạt đúng plan: mức 2 có 20/20, mức 3 có 25/25, mức 4–5 có 15/15.

| Đề | Mục tiêu | Mean | Review mù |
|---|---|---|---|
| Full053 | 600 | 1,97 | 200/200 pass |
| Full054 | 550 | 1,91 | 200/200 pass |
| Full055 | 700 | 2,97 | 200/200 pass |
| Full056 | 750 | 3,12 | 200/200 pass |
| Full057 | 650 | 2,77 | 200/200 pass |
| Full058 | 850 | 3,88 | 200/200 pass |
| Full059 | 800 | 3,83 | 200/200 pass |
| Full060 | 900 (C1) | 4,70 | vòng 1 lệch Q135, Q173; sửa rồi vòng 2 pass 200/200 |
| Full061 | 850 | 3,91 | 200/200 pass |
| Full062 | 900 (C1) | 4,66 | 200/200 pass |

Mỗi đề do 4 agent Sonnet viết spec, build bằng `_full053…062-build.mjs`, validate strict 0 lỗi và không trùng fingerprint.

Sự cố khi build:
- Full053 thiếu 2 câu Part 2 nên đã bổ sung.
- Full061 Q134 và Q138 trùng option set với Full048 và Reading015 nên đã đổi distractor.
- Full062 có một lời giải P5 thiếu tiếng Việt nên đã bổ sung.

Full060 Q135 có bản tiếng Việt lệch với bản tiếng Anh (nhóm vận hành so với ngân hàng). Đã viết lại để chỉ "which" đúng. Log ở `content/_reviews/_history/full060-round1-20261203/`.

Câu nên để admin xem dù đã pass:
- Full054: Q82, coupon có ngày hết hạn nhưng audio không nêu ngày hiện tại.
- Full053: Q120.
- Full059: Q119, logic "Although" hơi lạ.
- Full060: Q169, tuyến báo cáo khi nêu tên cả CFO và chủ tịch ủy ban kiểm toán.
- Full061: Q13, "The wall faces north".

Hướng dẫn soạn đề bổ sung hai quy tắc:
- Câu chèn phải neo được từ cả hai phía của vị trí nhãn.
- Solver phải in chữ cái kèm nội dung đáp án để tránh ghi nhầm chữ cái.

`content:test` 88/88, `content:validate` 0 lỗi. `sync-reviews --dry-run` cho **349 pass, 10 fail**; các đề fail đều đã có ghi chú trọng tài ở các mục bên dưới. Audio, ảnh Part 1, admin duyệt và seed vẫn pending.

## Seed 10 bộ TOEIC SW nháp lên production, ngày 01/12/2026

- qe-sw-001..010 được nạp bằng `seed_sw_draft` qua Supabase MCP, mỗi bộ dùng một file SQL `content/_reports/sw-native-draft-seed-20261201-qe-sw-NNN.sql`.
- Kết quả kiểm tra:
  - Có 10 đề `toeic_sw`, tất cả `is_published=false`.
  - `revision` và `manifest_sha256` khớp với `content/tests/_specs/qe-sw-*.manifest.json`; DB tự kiểm tra hai giá trị này bằng SHA-256.
  - Evidence review khớp file: đối chiếu số lượng và md5 của các chuỗi lá. Riêng qe-sw-004 thiếu `findings` của `w08` do chép tay, đã bổ sung bằng một lệnh UPDATE có phạm vi hẹp.
  - Số đề ngoài SW không đổi.
  - Anon không thấy đề, task hay revision SW.
  - SW tests 14/14 đạt.
- Review: độc lập `pass` / `pass_with_notes`, admin vẫn `pending`.
- Để xuất bản còn cần: media gắn với revision (ảnh `.webp`, audio Q5–11 `.mp3`) và admin duyệt.

## Migration 0006 đã áp dụng lên production, ngày 30/11/2026

`0006_native_sw_exams` (bảng `sw_exam_revisions`, `sw_exam_reviews`, RLS `public read` mới cho `tests`/`speaking_tasks`/`writing_tasks`) đã chạy trên Supabase production (version 20261130174109). Chưa seed đề SW nào; số đề đã xuất bản không đổi (171/351).

## Rà soát toàn bộ nội dung chưa commit và seed, ngày 30/11/2026

8 agent biên tập độc lập đã rà soát, sau đó 9 agent sửa và các solver mù giải lại.
- **Sửa một lỗi hồi quy.** Bản sửa "What a/an" cục bộ (450-002/003/004 và `grammar/batch-f.json`) sinh ra câu "What a a long journey" vì stem đã có sẵn mạo từ. Đã khôi phục bản đã commit, vốn đúng.
- **13 đề mới** (Full045–052, Mini026–030) đã sửa các lỗi sau rồi seed dưới dạng **draft**:
  - Full045 Q145 (có 2 đáp án đúng) và Q124 (distractor "whom").
  - Full049 Q165 (stem thiếu ngày).
  - Full052 Q159, cùng 6 câu chèn câu khác: đưa về stem chuẩn TOEIC, phương án xếp theo thứ tự [1]–[4].
  - Chuẩn hóa chính tả Mỹ, sửa bản dịch phương án Part 5/6 và hơn 40 lỗi nhỏ.
  - Chưa có audio nghe và ảnh Part 1, nên **chưa xuất bản**.
- **Grammar đã xuất bản:** sửa 600-003 Q20 và Q29, 700-003 Q19 và Q39 (bỏ "will boil" vì cũng đúng), 700-004 Q25, 700-005 Q28. Ngân hàng `batch-b/c/d` sửa đồng bộ.
- **Review mù:** 349 đề có kết quả, 339 pass. 10 đề fail: 450-002, a2-012, b1-011, b1-015, c1-013, p5-013/016/017, Full049 Q131, Mini028 Q85. Trọng tài đã xác nhận đáp án tác giả đúng, phần lệch do solver; không ép pass. Đã sync `content_qa`.
- **Từ vựng:**
  - Viết lại ví dụ cho 393 phrasal verb (`words-phrases-phrasal-001/002`), thay câu mẫu kiểu "Learners practiced…".
  - Chuẩn hóa IPA cho 9.352 bản ghi: dấu nhấn đặt đầu âm tiết, ɹ→r, ɫ→l, ɐ→ə/ʌ. Sửa heteronym (present, produce, transfer, resume, buffet, lead).
  - Đã seed `words` và `collections`.
- **Vocab legacy:**
  - Đăng ký nguồn `llm-fallback` (IPA do mô hình sinh, cần người kiểm lại) trong `content_sources`, rồi seed `vocab`.
  - Sửa `seedCollections` (`scripts/seed.mjs`) cho các từ đã có trong DB: gửi đủ mọi cột, giá trị DB được ưu tiên. Bản cũ gửi dòng thiếu cột nên vi phạm NOT NULL `meaning_vi`, và có nguy cơ ghi NULL đè dữ liệu khi batch có tập khóa khác nhau.
  - Sau seed, số bản ghi có IPA và audio giữ nguyên.
  - Đẩy IPA UK đã chuẩn hóa cho 349 từ chỉ có trong legacy. US chỉ sửa heteronym: buffet, upgrade, produce, lead.
  - Chạy bộ chuẩn hóa IPA (59 test) trên toàn bảng `vocab_words`, cập nhật 731 dòng.
  - Kết quả DB: 0 ký hiệu ɹ/ɫ/ɐ, 0 dấu nhấn sai vị trí ở đầu từ, `ipa` = `ipa_us`.
- **Còn tồn:**
  - lessons-007/008 có câu trả lời mâu thuẫn hoặc hạn chót không được nêu, ngay trong lời thoại đã thu âm. Cần sửa transcript và thu lại audio.
  - Bản quyền: IPA UK lấy từ ipa-dict-uk (GPL-3.0) và kaikki (CC BY-SA), cần ghi công.
  - SW native vẫn chờ migration 0006. Q11 prep 45s cần đổi thành 15s; sw-catalog mới có 001–002.

## Kiểm định độc lập ngày 30/11/2026 (chỉ tệp cục bộ)

Rà soát toàn dự án: typecheck, `content:test` **88/88**, `content:validate` 0 lỗi, `build --webpack` pass. ESLint bỏ qua `**/.cache/**`, `.full-next-work/**`, `.sw-next-work/**` nên còn **0 lỗi, 3 cảnh báo** có sẵn.

Giải mù **87 đề chưa từng review** (44 grammar_test, 24 toeic_part, 16 vocab_test, qe-thpt-001, qe-thpt-mock-002, qe-thpt-010 đã cũ), tổng 3.540 câu, bằng 6 solver độc lập chỉ đọc blind pack.
- Vòng 1: 58/87 đề khớp hoàn toàn; 53 câu bất đồng. Bốn agent trọng tài xác định **0 đáp án sai** và sửa **14 câu mơ hồ**. Có một lỗi hệ thống: câu cảm thán dùng "What" mà thiếu "a/an" (450-002/003/004). Đã sửa cả ngân hàng `content/grammar/batch-a/b/c/f.json`. Các câu khác đã sửa: 600-003 #29, 700-001 #37, 700-003 #39, b2-011 #11, vocab a1-011 #50, a1-012 #22, a2-011 #42, c1-012 #34, p5-020 #28 (sửa hai lần).
- Vòng 2: 33 đề bị sửa hoặc trượt được solver mới giải lại; **20/33 pass**. p5-020 được sửa lại Q28 ("every remaining member"), giải vòng 3 và pass.
- Còn **12 đề trạng thái fail**: grammar 450-003, 600-003, 700-003, 700-004, 700-005, a2-012, b1-011, b1-015, c1-013 và p5-013, 016, 017. Mỗi đề lệch 1–3 câu. Trọng tài đã đọc từng câu và xác nhận đáp án tác giả đúng, phần lệch là lỗi của solver (ví dụ "What an long journey", "isn't it" cho "The train leaves"). Không chỉnh đáp án để ép pass, không giải lại để ép pass. Admin cần xem các câu này trước khi xuất bản.
- Tạo lại `result.json` cho 15 đề chỉ có answers: Full023/024/026–032, IELTS AR008, IELTS L003, Listening005, Reading010, VSTEP004/005. Cả 15 pass.
- `sync-reviews --dry-run`: **324 pass, 12 fail**. Hai đề legacy qe-test-01/02 chưa review.
- Lưu vết vòng 1, vòng 2 và log trọng tài tại `content/_reviews/_history/blind-batch-round1-20261130/`.

Chưa chạy seed hoặc sync thật. Migration 0006 vẫn chờ phê duyệt riêng. Media và admin vẫn pending.

### Soạn Full047–052 ngày 30/11/2026 (nháp cục bộ, chưa seed)

Đợt 2 soạn **6 đề Full (1.200 câu)**, chọn level để bù phân bổ trong plan, vốn thiếu nhiều đề mức 4–5:
| Đề | Mục tiêu | Difficulty mean | Review mù |
|---|---|---|---|
| Full047 | 850 | 3,95 | 200/200 pass (ghi chú Q164, Q184, Q187 cho admin) |
| Full048 | 850 | 3,97 | 200/200 pass |
| Full049 | 900 (C1) | 4,65 | 200/200 pass (ghi chú Q96, Q131, Q163/165, Q179) |
| Full050 | 750 | 3,01 | 200/200 pass |
| Full051 | 600 (B1) | 1,96 | 200/200 pass; sửa lỗi gõ Q155, build lại và review lại 200/200 |
| Full052 | 800 | 3,90 | fail 199/200 sau 3 vòng |

Chi tiết Full052:
- Vòng 1: lệch Q36, Q159, Q188, Q189, đều do solver; ở Q36 và Q189 báo cáo của solver khớp đáp án nhưng ghi nhầm chữ cái.
- Vòng 2: chỉ còn Q159. Đã làm rõ Q84 và viết lại câu chèn Q159.
- Vòng 3: vẫn Q159. Cả ba solver đều chọn [2], còn đáp án [3] đúng theo quy ước chèn tại vị trí nhãn. Cần admin quyết định có viết lại item hay không.
- Log ở `content/_reviews/_history/full052-*`.

Mỗi spec do 4 agent viết (P1-2+P5, P3, P4+P6, P7). Build script `_full047…052-build.mjs` sinh từ `_full044-build.mjs` theo level. Cả 6 đề validate strict 0 lỗi và 0 trùng fingerprint.

Sau đợt này: Full **52/62**, gồm 2 đề legacy. Phân bổ difficulty: mức 2 có 18/20, mức 3 có 22/25, mức 4–5 có 10/15. Còn thiếu 10 đề: 2 mức 2, 3 mức 3 và 5 mức 4–5. `sync-reviews --dry-run` cho **334 pass, 15 fail**. `content:test` 88/88, `content:validate` 0 lỗi.

### Soạn đề mới ngày 30/11/2026 (nháp cục bộ, chưa seed)

Soạn mới **Full045, Full046 (mục tiêu 850) và Mini026–030 (750)**, tổng **900 câu**. Agent viết spec trong `content/tests/_specs/_full045-*`, `_full046-*`, `_mini026…030-*`; build script tạo shard, blind pack và manifest. Cả 7 đề validate strict 0 lỗi và không trùng fingerprint. Một câu Full046 Q134 từng trùng với Reading015 nên đã đổi distractor.

Kết quả giải mù độc lập:
- **Pass 100%:** Full046 200/200, Mini026, 027, 028, 029 mỗi đề 100/100.
- **Full045:** vòng 1 khớp 198/200. Đã sửa Q28 (distractor P2 mơ hồ), Q133 (đổi đáp án sang "because", bỏ "even though") và Q146 (bỏ "provided that"), rồi build lại. Vòng 2 lệch Q20, Q21, Q124; trọng tài xác nhận đáp án đúng và solver vòng 1 đã trả lời đúng cả ba. Q146 vẫn được ghi chú về cách diễn đạt. Log ở `content/_reviews/_history/full045-round1-20261130/`.
- **Mini030:** khớp 99/100. Q84 ("instead of being processed") có đáp án đúng, solver chọn sai.
- Hai đề trên để ở trạng thái fail chờ admin, không giải lại để ép pass.

Sau đợt này: Full **46/62**, Mini **30/30**. Bản cục bộ có 345 đề và khoảng 25.005 câu. `content:test` 88/88, `content:validate` 0 lỗi. `sync-reviews --dry-run` cho **329 pass, 14 fail**. Audio, ảnh Part 1, admin và seed vẫn pending.

## Đối chiếu Supabase ngày 29/11/2026

Đã nạp nháp **TOEIC Full044, Mini023–025 và VSTEP013–015**. Kiểm định độc lập khớp **725/725** đáp án. Supabase trả **338 đề, 171 xuất bản và 24.105 câu**, với **24.105 fingerprint** khác nhau. Còn thiếu **895 câu** và **33 đề theo phân bổ**: Full **44/62**, Mini **25/30** và native Speaking & Writing **0/10**. VSTEP đạt **15/15**.

Đã tải thêm **460 MP3 cho 230 lemma** qua bốn lô, đủ hai giọng. Toàn bộ URL từ vựng, bản ghi media và checksum của tệp tải lại đều khớp. Độ phủ sau nạp là **7.992/10.641 bản ghi mỗi giọng**, còn thiếu **2.649 US** và **1.585 UK** đến ngưỡng. Biên bản `*-20261129-live-verified.json` nằm trong `content/_reports/`.

Lô `words-s1-gap-016-ranked.json` bổ sung sáu lemma có IPA US/UK, hai ví dụ song ngữ mỗi lemma và nguồn phát âm. Đã kiểm tra không trùng rồi nạp vào Supabase. Có **10.620 lemma headword** trong **10.641 bản ghi headword**. Sáu mức CEFR là ước tính theo rank của §6.1, danh sách nguồn `headwords.json` chưa được sửa.

Số liệu trong bảng là snapshot trước các lượt nạp trên. Tổng đề gồm cả đề nháp. Câu hỏi được đếm từ bảng `questions`.

| Hạng mục | Thực tế / chỉ tiêu | Kết quả |
|---|---:|---|
| Đề thi | 331 / 300 | 171 xuất bản, 160 nháp. Phân bổ theo loại còn thiếu. |
| Câu hỏi | 23.380 / 25.000 | Thiếu 1.620. QA tính lại fingerprint và xác nhận 0 thiếu, 0 trùng, 0 sai lệch. |
| TOEIC Full | 43 / 62 | Thiếu 19. Trong số đề mới, độ khó 2 có 17/20, độ khó 3 có 20/25, độ khó 4–5 có 4/15. Hai đề đã xuất bản là đề cũ. |
| TOEIC Mini | 22 / 30 | Thiếu 8. Cả 22 đề đủ 7 Part, 50 câu nghe và 50 câu đọc. |
| VSTEP | 12 / 15 | Thiếu 3. |
| TOEIC Speaking & Writing | 0 / 10 | 10 bộ và 190 task đã qua kiểm thử PGlite. Migration `0006` còn chờ phê duyệt production sau khi auto-review từ chối thay đổi RLS và tạo đối tượng bền vững. |
| Các loại đề còn lại | Listening 15/15, Reading 15/15, Part 90/70, THPT 25/25, IELTS Reading 15/15, IELTS Listening 15/15, Placement 5/5, Grammar 44/20, Vocabulary 30/20 | Đạt số lượng. Mỗi Part TOEIC có ít nhất 10 đề. |
| Từ vựng headword | 10.614 / 10.000 lemma | Đạt. Có 10.635 bản ghi headword, toàn bộ có IPA US và UK. 12.230 bản ghi từ vựng đều có nguồn và ít nhất hai ví dụ song ngữ khác nhau theo kiểm tra trường dữ liệu. |
| Audio từ vựng | US 7.762 / 10.635, UK 7.762 / 9.572 | URL khớp đối tượng trong Storage. Thiếu US 2.873 và UK 1.810 bản ghi đến ngưỡng. |
| Phrasal verbs / Idioms / Collocations / Expressions | 800/800, 500/500, 1.500/1.500, 400/400 | Đạt. |
| Ngữ pháp / Bài đọc | 120/120, 552/500 | Đạt. Mỗi chủ điểm đủ 10 bài tập và 10 quiz. Bài đọc đạt phân bổ A2–C1 và có 60 bài gắn nguồn VOA. |
| Bài nghe | 547 / 400 | Đạt. Tất cả khớp đối tượng MP3 và bản ghi media. Sáu tệp mẫu trả HTTP 200 và khớp SHA-256 với tệp cục bộ. |
| Âm IPA / Cặp tối thiểu / Động từ bất quy tắc | 44/44, 625/300, 200/200 | Đạt số lượng. 44 bài âm IPA có URL audio. |
| Speaking / Writing | 239/200, 150/150 | Đạt trong bảng bài tập độc lập. |
| Blog / Tài liệu / Khóa học | 100/100, 61/60, 12/12 | Đạt. |

Vẫn thiếu 40 đề theo phân bổ. Các bộ từ mở rộng mục 6.3 đã có đủ số bài và tổng số mục trong từng bộ, kể cả 30 ngày bổ sung của lộ trình 1.000 từ. Một lemma có thể xuất hiện trong nhiều bài cùng bộ theo plan.

Media trong đề thi còn thiếu. Ở snapshot ban đầu, TOEIC Full có 162/2.322 nhóm nghe gắn URL, IELTS Listening có 8/60. TOEIC Mini, TOEIC Listening và VSTEP chưa có URL audio cho các nhóm nghe được kiểm tra. Cả 600 nhóm TOEIC Part 1 chưa có URL ảnh. Sau snapshot, đã gắn và kiểm tra checksum **15/30 nhóm audio Mini023**. Cần hoàn thành media và phê duyệt xuất bản theo từng đề.

Danh sách nguồn `content/vocab/headwords.json` có 10.575 mục. Phân bổ hiện tại là A1 1.051, A2 1.241, B1 2.203, B2 2.799, C1 3.275 và 6 chưa gán CEFR. Phân bổ của tệp này còn lệch so với §6.1. Chỉ tiêu lemma và IPA trong bảng trên dùng dữ liệu đã nạp vào database.

Validator strict cho toàn bộ thư mục đề tại thời điểm đối chiếu có 0 lỗi. Bộ kiểm thử validator, QA và audio đạt 69/69. Lần chạy `content:test` đầy đủ có một kiểm thử so sánh snapshot ngân hàng đề bị lỗi khi các subagent đang cập nhật nội dung. QA database sau seed xác nhận cả bảy đề nháp có kiểm định độc lập đã đồng bộ, không có fingerprint thiếu, trùng hoặc sai lệch.

## Cập nhật 26/11/2026, 20:47 ICT — Full043, IELTS L015 và audio batch008

- Full043 revision `667dd93e3b1e9d1534997e4f2f5e2d2cbf52641a4fe6d4ff05e4a89ab2b31260`: đã phục hồi authoring input đúng SHA256 manifest và lưu bản hậu manifest riêng; blind 200/200, strict seed live và sync QA exit 0. Exact live readback PASS 103 nhóm/200 câu/3.845 trường.
- IELTS L015 revision `7a4a93a104cee1e68df6e5b6d33019050eba8d8cd28a526bdda8ecab8c59bb6a`: blind 40/40 sau sửa Q4, strict seed và sync QA exit 0; exact live readback PASS 4 nhóm/40 câu/705 trường. Hai đề đều independent pass, admin pending, draft; receipts `content/_reports/qe-full-043-live-verified.json` và `content/_reports/qe-ielts-l-015-live-verified.json`.
- Global database QA sau seed: **330 đề (171 published, 159 draft), 23.280 câu, 9.599 nhóm**; fingerprint thiếu/trùng/sai lệch 0. Thiếu 1.720 câu đến 25.000 và 41 đề theo phân bổ (Full 19, Mini 9, native SW 10, VSTEP 3). IELTS Listening 15/15, IELTS Academic Reading 15/15. Headword 10.614 lemma duy nhất/10.635 bản ghi; IPA US/UK đủ; 12.230 bản ghi vocab đủ nguồn và >=2 ví dụ song ngữ theo QA.
- Batch008 partial001–002: **64 MP3/32 lemma, 292.512 byte**, SHA256 lần lượt `c50d4d31425d5acd17685b2afcd205e8365be2c0ea232b68ddd566ef865a665f` và `78a3105e8cd4594b5fd1827c06ca35926d0ba08eb28ba5192d68312e69a779c5`. Local hash/size/decode/voice, preflight không xung đột, upload và exact live checksum/metadata/owner URL PASS. Receipts `content/_reports/words-missing-008-partial-001-live-verified.json` và `...002-live-verified.json`. Global QA trước partial002: 7.554/10.635 mỗi giọng; cộng 16 owner đã đối chiếu live, 7.570/10.635 mỗi giọng (US thiếu 3.065, UK thiếu 2.002 đến ngưỡng 90%). Generator 77041 còn chạy, 96/1.200 file đã sinh ở lần poll.
- Mini022 blind pack revision `d2e75ab0eb500b68f8048009021356f41512714583c80c6e1405cbc55eaeea1f` đã có; giao Mendel giải độc lập sau khi soạn VSTEP013 rồi soạn Full044. Giao Ptolemy giải độc lập VSTEP013 sau khi Mini022 hoàn tất và soạn Mini023. Native SW schema live (migration chưa được duyệt), strict local, canonical CEFR, media/admin còn pending. Goal active.
## Cập nhật 26/11/2026, 20:36 ICT — VSTEP012, Full043 và audio batch008

- VSTEP012 revision `341100e16cc51f6883e8ffaf3ea818f1efbe57264533fff8723aebe55e8da6b6`: strict seed live và sync QA exit 0; exact live readback PASS 18 nhóm/75 câu, 1.342 trường khớp, fingerprint chính xác, independent pass, admin pending, draft. Receipt `content/_reports/qe-vstep-012-live-verified.json`.
- Global database QA sau seed: **328 đề, 23.040 câu, 9.492 nhóm**; fingerprint thiếu/trùng/sai lệch 0. Thiếu 1.960 câu đến 25.000 và 43 đề theo phân bổ (Full 20, Mini 9, native SW 10, VSTEP 3, IELTS Listening 1). Audio URL 7.538/10.635 mỗi giọng; US thiếu 3.097, UK thiếu 2.034 đến ngưỡng 90%.
- Batch008: đã đọc live 12.230 bản ghi từ vựng, chọn 600 lemma owner duy nhất chưa có cả hai URL, chưa xuất hiện trong input/cache trước; 3.073 lemma hợp lệ trước khi chọn. Input SHA256 `e16566c76b88e308414c55ccce19f21ae81efe23308b235fc53d899abbaa93ec`; receipt `content/_reports/words-missing-008-input-preflight.json`. Kokoro generator session 77041 còn chạy tại lần poll; 1.200 MP3 dự kiến, chưa tính vào coverage live.
- Full043 revision `667dd93e3b1e9d1534997e4f2f5e2d2cbf52641a4fe6d4ff05e4a89ab2b31260`: Mendel blind 200/200, đối chiếu pack, revision và hai shard khớp; 0 thiếu/0 bất đồng, ghi chú Q163 và độ khó distractor. Một authoring input `_full043-p7a.txt` có hash khác manifest sau khi tạo shard (expected `82c6cd0f2db63571d74fc8a5264af402319c9ff5470175c53da1c85929433698`, actual `5ee8b6ca33cdde1b9155e1d285b3993a3f624ce123979e77812ca3f69d8494e1`); đã giao Ptolemy đối chiếu provenance trước khi seed. Ptolemy được giao review IELTS L015 revision mới và soạn Mini022; Mendel được giao VSTEP013. Native SW schema live, strict local, canonical CEFR, media/admin vẫn pending. Goal active.

## Cập nhật 26/11/2026, 20:30 ICT — Full040–042, VSTEP011 và hoàn tất audio batch007

- Full040–042: strict seed live exit 0, 600 câu mới ở trạng thái draft, QA sync 6/6. VSTEP011 revision `4f16436d54863177eea433f9fe8083d0d0a7b6ce35b3566c487f31c4992f2b40`: blind 75/75, strict seed exit 0, 18 nhóm/75 câu, QA sync 2/2, independent pass/admin pending. Exact live readback cả bốn đề PASS: 327 nhóm, 675 câu, 12.893 trường khớp, revision QA đúng, cả bốn draft/admin pending. Receipts `content/_reports/qe-full-040-live-verified.json`, `qe-full-041-live-verified.json`, `qe-full-042-live-verified.json`, `qe-vstep-011-live-verified.json`.
- Global QA 20:26 exit 0, snapshot `content/_reports/live-qa-20261126-2026.txt`: **327 đề (171 published, 156 draft), 22.965 câu, 9.474 nhóm**; fingerprint thiếu/trùng/sai lệch 0. Còn thiếu 2.035 câu và 44 đề theo phân bổ (Full 20, Mini 9, native SW 10, VSTEP 4, IELTS Listening 1). Headword 10.614 lemma duy nhất/10.635 bản ghi; IPA US/UK và >=2 ví dụ song ngữ/nguồn đầy đủ theo QA. Audio URL tại snapshot 7.322/10.635 mỗi giọng.
- Batch007 partial011–013: 448 MP3/224 lemma, 2.332.992 byte, SHA256 lần lượt `93de6eabc678c91fda8dd1bc63589fc47ae66d19d7aaebbcc51a94191e41f890`, `d51c9a2369a9f33727a24f213f6f6692d106dcdf70b90df4373ab036a823b23d`, `b51b8b3865a2246dbffeef5db6a2abb36a20c7706b7d8a816e4a71897563b471`. Local full verification/hash, preflight sạch, upload và exact live checksum/metadata/owner URL PASS; receipts `content/_reports/words-missing-007-partial-011-live-verified.json` đến `...013-live-verified.json`. Batch007 đạt 768/1.200 MP3 verified live. Cộng 224 owner được xác minh sau snapshot, audio URL mỗi giọng 7.322/10.635 (US thiếu 3.313, UK thiếu 2.250 đến ngưỡng 90%).
- Partial014: 432 MP3/216 lemma, 2.185.920 byte, SHA256 `f0315e0db5ec7532da431f4e7f6d8aae125835edf827f574062958e6dd19026d`; preflight, upload, exact live hash/metadata/owner URL PASS. Đối chiếu đủ 14 receipts với manifest gốc: **batch007 hoàn tất 1.200/1.200 MP3, 600 lemma, 6.014.880 byte**, manifest SHA256 `1c967cc6ae7cfbf80c8dbc348bf6d75a31666dcab62770b3d13511280d249a14`. Receipt tổng `content/_reports/words-missing-007-complete-live-verified.json`. Cộng 216 owner exact verified sau snapshot 20:26, coverage 7.538/10.635 mỗi giọng; US thiếu 3.097 và UK thiếu 2.034 đến ngưỡng 90%.
- IELTS L015 revision `2dfe5a234abc7f6562af60fa53c4b6495fcedef93552b20b45e06667bb9d3ed9` blind 40/40, 0 bất đồng, ghi chú Q4 dùng Weekday cho Saturday và biến thể rubric; đã giao Mendel chỉnh tiếp, chưa seed. VSTEP012 revision `341100e16cc51f6883e8ffaf3ea818f1efbe57264533fff8723aebe55e8da6b6` đang được Mendel review; Full043 do Ptolemy biên soạn có blind pack revision `667dd93e3b1e9d1534997e4f2f5e2d2cbf52641a4fe6d4ff05e4a89ab2b31260`, đã giao Mendel review độc lập sau các việc trước. Tạo agent mới bị lỗi giới hạn số thread. Native SW schema live, canonical CEFR, strict local, media/admin và các chỉ tiêu thiếu vẫn pending. Goal active.

## Cập nhật 26/11/2026, 16:48 ICT — Full041–042 và audio batch007

- Full041 revision `a139564ec96f4303ac8623d6949947f7c68a3e6d1f78a2815e9c04d1d5cf8fd2`, Full042 revision `853d2347ee516978b3de445e055e535a25c0ef62a180784e6c4e6697ad816d02`: đối chiếu SHA256 tất cả shard, blind pack tái tạo khớp tuyệt đối; chấm 200/200 mỗi đề, không thiếu hoặc bất đồng. Full041 có lần giải độc lập thứ hai 200/200, cùng revision và SHA256 blind pack. Đã ghi kết quả lần hai, chuẩn hóa hai file `*.answers.json` để sync QA và cập nhật manifest. Strict seed dry-run và sync review dry-run đều exit 0; admin, media, preflight và seed live vẫn pending. Full041 có ghi chú về cách diễn đạt Q73, cần admin xem lại.
- Generator batch007 session 31677 exit 0: **1.200/1.200 MP3, 600 lemma, 6.014.880 byte**, SHA256 manifest `1c967cc6ae7cfbf80c8dbc348bf6d75a31666dcab62770b3d13511280d249a14`. Đã kiểm tra hash, size, provenance, FFprobe và giải mã FFmpeg đủ 1.200/1.200 file. Receipts `content/_reports/words-missing-007-complete-local-integrity.json` và `content/_reports/words-missing-007-complete-local-verified.json`. Đối chiếu 10 receipt live cũ xác nhận 320 asset khớp manifest; 880 file còn chờ kiểm tra/nạp live.
- Strict toàn bộ local 16:32: 326 đề/22.890 câu, 4.816 lỗi (2.464 IPA, 1.503 lemma, 377 duplicate_word, 253 source_missing, 191 examples_min, 28 audio_missing), 1 cảnh báo. Đây là kiểm tra file local, khác với QA live. Báo cáo `content/_reports/local-strict-20261126-1632.md`. Phân bổ phrase local: 1.500 collocations, 800 phrasal verbs, 500 idioms, 400 expressions, đạt mục tiêu trong plan.
- Global QA 16:32 gặp `content_sources count: TypeError: fetch failed` sau 3 retry; chạy lại chỉ đọc ngoài sandbox session 34904 **exit 0**, snapshot `content/_reports/live-qa-20261126-1648.txt`: 323 đề (171 published, 152 draft), 22.290 câu, 9.147 nhóm; 10.614 lemma headword duy nhất/10.635 bản ghi, 12.230 vocab; IPA hai giọng, ví dụ song ngữ và nguồn đủ theo phạm vi QA. Audio URL mỗi giọng 7.098/10.635, còn thiếu US 3.537 và UK 2.474 đến ngưỡng 90%. Fingerprint thiếu/trùng/sai lệch 0. Thiếu 48 đề theo phân bổ (Full 23, Mini 9, native SW 10, VSTEP 5, IELTS L 1) và 2.710 câu; chưa tính Full040–042 vào DB. Native SW schema vẫn chưa có live. Volta được giao VSTEP011; lượt tạo agent IELTS L015 bị giới hạn số thread. Goal active.

## Cập nhật 26/11/2026, 15:46 ICT — Full040 và đối chiếu audio batch007

- Full040 revision `3489ef46fa5034d647cbfc23f1f14288ebb6f9b8a1cd99893921bb6c10d6395f`: đối chiếu SHA256 hai shard và blind pack với manifest, tái tạo blind pack từ dữ liệu hiện hành, chấm độc lập **200/200**, 0 thiếu, 0 bất đồng. Q118 đáp án A (`consequently`) phù hợp quan hệ kết quả; D đòi hỏi giả định tương phản không được nêu. Kết quả `content/_reviews/qe-full-040.result.json`. Admin, media và live preflight/seed còn pending.
- Batch007 partial001–010: tổng **320/1.200 MP3 đã verified live**, 320 path duy nhất, 160 lemma; 10 receipts đều xác nhận asset và owner URL khớp. Generator session 31677 báo **672/1.200 file đã sinh**, còn chạy. Số file sinh chưa được tính vào số live verified.
- Global live QA session 5794 exit 1 sau ba lần retry `content_sources count: TypeError: fetch failed`; snapshot global thành công gần nhất vẫn là 14:40 ICT. `content:test` session 52217 còn chạy, đã pass kiểm tra capacity. Chưa có số liệu global mới.
- Đã giao Hume tiếp tục Full042 từ 70/200 và Chandrasekhar giải độc lập Full041 revision `a139564ec96f4303ac8623d6949947f7c68a3e6d1f78a2815e9c04d1d5cf8fd2`. Goal active.

## Cập nhật 26/11/2026, 14:40 ICT — Mini021 và audio partial008–009

- Mini021 revision `85121ffaa12766a4b399423d4f072fab778313219db0fc1cf3189d37bce20c57`: blind review 100/100; ghi chú nhẹ Q95 đã đối chiếu nội dung và pack cùng revision, đáp án duy nhất B, Friday after 11 a.m. Strict dry-run/seed exit 0, sync 2/2, exact live readback 61 nhóm/100 câu/1.660 trường. Receipt `content/_reports/qe-mini-reading-021-live-verified.json`; draft/admin pending. Mini đạt 21/30.
- Batch007 partial008–009: 64 MP3/32 lemma, 288.192 byte, SHA256 lần lượt `ebd93d74323d80b71efc151fc4f523e1a6789f9e341351cff766cae861a210bc`, `00218f438976132f5c7ea8c09fda7987408cdca96ae8ab633a07a0e3dc851e23`. Local decode/provenance, preflight, upload, exact live checksum/metadata/owner URL PASS. Receipts `content/_reports/words-missing-007-partial-008-live-verified.json` và `...009-live-verified.json`. Tổng batch007 288/1.200 MP3 verified live. Hai generator còn hoạt động tại lần poll, Full010 manifest 39/54 ở lần đọc mới nhất.
- Global QA exit 0, snapshot `content/_reports/live-qa-20261126-1440.txt`: 323 đề (171 published, 152 draft), 22.290 câu, 9.147 nhóm, 10.614 headword lemma duy nhất/10.635 bản ghi, 12.230 vocab. Thiếu 48 đề theo phân bổ (Full 23, Mini 9, native SW 10, VSTEP 5, IELTS L 1) và 2.710 câu. Audio URL mỗi giọng 7.082/10.635; thiếu US 3.553 và UK 2.490 đến ngưỡng 90%. IPA headword, ví dụ, nguồn đủ; fingerprint thiếu/trùng/sai lệch đều 0.
- Gap016 có 10 candidate nghiên cứu, chưa seed; 2 có IPA mở đủ hai giọng, 8 cần thêm bằng chứng IPA. Đã giao Peirce rà soát theo CEFR-J trước, fallback rank đúng §6.1 và kiểm tra specialist; không tính cấp độ survey-only vào phân bổ theo plan. Hilbert đã nhận review Full040 revision mới. Native SW schema, CEFR, media/admin và chỉ tiêu thiếu vẫn pending. Goal active.

## Cập nhật 26/11/2026, 14:30 ICT — Mini020 và audio partial007

- Mini020 revision `cd7eba914896fa701b66a92b4894a5a54b7db00fa6a7b5d2d9637cfdb4c3510c`: blind review revision mới 100/100, đã xử lý Q20 và distractor Q76/81/85. Strict dry-run/seed exit 0, sync 2/2, exact live readback 61 nhóm/100 câu/1.660 trường. Receipt `content/_reports/qe-mini-reading-020-live-verified.json`; draft/admin pending. Mini đạt 20/30.
- Batch007 partial007: 32 MP3/16 lemma, 132.576 byte, SHA256 `78b2afab9f2b4ba50ae377be1b58f24bf1b52ea96f0e2605015e4a3ef4bd0d45`; exact live checksum/metadata/owner URL PASS. Receipt `content/_reports/words-missing-007-partial-007-live-verified.json`. Batch007 224/1.200 MP3 verified live; generator batch007 và Full010 còn chạy khi poll.
- Global QA exit 0, snapshot `content/_reports/live-qa-20261126-1430.txt`: 322 đề (171 published, 151 draft), 22.190 câu, 9.086 nhóm, 10.614 headword lemma duy nhất/10.635 bản ghi, 12.230 vocab. Thiếu 49 đề theo phân bổ (Full 23, Mini 10, native SW 10, VSTEP 5, IELTS L 1) và 2.810 câu. Audio URL mỗi giọng 7.050/10.635; thiếu US 3.585 và UK 2.522 đến ngưỡng 90%. IPA, ví dụ, nguồn đầy đủ theo phạm vi QA; fingerprint thiếu/trùng/sai lệch đều 0.
- Đã giao Hilbert blind review Mini021. Full040 cần kiểm định revision sửa các điểm Q18/Q154/Q179. Native SW schema, canonical CEFR, media/admin và các mục tiêu thiếu vẫn pending. Goal active.

## Cập nhật 26/11/2026, 14:24 ICT — IELTS AR015/L014 và audio partial006

- IELTS AR015 revision `8e8793153b60684bb65c7adfad4ad27dec5695335e1d3d644d59d43f4398d43d` và L014 revision `204e20a032cade71ccd5fd1037ffc207744626fc329e015f16748dcecfa1b6e0`: blind review 40/40 mỗi đề; đối chiếu tất cả biến thể trong ghi chú với rubric. Strict dry-run/seed exit 0; sync 4/4; exact live readback 7 nhóm, 80 câu, 1.056 trường; draft/admin/media pending theo loại. Receipts `content/_reports/qe-ielts-ar-015-live-verified.json` và `qe-ielts-l-014-live-verified.json`. IELTS AR đạt 15/15; IELTS L đạt 14/15.
- Audio batch007 partial006: 32 MP3/16 lemma, 149.280 byte, SHA256 `ed174ca668d3b1b99d8aa8b3f3fbdbbc5d4631713ce9b414ca239b6303ff97c0`; local decode/provenance, preflight, upload, exact live checksum/metadata/owner URL PASS. Receipt `content/_reports/words-missing-007-partial-006-live-verified.json`. Batch007 đạt 192/1.200 MP3 verified.
- Global QA exit 0, snapshot `content/_reports/live-qa-20261126-1424.txt`: 321 đề (171 published, 150 draft), 22.090 câu, 9.025 nhóm, 10.614 lemma headword duy nhất/10.635 bản ghi. Thiếu 50 đề theo phân bổ (Full 23, Mini 11, native SW 10, VSTEP 5, IELTS L 1) và 2.910 câu. Audio URL mỗi giọng 7.034/10.635; thiếu US 3.601 và UK 2.538 đến 90%. Fingerprint thiếu/trùng/sai lệch đều 0.
- Mini020 blind 100/100; giao Boyle sửa Q20 và tăng chất lượng distractor Q76/81/85 trước review revision mới. Native SW schema, canonical CEFR, media/admin và các chỉ tiêu thiếu vẫn pending. Goal active.

## Cập nhật 26/11/2026, 14:19 ICT — audio partial004–005 và kiểm tra database

- Batch007 partial004 và partial005: 64 MP3/32 lemma, 296.688 byte. Manifest SHA256 lần lượt `01d4645a45aa4996d97cb09d4f52e99b43f2a4265006402592f6171c6cd3693d` và `32916fbcfff26d82410f8cbb4922e1b7f027dec032ecb6b3728eb753d07879c5`. Local decode/provenance, live preflight, upload và exact live checksum/metadata/owner URL PASS. Receipts `content/_reports/words-missing-007-partial-004-live-verified.json` và `...005-live-verified.json`. Tổng batch007 160/1.200 MP3 verified live. Hai generator batch007 và Full010 vẫn chạy khi poll.
- Global QA exit 0, snapshot `content/_reports/live-qa-20261126-1417.txt`: 319 đề (171 published, 148 draft), 22.010 câu, 9.018 nhóm, 10.614 headword lemma duy nhất/10.635 bản ghi, 12.230 vocab. Thiếu 52 đề theo phân bổ (Full 23, Mini 11, native SW 10, VSTEP 5, AR 1, IELTS L 2) và 2.990 câu. Audio URL mỗi giọng 7.002/10.635 tại snapshot; cộng 16 owner exact verified từ partial005 thành 7.018/10.635, thiếu US 3.617 và UK 2.554 đến 90%. IPA headword, nguồn, >=2 ví dụ song ngữ đầy đủ; fingerprint thiếu/trùng/sai lệch đều 0.
- Mini020 đã có blind pack, giao Hilbert review sau AR015 và L014. Canonical CEFR, native SW schema, media/admin và các mục tiêu thiếu vẫn pending. Goal active.

## Cập nhật 26/11/2026, 14:12 ICT — IELTS L013, Gap015, audio partial003

- IELTS Listening013 revision 5270ce12a4aec2e439ec9c3577855fe4b34b95558c720f1506fa828555fd6841: blind 40/40; đã đối chiếu tất cả biến thể ở 2 ghi chú với rubric. Strict dry-run/seed exit 0, QA sync 2/2 và exact live readback 4 nhóm/40 câu/535 trường; draft/admin/media pending. Receipt content/_reports/qe-ielts-l-013-live-verified.json. AR015 blind 40/40, Q9 và Q12 cần xử lý biến thể rubric, đã giao Bohr chỉnh và chuẩn bị blind revision mới.
- Gap015: 3 headword CEFR-J exact POS/level (B1 1, B2 2), 6 ví dụ song ngữ, IPA US/UK đầy đủ; strict dry-run/seed exit 0, live preflight sạch, exact live 57 trường, SHA256 c1e7c2a1ccd7e27cd668382b8d4c1746a702c1ea2b4fe63210c37284770baf7e. Receipt content/_reports/s1-gap-015-live-verified.json. Human review và audio pending; còn thiếu phân bổ canonical CEFR, đã giao Peirce tiếp tục nghiên cứu.
- Batch007 partial003: 32 MP3/16 lemma, 158.784 byte, SHA256 cb83836ab79a7836db35315062cd6195fe3f1f57eea957db483bd60a7bb8b12f; local decode/provenance, preflight, upload, exact live checksum/metadata/owner URL PASS. Receipt content/_reports/words-missing-007-partial-003-live-verified.json. Batch007 đạt 96/1.200 MP3 verified. Hai generator batch007 và Full010 vẫn chạy khi poll.
- Global QA exit 0, snapshot content/_reports/live-qa-20261126-1412.txt: 319 đề (171 published, 148 draft), 22.010 câu, 9.018 nhóm; 10.614 headword lemma duy nhất/10.635 bản ghi, 12.230 vocab. Thiếu 52 đề theo phân bổ (Full 23, Mini 11, native SW 10, VSTEP 5, AR 1, IELTS L 2) và 2.990 câu. Audio URL mỗi giọng 6.986/10.635, thiếu US 3.649 và UK 2.586 đến 90%. IPA headword đầy đủ, nguồn và >=2 ví dụ song ngữ đầy đủ, fingerprint thiếu/trùng/sai lệch đều 0. Native SW schema, canonical CEFR, media/admin và các mục tiêu thiếu vẫn pending. Goal active.

## Cập nhật 26/11/2026, 14:06 ICT — Gap014 và audio batch007 partial002

- Gap014: 6 headword, 12 ví dụ song ngữ, IPA US/UK đầy đủ. Strict dry-run/seed exit 0; live preflight không collision và thiếu nguồn; exact live readback 6 lemma/120 trường, reviewed=false, SHA256 ab542e23e222c4d0dff5467300dc2bb0db8c1418532eb8cb4cc173f844df13ce. Receipt content/_reports/s1-gap-014-live-verified.json. C1 Octanove là nguồn bổ sung, CEFR basis rank-estimate; không tính đạt phân bổ canonical CEFR-J. Đã giao Peirce tiếp tục Gap015.
- Batch007 partial002: 32 MP3/16 lemma, 147.696 byte, SHA256 a6dcb45afa602e45338527bdffdcc11b1e3b098826213da3d466c0b7205cea3e; local decode/provenance, preflight, upload và exact live checksum/metadata/owner URL PASS. Receipt content/_reports/words-missing-007-partial-002-live-verified.json. Tổng batch007 64/1.200 MP3 verified. Batch007 và Full010 TTS đều còn chạy khi poll.
- Global QA exit 0, snapshot content/_reports/live-qa-20261126-1406.txt: 318 đề (171 published, 147 draft), 21.970 câu, 9.014 nhóm; 10.611 headword lemma duy nhất/10.632 bản ghi, 12.227 vocab. Thiếu 53 đề theo phân bổ và 3.030 câu. Audio URL mỗi giọng 6.970/10.632; thiếu US 3.662 và UK 2.599 đến ngưỡng 90%. IPA headword đầy đủ; toàn bộ vocab có nguồn và >=2 ví dụ song ngữ; fingerprint thiếu/trùng/sai lệch đều 0.
- Hilbert đã nhận blind review revision mới IELTS AR015 và IELTS L013. Native SW schema, canonical CEFR, media/admin và các mục tiêu thiếu vẫn pending. Goal active.

## Cập nhật 26/11/2026, 14:00 ICT — Full039, Mini019 và audio batch007

- Full039 revision 12effccc0e61bae4bba5c626a263394b5d4563386dd853881ef7b096ef59a6ab và Mini019 revision da224e150b1e755b46f884140f6a266e51f46a0ea13f6ead678921a43d9b5810: blind 200/200 và 100/100, không ghi chú. Strict seed/sync exit 0, exact live readback 164 nhóm/300 câu/4.499 trường, cả hai draft/admin pending. Receipts content/_reports/qe-full-039-live-verified.json, qe-mini-reading-019-live-verified.json.
- Global QA exit 0, snapshot content/_reports/live-qa-20261126-1359.txt: 318 đề (171 published, 147 draft), 21.970 câu, 9.014 nhóm, 10.605 lemma headword duy nhất/10.626 bản ghi, 12.221 vocab. Đạt tổng 317; thiếu 53 đề theo phân bổ (Full 23, Mini 11, native SW 10, VSTEP 5, AR 1, IELTS L 3) và 3.030 câu. Fingerprint thiếu/trùng/sai lệch đều 0.
- Batch007 partial001: 32 MP3/16 lemma, 156.192 byte, manifest SHA256 5b881b12a359bfc914602d0f715dbe962ef1a0b1a1fe7cba53335b0c13feae99. Local decode, preflight, upload và exact live checksum/metadata/owner URL PASS. Receipt content/_reports/words-missing-007-partial-001-live-verified.json. Từ snapshot 13:59 cộng 16 owner đã xác minh, coverage 6.954/10.626 mỗi giọng; thiếu US 3.672 và UK 2.610 đến 90%. Batch007 32/1.200 verified.
- Đã nhắc Bohr sửa AR015 và Peirce hoàn tất Gap014; Full010 audio và batch007 generator đang chạy. Native SW schema live, canonical CEFR, media/admin và các chỉ tiêu thiếu vẫn pending. Goal active.

## Cập nhật 26/11/2026, 13:55 ICT — IELTS L012, Mini018 và hoàn tất audio batch006

- IELTS L012 revision fdd55f0b3cc4093ce3552bf8ea5f723c603e3356481df6bb39ca1a44988e895c: blind 40/40; hai ghi chú về biến thể đã có rubric. Mini018 revision 62aa13e7a4ffa1d41f407efc08a83d06b1891a1ffc9cf9c4f291c5a7f14109ca: blind 100/100, không ghi chú. Strict seed và sync PASS, exact live readback tổng 65 nhóm/140 câu/2.195 trường. Cả hai draft/admin pending; receipts content/_reports/qe-ielts-l-012-live-verified.json và qe-mini-reading-018-live-verified.json.
- Audio batch006: partial026 32 MP3/16 lemma (138.480 byte); partial027 14 MP3/7 lemma (59.478 byte); local decode/provenance, preflight, upload và exact live checksum/metadata/owner URL PASS. Batch006 đủ 1.200/1.200 MP3 verified live, 600 lemma; generator exit 0 sau resume. Batch007 600 lemma/1.200 MP3 đã chạy generator, chưa tính số chưa xác minh.
- Global QA exit 0, snapshot content/_reports/live-qa-20261126-1355.txt: 316 đề (171 published, 145 draft), 21.670 câu, 8.850 nhóm, 10.605 lemma headword duy nhất/10.626 bản ghi, 12.221 vocab. Thiếu 1 đề theo tổng 317, 55 theo phân bổ loại và 3.330 câu; fingerprint thiếu/trùng/sai lệch đều 0. Audio URL US/UK 6.938/10.626 mỗi giọng, thiếu US 3.688 và UK 2.626 đến ngưỡng 90%.
- Full039 200/200 và Mini019 100/100 blind review không ghi chú, strict dry-run 0 lỗi, seed/verify đang chạy. Full010 audio generator chưa xong. Native SW schema live, canonical CEFR, media/admin và các chỉ tiêu thiếu vẫn pending. Goal active.

## Cập nhật 26/11/2026, 13:49 ICT — Full038 và audio

- Full038 revision 6bf40c1bb13bf3d2a77653582a4a1ae653243a2f344a8cda9606b3e973a1dfcc: Q88 đã sửa, blind review mới 200/200 không ghi chú. Strict seed exit 0, QA sync 2/2, exact live readback 103 nhóm/200 câu/2.839 trường, draft/admin pending. Receipt content/_reports/qe-full-038-live-verified.json.
- Global QA exit 0, snapshot content/_reports/live-qa-20261126-1347.txt: 314 đề (171 published, 143 draft), 21.530 câu, 8.785 nhóm, 10.605 headword lemma duy nhất/10.626 bản ghi, 12.221 vocab. Thiếu 3 đề theo tổng 317, 57 theo phân bổ loại và 3.470 câu. Fingerprint thiếu/trùng/sai lệch đều 0.
- Words-missing-006 partial025: 34 MP3/17 lemma, 161.850 byte, SHA256 997f525780c684bac650f669e7ba9dda208b01ffa615f98c15b69675a72862cc. Local decode/provenance, preflight không collision, upload và exact live checksum/metadata/owner URL PASS. Receipt content/_reports/words-missing-006-partial-025-live-verified.json. Batch 1.154/1.200 MP3 verified live.
- IELTS L012 blind 40/40, tất cả biến thể trong ghi chú được xác nhận có rubric. Strict dry-run 0 lỗi, chờ exact live readback. Mini018 revised pack chuyển Hilbert review. Native SW schema live, canonical CEFR, media/admin và các chỉ tiêu thiếu vẫn pending. Goal active.

## Cập nhật 26/11/2026, 13:40 ICT — Full037, Listening014–015, VSTEP010, Mini017, IELTS L011, Gap013 và audio

- Full037 (revision `0a84dc4be794c7f1913db43d64d8e4f486a72af6a70034c7fecedad6ecdf2ca2`) và Listening014 (`6a33a83a323ca1fbc98941087760eb0b63519637547f2126b1d8fe53cff0284c`) đã blind review 200/200 và 100/100, không ghi chú; strict seed exit 0, sync 4/4, exact live readback 157 nhóm/300 câu/4.342 trường. VSTEP010 (`3465a5b613ae413b25c325831232d2000923d48f7a13b38e078394e1231f1e50`) 75/75, không ghi chú; strict seed exit 0, sync 2/2, exact readback 18 nhóm/75 câu/1.016 trường.
- Listening015 (`792fa6d039a3971bd6842d0230494c03495b864da55eb4fc0c12d477a82f0ecc`) và Mini Reading017 (`dc828169a438c6b949b8ac692145cd06ba5e8d84695f364d879768c5e7b2ee84`) re-review 100/100 mỗi đề, không ghi chú. IELTS L011 (`72e65c14566d45aef3c02f1186d6ec87e7644044dc7688b40cc9d6c66dcadf39`) 40/40; kiểm tra trực tiếp rubric đã bao phủ tất cả biến thể/case và Q15 đã sửa. Strict dry-run/seed cả ba exit 0, sync 6/6, exact live readback 119 nhóm/240 câu/3.698 trường. Sáu đề trên đều draft, admin/media pending theo loại; receipts `content/_reports/qe-*-live-verified.json` theo slug. TOEIC Listening và Reading đều đạt 15/15.
- Gap013: 11 headword (A2 1/B2 10), 22 ví dụ song ngữ, 22 quan sát IPA US/UK có nguồn; SHA256 `173c533cb436d86eb707aa49964ac3f0389328f95fa7f25650533f0ec799e15b`. Strict seed exit 0, preflight không collision/thiếu nguồn, exact live readback 220 trường, reviewed=false, chưa audio. Receipt `content/_reports/s1-gap-013-live-verified.json`; resolution còn 540 candidate chính xác (534 sau chuẩn hóa), supplemental allocation chưa áp dụng.
- Words-missing-006 partial021–024: 160 MP3/80 lemma, 734.592 byte, local decode/provenance, preflight không collision, upload và exact live checksum/metadata/owner URL PASS. Receipts `content/_reports/words-missing-006-partial-021-live-verified.json` đến `...024-live-verified.json`. Tổng batch 1.120/1.200 MP3 verified live. Full010 generator chưa hoàn thành, không tính audio chưa xác minh.
- QA global exit 0, snapshot `content/_reports/live-qa-20261126-1340.txt`: **313 đề (171 published, 142 draft), 21.330 câu, 8.682 nhóm; 10.605 lemma headword duy nhất/10.626 bản ghi, 12.221 vocab**. Thiếu 4 đề theo tổng 317, 58 theo phân bổ loại (Full 25, Mini 13, native SW 10, VSTEP 5, AR 1, IELTS L 4), 3.670 câu. Audio URL US/UK 6.898/10.626 mỗi giọng, thiếu US 3.728 và UK 2.666 đến ngưỡng 90%. IPA headword và ví dụ/nguồn đầy đủ; fingerprint thiếu/trùng/sai lệch đều 0.
- Full038 blind 200/200, Q88 có ghi chú minor về tiêu chí quality check; giao Hume làm rõ và tạo pack mới, chưa seed. Hilbert tiếp tục review revision mới; Peirce Gap014, Bohr AR015, Boyle Mini tiếp theo. Native TOEIC SW schema chưa có live, canonical CEFR, media/admin và các chỉ tiêu thiếu vẫn pending. Goal active.

## Cập nhật 26/11/2026, 13:21 ICT — Listening013, IELTS L010, Gap012 và audio

- Listening013 revision `29309b2b2f9489ac8271b45d00cdb174d759b84a19cdafee930a59b86d8a0bc2`, 100/100; IELTS L010 revision `b961c2289c34256eb2384248bb67fd502bb807780741f2392abab4a34f65bf0e`, 40/40. Blind review không còn ghi chú; strict dry-run/seed exit 0, QA sync 4/4, exact live readback 58 nhóm/140 câu/2.038 trường. Receipts `content/_reports/qe-listening-013-live-verified.json`, `content/_reports/qe-ielts-l-010-live-verified.json`. Cả hai draft, admin/media pending.
- Gap012: 22 headword (B1 3/B2 19), 44 ví dụ song ngữ, IPA hai giọng có nguồn, SHA256 `d93700bb1071c68ff7877f4cecac85bef826d9d1920e5c4c699f30f1880cfd80`; strict seed 22/22 exit 0, preflight không collision/thiếu nguồn, exact live readback 440 trường khớp, reviewed=false, chưa audio. Receipt `content/_reports/s1-gap-012-live-verified.json`. Peirce nhận Gap013.
- Words-missing-006 partial019: 64 MP3/32 lemma, 302.304 byte, SHA256 `808cecc0f9bfa134cd1a8d60602f4af9a611afe38f64759ecba3ab4b9c828e38`. Partial020: 64 MP3/32 lemma, 273.936 byte, SHA256 `70194be9f1191cf7f65e8e4c7942ca9f19fabb8470441b78610965bdbf6f4c73`. Local verify, preflight không collision, upload và exact live checksum/metadata/owner URL PASS. Receipts `content/_reports/words-missing-006-partial-019-live-verified.json`, `content/_reports/words-missing-006-partial-020-live-verified.json`. Tổng batch 960/1.200 verified live.
- QA global exit 0, snapshot `content/_reports/live-qa-20261126-1321.txt`: **307 đề (171 published, 136 draft), 20.715 câu, 8.388 nhóm; 10.594 lemma headword duy nhất/10.615 bản ghi, 12.210 vocab**. Còn thiếu 10 đề theo tổng 317, 64 theo phân bổ loại và 4.285 câu. Audio URL US/UK 6.818/10.615 mỗi giọng, thiếu US 3.797, UK 2.736 theo ngưỡng 90%. IPA headword và ví dụ/nguồn đủ; fingerprint thiếu/trùng/sai lệch đều 0.
- Listening014 blind 100/100 (Q27/Q29 chỉnh distractor/diễn đạt), AR015 blind 40/40 (Q19/Q22 biến thể đáp án); đã giao Boyle/Bohr xử lý, chờ revision mới. Native TOEIC SW schema chưa có live, canonical CEFR, media/admin và các chỉ tiêu thiếu vẫn pending. Goal active.

## Cập nhật 26/11/2026, 13:09 ICT — Full036, Listening012, Gap011 và audio

- TOEIC Full036 revision `22b743189d63758d97e0834f1fd7af0f84b2b212b192e9de0eaa06ade646a755`, blind SHA256 `daea438994a3e9408fa93363c48b4edddfbba2ac3b6663d7e16bab396a8e07c0`, 200/200, không ghi chú. Listening012 revision `27068b70597679fe33cc62c855183b94e7448136dd7f568901664c349fbcc450`, blind SHA256 `923ead7b2b39771d44f36bad120adb42bd9fadddf559ab0fc3a174ddb18e942c`, 100/100, không ghi chú. Strict dry-run/seed exit 0, QA sync 4/4, exact live readback 157 nhóm/300 câu/4.342 trường. Receipts `content/_reports/qe-full-036-live-verified.json` và `content/_reports/qe-listening-012-live-verified.json`. Cả hai draft, admin/media pending.
- Gap011: 23 headword (A1 2/A2 1/B1 8/B2 12), 46 ví dụ song ngữ, IPA hai giọng có nguồn. SHA256 `219c4a9cfb16f8a971de692aba019396246deaaf39b0bbab1cca7ba560c9589f`, strict dry-run 0 lỗi, live preflight không collision/thiếu nguồn, seed 23/23 exit 0, exact live readback 460 trường, reviewed=false, chưa audio. Receipt `content/_reports/s1-gap-011-live-verified.json`. Resolution `content/_reports/s1-canonical-gap-011-20261126-resolution.json`: 573 candidate thiếu, đề xuất supplemental evidence chưa áp dụng. Peirce nhận Gap012.
- Words-missing-006 partial017: 96 MP3/48 lemma, 447.408 byte, SHA256 `799f36dc5cc8dc8d044452bae9120f1189a951a317d253a905540d2639d47923`; exact live checksum/metadata/owner URL PASS, receipt `content/_reports/words-missing-006-partial-017-live-verified.json`. Partial018: 96 MP3/48 lemma, 410.544 byte, SHA256 `873758a58d6dc9b392336e357c78302ae25cdb5991ab76e49e670672ad2971c8`; local verify/preflight/upload/exact live checksum, metadata và owner URL PASS, receipt `content/_reports/words-missing-006-partial-018-live-verified.json`. Tổng batch 832/1.200 verified live; generator 66672 đã báo 864/1.200 ở poll gần nhất. Full010 TTS session 89719 đang chạy sau planned preflight PASS (54 nhóm/100 câu, không collision).
- QA global sau hai đề và Gap011: **305 đề (171 published, 134 draft), 20.575 câu, 8.330 nhóm; 10.572 lemma headword/10.593 bản ghi, 12.188 vocab**. Thiếu 12 đề theo tổng 317, 66 theo phân bổ loại, 4.425 câu. Audio URL US/UK 6.754/10.593 mỗi giọng, thiếu US 3.839, UK 2.780 theo ngưỡng 90%. Snapshot QA 13:10 `content/_reports/live-qa-20261126-1310.txt`. IPA headword, ví dụ và nguồn đủ; fingerprint thiếu/trùng/sai lệch đều 0.
- Listening013 và IELTS L010 đạt 100/100 và 40/40 ở revision trước, đã yêu cầu Boyle/Bohr sửa ghi chú scope/distractor và rubric. Blind pack mới chờ Hilbert kiểm định. Native SW schema live, canonical CEFR, media/admin và chỉ tiêu thiếu vẫn pending. Goal active.
## Cập nhật 26/11/2026, 12:58 ICT — AR014, Gap010 và audio

- AR014 revision `8f2204fc2cd8fedb4b0185c3f22e382f131d693ce38d1b6eaa7a6f3b3710ebb9`, blind SHA256 `d338ad8cf0d62218e3d9f3573bb4160a2f8e9901ab739383a39739f778c894e1`, phản biện độc lập 40/40, không ghi chú. Strict dry-run/seed exit 0, QA sync 2/2, exact live readback 3 nhóm/40 câu/521 trường. Receipt `content/_reports/qe-ielts-ar-014-live-verified.json`. Draft, admin pending.
- Gap010: 11 headword CEFR-J (B1 1/B2 10), 22 ví dụ song ngữ, IPA hai giọng có nguồn. SHA256 `ef193fe41f8a80e4a25fbdc101b80d8da6d9e3335b283b8353e1bf616e323a50`; strict dry-run 0 lỗi, live preflight không collision/thiếu nguồn, seed 11/11 exit 0, exact live readback 220 trường, reviewed=false, chưa audio. Receipt `content/_reports/s1-gap-010-live-verified.json`. Resolution `content/_reports/s1-canonical-gap-010-20261126-resolution.json`: 596 candidate thiếu, deficit canonical stored 357; đề xuất supplemental evidence chưa áp dụng vào DB.
- Words-missing-006 partial-016: 96 MP3/48 lemma, 431.136 byte, SHA256 `d368ff16073997ed0466ef4c92b021f5235abbf211f0f04014a888bc93217e3f`; local verify/preflight/upload/exact live checksum, metadata và owner URL PASS. Receipt `content/_reports/words-missing-006-partial-016-live-verified.json`. Tổng batch 640/1.200 verified live; generator 66672 đã báo 672/1.200 ở poll 12:52.
- QA global sau Gap010: **303 đề (171 published, 132 draft), 20.275 câu, 8.173 nhóm; 10.549 lemma headword duy nhất/10.570 bản ghi, 12.165 vocab; 547 bài Listening có audio URL**. Thiếu 14 theo tổng 317, 68 theo phân bổ loại và 4.725 câu; audio URL US/UK 6.658/10.570 mỗi giọng, thiếu US 3.912, UK 2.855 theo ngưỡng 90%. IPA, ví dụ, nguồn đầy đủ; fingerprint thiếu/trùng/sai lệch đều 0.
- Listening012 blind 100/100 nhưng đã yêu cầu Boyle chỉnh Q78/Q89/Q90 và distractor; pack mới đã giao Hilbert review. Full036 blind 200/200 nhưng Q101 có đáp án cạnh tranh A/D, chưa seed; giao Hume sửa và tạo pack mới, cùng Full037. Hilbert tiếp tục IELTS L010, Bohr soạn AR015, Peirce Gap011. Native SW schema live, canonical CEFR, admin/media và chỉ tiêu thiếu vẫn pending. Goal active.


## Cập nhật 26/11/2026, 12:52 ICT — Listening batch 004

- 80 bài Listening mới (40 bilingual, 40 syllabus), 80 audio MP3 mono 24 kHz, 21.164.352 byte. Local decode/provenance PASS; preflight không collision; stage 80/80, tải lại từ Storage kiểm tra SHA-256 80/80 trước seed. Strict dry-run và seed exit 0 (0 lỗi, 1 cảnh báo db_skipped ở validator local); đăng ký 80 metadata và owner URL exit 0. Exact live readback 80/80 bài, 80/80 media, nội dung/nguồn/URL công khai/duration/metadata và SHA-256 đều khớp. Manifest SHA256 6cdb8511f1864983b09f89ea9df2a71136c81b8509624572e81c8fc7226aee1e. Receipt content/_reports/listening-004-live-verified.json.
- QA global sau seed: **547 bài Listening có audio URL (240 bilingual, 307 syllabus)**; 302 đề, 20.235 câu, 8.170 nhóm, 10.538 lemma headword/10.559 bản ghi, 12.154 vocab. Còn thiếu 69 đề theo phân bổ loại, 4.765 câu, audio từ vựng US 3.949 và UK 2.894 theo ngưỡng 90%; canonical CEFR, native SW schema, admin/media vẫn pending. Goal active.

## Cập nhật 26/11/2026, 12:45 ICT — Full035, Listening011, AR013, Gap009 và audio

- Listening011 revision `609bd0670b771d6a557a7a8d38d47a6eb289075cece6404c1948d0284b6aff9a`, blind review 100/100; IELTS AR013 revision `33e62b5a729f3ae63497c82db8b4fa33956a28206cde4247947da1c38a17373c`, 40/40, bốn ghi chú biến thể đã có trong rubric. Strict seed exit 0, QA sync 4/4, exact live readback 54/3 nhóm và 1.503/521 trường. Receipt `content/_reports/qe-listening-011-live-verified.json`, `content/_reports/qe-ielts-ar-013-live-verified.json`.
- Full035 revision `cbe69d2130d42c14adcf83af846f168c798fbd73cfe94f20e5893192432cac12`, blind SHA256 `f949474b483f97ed2ba9ee40f5f2b7855d8f07a1f652a3d101755d97797c77dc`, 200/200. Q4/Q85/Q119/Q189 và distractor đã được kiểm tra lại; còn ghi chú nhẹ về độ khó distractor, không có đáp án cạnh tranh. Strict dry-run/seed exit 0, QA sync 2/2, live 103 nhóm/200 câu/2.839 trường. Ba đề đều draft, admin/media pending.
- Gap009: 14 headword CEFR-J (A2 1/B1 2/B2 11), 28 ví dụ song ngữ, IPA hai giọng có nguồn, SHA256 `2eaad00ead4ca119e1cfd2dfee6db366c3e6be6b8f5ad5ef814246ef6c0dfcc3`. Preflight không collision/thiếu nguồn, strict seed 14/14 exit 0, readback 280 trường khớp, reviewed=false, chưa audio. Receipt `content/_reports/s1-gap-009-live-verified.json`. Còn 607 candidate canonical thiếu; deficit canonical mixed-basis 357 chưa giải quyết.
- Words-missing-006 partial-013/014/015: thêm 96 MP3/48 lemma, 412.992 byte, local verify, preflight, upload, live checksum/metadata/owner URL đều PASS. Receipt `content/_reports/words-missing-006-partial-013-live-verified.json`, `words-missing-006-partial-014-live-verified.json`, `words-missing-006-partial-015-live-verified.json`. Tổng batch 544/1.200 verified live. Hai generator 66672 và 89973 vẫn hoạt động ở lần poll gần nhất; listening recovery 79/80, chưa stage/seed.
- QA global sau Full035: **302 đề (171 published, 131 draft), 20.235 câu, 8.170 nhóm; 10.538 lemma duy nhất/10.559 headword, 12.154 vocab**. Ngưỡng 300 đạt, thiếu 15 theo tổng 317, 69 theo phân bổ loại, 4.765 câu. Audio URL US/UK 6.610/10.559 mỗi giọng, thiếu US 3.949, UK 2.894 theo ngưỡng 90%. IPA, ví dụ và nguồn đủ; fingerprint thiếu/trùng/sai lệch đều 0.
- AR014 blind review 40/40, toàn bộ tám biến thể đã có rubric; giao Bohr làm rõ điều kiện Q5 và chuẩn bị pack mới, rồi IELTS L010. Hilbert nhận Listening012 blind review, Peirce nhận Gap010. Native SW schema live, canonical CEFR, admin/media và các chỉ tiêu thiếu vẫn pending. Goal active.

## Cập nhật 26/11/2026, 12:32 ICT — S1 gap-008 và audio

- S1 gap-008: 26 headword CEFR-J đúng POS/cấp độ (A2 7/B1 8/B2 11), 52 ví dụ song ngữ, IPA hai giọng có bằng chứng nguồn; SHA256 `92de1eeee391cca3261efec0a816484366a753c1c9f9d2a28cfa2926194e1675`. Strict dry-run 0 lỗi, live preflight không collision/thiếu nguồn, seed 26/26 exit 0, exact readback 520 trường khớp, reviewed=false. Receipt `content/_reports/s1-gap-008-live-verified.json`. Resolution `content/_reports/s1-canonical-gap-008-20261126-resolution.json`: expanded local 10.595, 621 candidate canonical còn thiếu DB/expanded; deficit canonical mixed-basis 357 và CEFR-J-only 950 chưa giải quyết.
- Words-missing-006 partial-012: 96 MP3/48 lemma, 438.624 byte, SHA256 `acc285aa0247078e307d0c42cf39c6051f02f69f1e48975f2eeda88eed5eb483`; local verify, preflight không collision, upload và live checksum/metadata/owner URL PASS. Receipt `content/_reports/words-missing-006-partial-012-live-verified.json`. Tổng batch 448/1.200 MP3 verified live. Generator 66672 và 89973 còn chạy tại poll 12:29; listening recovery 77/80, chưa stage/seed.
- QA global sau seed exit 0: **299 đề, 19.895 câu, 8.010 nhóm; 10.524 lemma duy nhất/10.545 headword, 12.140 vocab**. Thiếu 1 đề theo ngưỡng 300, 18 theo tổng 317, 72 theo phân bổ loại, 5.105 câu. Audio URL US/UK 6.562/10.545 mỗi giọng, thiếu US 3.983 và UK 2.929 theo ngưỡng 90%; IPA, ví dụ/nguồn đủ, fingerprint thiếu/trùng/sai lệch đều 0.
- Listening011 review 100/100, giao Boyle sửa Q24/Q93 và distractors. Full035 second-review xác nhận Q4/Q85/Q189 chưa sửa trong file hiện hành; giao Hume sửa và tạo pack mới. AR013 pack sửa đã giao Hilbert re-review. Peirce nhận gap009 và điều tra nguồn cấp độ bổ sung. Native SW, canonical CEFR, admin/media và các chỉ tiêu thiếu vẫn pending. Goal active.

## Cập nhật 26/11/2026, 12:26 ICT — Listening010, IELTS L009 và audio

- TOEIC Listening010 revision `17b7f43012df3badcd85154817f6bf89bbe2808d7e0d909e310dd96492dd616b`, blind SHA256 `0f51da002767218ae0db9fdfa6aa729c24a4790a6226ed2a373640db87279492`: review độc lập 100/100, không ghi chú. IELTS L009 revision `78da7409927632b1718099afb4eabbbb565e1fe6693d9e735f4ae3c922aacd80`, blind SHA256 `70fa72296cbfe932d2391242b5eafc74d566888484c384f93ca6d02a8e318ed6`: 40/40, sáu ghi chú biến thể đã nằm trong rubric. Cả hai strict dry-run/seed exit 0, QA sync 4/4, live readback 54/4 nhóm, 100/40 câu và 1.503/535 trường khớp. Receipt `content/_reports/qe-listening-010-live-verified.json`, `content/_reports/qe-ielts-l-009-live-verified.json`. Draft, admin/media pending.
- Words-missing-006 partial-011: 32 MP3/16 lemma, 156.192 byte, SHA256 `a374f0b2cf0e19d6b572e05f092025bbb119c4e4941bbab55ead0d533c85a5b4`; preflight không collision, upload 32, live checksum/metadata/owner URL khớp. Receipt `content/_reports/words-missing-006-partial-011-live-verified.json`. Tổng batch 352/1.200 MP3 verified live.
- QA global sau seed exit 0: **299 đề, 19.895 câu, 8.010 nhóm; 10.498 lemma duy nhất/10.519 headword, 12.114 vocab**. Thiếu 1 đề theo ngưỡng 300, 18 theo tổng 317, 72 theo phân bổ loại, 5.105 câu. Audio URL US/UK 6.514/10.519 mỗi giọng, thiếu US 4.005 và UK 2.954 theo ngưỡng 90%; IPA và ví dụ/nguồn đạt; fingerprint thiếu/trùng/sai lệch đều 0. AR013 review 40/40 nhưng Q9/Q10/Q22 cần bổ sung biến thể; đã giao Bohr sửa và Hilbert review Listening011. Native SW, canonical CEFR, admin/media và các chỉ tiêu thiếu vẫn pending. Goal active.

## Cập nhật 26/11/2026, 12:17 ICT — S1 gap-007

- Thêm 22 headword CEFR-J đúng POS/cấp độ (A2 5/B1 6/B2 11), 44 ví dụ song ngữ, IPA hai giọng có bằng chứng nguồn. SHA256 `612b0d4e959e01898ae1a53e893b8bcfee7293e1a067f9c6a9eb87e42f8f9d71`. Strict dry-run 0 lỗi, live preflight 22 lemma canonical không collision/thiếu nguồn, seed 22/22 exit 0, exact readback 440 trường/22 lemma, reviewed=false. Receipt `content/_reports/s1-gap-007-live-verified.json`. Báo cáo resolution `content/_reports/s1-canonical-gap-007-20261126-resolution.json`: 647 candidate canonical còn thiếu DB/expanded, canonical allocation deficit 357 chưa giảm, 6 chưa phân loại; Cambridge indexed IPA có hạn chế truy cập trực tiếp, ghi rõ nguồn; chưa audio.
- QA global sau seed exit 0: 297 đề, 19.755 câu, 7.952 nhóm; **10.498 headword duy nhất/10.519 bản ghi headword, 12.114 vocab**. IPA US/UK đủ; ví dụ và nguồn 12.114/12.114; audio URL US/UK 6.498/10.519, thiếu US 4.021 và UK 2.970 theo ngưỡng 90%. Fingerprint thiếu/trùng/sai lệch đều 0.
- Giao Hilbert re-review Listening010 revision `17b7f43012df3badcd85154817f6bf89bbe2808d7e0d909e310dd96492dd616b`, IELTS L009 revision `78da7409927632b1718099afb4eabbbb565e1fe6693d9e735f4ae3c922aacd80`, rồi AR013 nếu độc lập. Bohr re-review Full035 revision `ae8af8a82405a8731902909114b2178107ff51d674f05a53d5c01d0434e5be6b`. Peirce tiếp tục gap008 và điều tra canonical allocation. Chưa tính đề local vào live. Goal active.


## Cập nhật 26/11/2026, 12:14 ICT — Listening009, IELTS AR012 và audio

- TOEIC Listening009 revision `8956e1cc3f5abfebaafb8f01a2fe4fed8b18ab668c1adafd074a0d5dd7be2db2`, blind SHA256 `5602687636830d9139bb84778cc8cb3d5e7ff05ea80a077619ec56205750c07d`. Q71–73 sửa đã giải lại độc lập 100/100, không còn ghi chú; strict dry-run/seed 0 lỗi, exit 0, QA sync 2/2, live readback 54 nhóm/100 câu/1.503 trường khớp. Receipt `content/_reports/qe-listening-009-live-verified.json`. Draft, admin/media pending.
- IELTS AR012 revision `9fb14d03d6c8e10771b96f1b10f9dea99492876aa58552561f42d4d0d2539d7c`, blind SHA256 `0991866194ee63d50a124d25c058d62026f7b80f1c86e628eea99dfbddd600f5`, 40/40. Năm ghi chú biến thể đều đã có trong rubric; hai ghi chú biên tập Q11/Q32 không thay đổi đáp án hoặc độ xác định. Strict seed exit 0, QA sync 2/2, live readback 3 nhóm/40 câu/521 trường khớp. Receipt `content/_reports/qe-ielts-ar-012-live-verified.json`. Draft, admin pending.
- Words-missing-006 partial-009/010: thêm 64 MP3/32 lemma, 307.344 byte, local verify, preflight không collision, upload và live checksum/metadata/owner URL PASS. Receipt `content/_reports/words-missing-006-partial-009-live-verified.json`, `words-missing-006-partial-010-live-verified.json`. Tổng batch 320/1.200 MP3 xác minh live. Generator 66672 và listening recovery 89973 còn chạy ở lần poll 12:08; listening manifest 75/80 tại 12:12, chưa stage/seed.
- Listening010 và IELTS L009 đã giải độc lập 100/100 và 40/40 nhưng còn ghi chú cần sửa. Boyle đã được giao sửa Q10/Q24/Q46 của Listening010 rồi soạn 011; Bohr được giao bổ sung hai biến thể Q2 của L009 rồi soạn AR013. Cần phản biện lại đúng revision, chưa tính vào live.
- QA live `content/_reports/qa-live-2026-11-26-1214.log` exit 0: **297 đề (171 published, 126 draft), 19.755 câu, 7.952 nhóm; 10.476 headword duy nhất/10.497 bản ghi headword, 12.092 vocab**. Thiếu 3 đề theo ngưỡng 300, 20 theo tổng 317, 74 theo từng loại và 5.245 câu. IPA US/UK đủ, ví dụ/nguồn đủ; audio URL US/UK **6.498/10.497** mỗi giọng, thiếu US 3.999 và UK 2.950 theo ngưỡng 90%. Fingerprint thiếu/trùng/sai lệch đều 0. Native SW schema live, canonical CEFR, admin sample/media và các chỉ tiêu thiếu vẫn pending. Goal active.


## Cập nhật 26/11/2026, 12:04 ICT — IELTS L008, Listening008, S1 gap-006 và audio

- IELTS L008 revision `671db7ca55adf70dc4403ff7be96802411230e88bdbd757e2e4f98e48fc9447d`, Q27 bổ sung biến thể “a label”, re-review 40/40. TOEIC Listening008 revision `47d8298d90822380273d7155e2d2fb83a0e98fa4d7b10185ea5957d45357e346`, blind review 100/100. Strict dry-run và seed đều exit 0, QA sync 2/2 mỗi đề, live readback khớp 4 nhóm/40 câu/535 trường và 54 nhóm/100 câu/1.503 trường. Receipt `content/_reports/qe-ielts-l-008-live-verified.json`, `qe-listening-008-live-verified.json`. Draft, admin/media pending.
- S1 gap-006: 23 headword CEFR-J (A2 1/B1 7/B2 15), 46 ví dụ song ngữ, cả hai IPA có nguồn. SHA256 `e22a6e5a4830d790bcfb61821f5c9eeb1350be53a7dcd03eef9b36bf769a7992`. Preflight không collision/thiếu nguồn, strict seed 23/23 exit 0, live readback 460 trường khớp; reviewed=false, chưa audio. Receipt `content/_reports/s1-gap-006-live-verified.json`. Expanded local 10.547, 669 candidate canonical còn thiếu; canonical curriculum vẫn chưa xác minh đầy đủ.
- Words-missing-006 partial-008: thêm 32 MP3/16 lemma, 162.960 byte, SHA256 `dfd0b1e75a04126a4519ad3dceeef6b66d073071180d9403a464de2fc8e3f80d`; local verify, preflight, upload và live checksum/metadata/owner URL PASS. Receipt `content/_reports/words-missing-006-partial-008-live-verified.json`. Tổng batch 256/1.200 audio verified live. Listening recovery manifest 74/80 tại 12:04, chưa stage/seed.
- QA live `content/_reports/qa-live-2026-11-26-1204.log` exit 0: **295 đề (171 published, 124 draft), 19.615 câu, 7.895 nhóm; 10.476 headword duy nhất/10.497 bản ghi headword, 12.092 vocab**. Thiếu 5 đề theo ngưỡng 300, 22 theo tổng 317, 76 theo từng loại và 5.385 câu. IPA hai giọng 10.497/10.497, ví dụ/nguồn 12.092/12.092. Audio URL US/UK 6.466/10.497 mỗi giọng, thiếu US 4.031 và UK 2.982 theo ngưỡng 90%. Fingerprint thiếu/trùng/sai lệch đều 0. Native SW schema live, canonical CEFR, admin sample/media và các chỉ tiêu còn thiếu vẫn pending. Goal active.


## Cập nhật 26/11/2026, 11:56 ICT — Reading015, Full034, VSTEP009 và audio

- VSTEP009, Full034 và Reading014 đã phản biện lại revision đã sửa, đồng thuận lần lượt 75/75, 200/200 và 100/100. Strict seed exit 0, QA sync 2/2 mỗi đề, live readback khớp 18/103/49 nhóm và 1.016/2.839/1.503 trường. Receipt `content/_reports/qe-vstep-009-live-verified.json`, `qe-full-034-live-verified.json`, `qe-reading-014-live-verified.json`. Cả ba vẫn draft, admin pending.
- Reading015 revision `0c6f5dee0b3549d772c05b5925e10b99cf094669648b876a59dbd6b02ae19143`, blind SHA256 `c21e56ba3ca8666cbf8bfa185a7ac78b27814642d7914c4cb208683583e0b93d`. Phản biện độc lập 100/100, 3 ghi chú không yêu cầu sửa, strict dry-run/seed 0 lỗi, exit 0, QA sync 2/2 và live readback 49 nhóm/100 câu/1.503 trường khớp. Receipt `content/_reports/qe-reading-015-live-verified.json`. Draft, admin pending. TOEIC Reading đạt 15/15 đề.
- Words-missing-006 partial-005/006/007: thêm 96 MP3/48 lemma, 493.776 byte; local verify, preflight không collision, upload và live readback PASS, SHA256, metadata và owner URL khớp. Các receipt `content/_reports/words-missing-006-partial-005-live-verified.json`, `words-missing-006-partial-006-live-verified.json`, `words-missing-006-partial-007-live-verified.json`. Tổng batch 224/1.200 audio (112 lemma) xác minh live. Generator 66672 còn chạy khi poll 11:56.
- Full009 transfer generator exit 0, 54 track (12.403.998 byte), manifest SHA256 `e72c1d0b64921f37972f469ec92d52a0d0468800acee08696cd5bacc26bd9d65`. Local verify, preflight, upload và live readback tất cả 54 track/100 câu PASS. Receipt `scripts/audio/.cache/full-009-transfer/full009-audio-live-verified.json`. Listening recovery session 89973 còn chạy tại poll 11:56, manifest 73/80; chưa stage/seed.
- Đã giao tiếp các subagent Hilbert (L009 re-review, Full035 review), Boyle (L008 re-review, Listening010 author), Hume (Listening008/009 review, Full036 author), Bohr (IELTS AR012 author). Peirce đã nhận resume gap006; chờ kết quả, không seed revision chưa phản biện.
- QA live `content/_reports/qa-live-2026-11-26-1156.log` exit 0: **293 đề (171 published, 122 draft), 19.475 câu, 7.837 nhóm; 10.453 headword duy nhất/10.474 bản ghi headword, 12.069 vocab**. Thiếu 7 đề theo ngưỡng 300, 24 theo tổng 317, 78 theo từng loại và 5.525 câu. IPA US/UK đủ, ví dụ song ngữ và nguồn đủ; URL audio US/UK **6.450/10.474** mỗi giọng, thiếu US 4.024 và UK 2.977 theo ngưỡng 90%. Fingerprint thiếu/trùng/sai lệch đều 0. Native SW schema live, admin sample/media và canonical CEFR vẫn pending. Goal active.

## Cập nhật 26/11/2026, 11:38 ICT — Audio batch 006, phản biện và QA live

- Words-missing-006 partial-003/004: thêm 64 MP3/32 lemma, 282.144 byte; kiểm định local, preflight, upload, readback PASS, toàn bộ SHA256, metadata và owner URL khớp. SHA256 partial-003 d84789b83e7c00f38d538fbc92f82b6e74d4f66b8dff4d206a958f89d52a7aa5; partial-004 2543a3e0e6626ae6edf2a9dda79a3ef37e5e87cd1b24e2924655dc9d9340cfb6. Receipt content/_reports/words-missing-006-partial-003-live-verified.json và words-missing-006-partial-004-live-verified.json. Tổng batch 128/1.200 audio (64 lemma) đã xác minh live.
- Bốn đề qua blind answer agreement 415/415: Full034 200/200, Reading014 100/100, VSTEP009 75/75, IELTS L008 40/40. Phát hiện editorial/rubric còn cần sửa: Full034 Q29/84/119; Reading014 Q118/140/150/160; VSTEP009 Q2/43; L008 Q2/3/35. Đã gửi thành công yêu cầu sửa tới Hume, Hilbert, Bohr, yêu cầu lưu revision cũ, strict validation và blind pack mới. Chưa seed, cần re-review độc lập revision mới.
- Ba generator session 66672, 89973, 4711 được poll lúc 11:36 và còn chạy. Manifest quan sát 11:38: words 128/1.200, listening recovery 71/80, Full009 transfer 52/54. Listening/Full009 chưa upload, chờ kiểm định đầy đủ.
- QA live content/_reports/qa-live-2026-11-26-1138.log exit 0: **289 đề (171 published, 118 draft), 19.000 câu, 7.618 nhóm; 10.453 headword duy nhất/10.474 bản ghi headword, 12.069 vocab**. IPA hai giọng đủ, ví dụ song ngữ và nguồn đủ. Audio URL US/UK **6.402/10.474** mỗi giọng, thiếu US 4.072 và UK 3.025 theo ngưỡng 90%. Thiếu 11 đề theo ngưỡng 300, 28 theo tổng 317, 82 theo từng loại và 6.000 câu. Fingerprint thiếu/trùng/sai lệch đều 0. Native SW schema live, admin sample/media và canonical CEFR còn pending. Goal active.

## Cập nhật 26/11/2026, 11:30 ICT — S1 gap-005, audio batch 006 và QA live

- S1 gap-005: 31 headword (C1 27/B2 3/B1 1, tất cả CEFR rank-estimate), 62 ví dụ song ngữ, IPA US/UK có nguồn. SHA256 0cbe5227e3d1d143913c41efb73acc51272d879ffbcf22f32fd45b7eb9e8c54e. Preflight live 31 lemma canonical, không va chạm hoặc thiếu nguồn; strict dry-run 0 lỗi, seed 31/31 exit 0, readback 620 trường/31 lemma khớp, reviewed=false, chưa audio. Receipt content/_reports/s1-gap-005-live-verified.json. Expanded local 10.524; 692 canonical candidate thiếu DB/expanded, 357 canonical CEFR deficit và 6 chưa phân loại vẫn pending.
- Words-missing-006 partial-001/002: 64 MP3/32 lemma, 300.576 byte; local verify, preflight, upload và readback PASS, checksum, metadata, owner URL đều khớp. SHA256 partial-001 f6f8c16bb19e7b1f890915a1a91913df66fe1b559e948304d4a14261f9f901d0, partial-002 e5e0b739de2679372ea82c93d0a2058e9e50f9a8bf6eaf179101f1a30b96d0bd. Batch 006 có 96/1.200 audio local tại 11:30, 64 xác minh live. Session 66672 còn chạy tại lần poll.
- Listening recovery batch-004: 70/80 local đã xác minh transcript/signature/provenance, mono 24k và FFmpeg decode; 17.603.742 byte, manifest SHA256 b298274df367d88da3286b26fd90c4a47c27b8b48ad76afb9ea206913bff5d83. Chưa stage/seed; session 89973 còn chạy. Full009 transfer 51/54 track có manifest, session 4711 còn chạy; chưa upload.
- QA live content/_reports/qa-live-2026-11-26-1129.log exit 0: **289 đề (171 published, 118 draft), 19.000 câu, 7.618 nhóm; 10.453 headword duy nhất/10.474 bản ghi headword, 12.069 vocab**. IPA US/UK đủ; 12.069/12.069 đủ ví dụ song ngữ và nguồn. Audio URL US/UK **6.370/10.474** mỗi giọng, thiếu US 4.104 và UK 3.057 theo ngưỡng 90%. Thiếu 11 đề theo ngưỡng 300, 28 theo tổng 317, 82 theo từng loại và 6.000 câu. Fingerprint thiếu/trùng/sai lệch đều 0.
- Full034 200 câu, Reading014 100 câu, IELTS L008 40 câu và VSTEP009 75 câu đã có blind pack, chưa seed. Đã xác nhận agent author hoàn tất Full034/Reading014/L008; giao Hilbert review Full034 rồi Reading015, Bohr review Reading014 rồi IELTS L009, Boyle review L008 rồi TOEIC Listening008, Hume review VSTEP009 rồi Full035, Peirce tiếp tục Gap006. Các reviewer phải độc lập, đối chiếu revision trước khi seed. Native SW schema live, admin sample/media và các chỉ tiêu thiếu vẫn pending. Goal active.

## Cập nhật 26/11/2026, 11:18 ICT — L007, hoàn tất audio batch 005

- IELTS Listening007 revision 3deca11dc748fabb9c3898417ada86bbf550a4464a2e601796299d230be3c5b8 được giải độc lập lại 40/40 PASS, các vấn đề Q2/Q16/Q28 đã được kiểm tra rubric. Strict dry-run và seed 0 lỗi, exit 0; QA sync 2/2, live readback 4 nhóm/40 câu/535 trường khớp. Receipt content/_reports/qe-ielts-l-007-live-verified.json. ID fd7a8f0a-6ae4-4de7-bfc7-48447861e10c; draft, admin sample/audio thực tế pending.
- Words-missing-005 generator 33936 hoàn tất exit 0, 1.200/1.200 MP3. Partial-033: 16 MP3/8 lemma, 82.992 byte, SHA256 8705fb59b628d62011b296092b11bd1566d903d643513ba67bc20e964ec9c763; local verify, preflight, upload và live readback PASS, mọi owner URL/asset khớp. Tổng batch **1.200/1.200 audio (600 lemma) đã xác minh live**. Batch 006 đã chọn từ DB 600/4.081 lemma eligible chưa có cả hai audio, không trùng cache; SHA input d3ac03374a7af6eee7a292bbe9eef391e7e63b84fc40a2f55441b1bb096fdbd7; generator session 66672 đang chạy, dự kiến 1.200 asset, chưa tính vào live.
- QA live content/_reports/qa-live-2026-11-26-1117.log exit 0: **289 đề (171 published, 118 draft), 19.000 câu, 7.618 nhóm; 10.422 headword duy nhất/10.443 bản ghi headword, 12.038 vocab**. Thiếu 11 đề theo ngưỡng 300, 28 theo tổng 317, 82 theo từng loại, 6.000 câu. IELTS Listening 7/15; fingerprint thiếu/trùng/sai lệch đều 0. IPA US/UK đủ, ví dụ/nguồn đủ. Audio URL US/UK **6.338/10.443** mỗi giọng; thiếu US 4.105, UK 3.061 theo ngưỡng 90%. Native SW schema live, admin sample/media và các chỉ tiêu thiếu vẫn pending. Goal active.

## Cập nhật 26/11/2026, 11:14 ICT — Audio partial-032

- Partial-032: local verify PASS, preflight không collision, upload và live readback 32 MP3/16 lemma, 178.656 byte; toàn bộ checksum, metadata, owner URL khớp. SHA256 6285752b1b7eb7dce5ae3d451a0d282b7e244807c5d95e26c07253c03e06a9a7. Tổng batch 1.184/1.200 MP3 xác minh live. Sau snapshot 11:12, 16 lemma có thêm URL mỗi giọng (ước tính 6.330/10.443 nếu không có cập nhật khác). Cả ba generator 33936, 89973, 4711 vẫn chạy tại lần poll. Goal active.

## Cập nhật 26/11/2026, 11:12 ICT — Full033, S1 gap-004 và audio

- Full033 revision a13f3f0df5dd8a1748498a5f9ec437adb2d5523865dcf7dd3adfbe96eb3cd5de qua blind re-review 200/200 PASS, bốn finding Q36/90/173/175 đã sửa; strict seed exit 0, QA sync 2/2, readback 103 nhóm/200 câu/2.839 trường khớp. Receipt content/_reports/qe-full-033-live-verified.json. Draft, admin sample/media pending.
- S1 gap-004: sau audit loại 17 mục không phù hợp và bổ sung 18 headword, 107 từ (A1 3/A2 1/B1 2/B2 16/C1 85; 13 CEFR-J chính xác/94 ước tính), 214 ví dụ song ngữ, IPA hai giọng có nguồn. Strict seed 107/107, live preflight không trùng, readback 16 trường/107 từ khớp, reviewed=false, audio pending. Receipt content/_reports/s1-gap-004-live-verified.json, SHA256 177738c3e85c25cc507e8a4ae995d6669a609c78a4eab9cbef368abdb9d489c9. Expanded local 10.493; còn 723 canonical candidate chưa có cả DB snapshot/expanded.
- Words-missing-005 partial-028/029/030/031 xác minh live 96 MP3/48 lemma, 530.064 byte; toàn bộ metadata, checksum và owner URL khớp. Partial-030 SHA256 9e906a7a5c1ff9dca75f6b3f06a11ccef0d4cb860b0363be099e966ce61f35e5; 031 SHA256 7e8c299557b134b4c767c7717672fc3d0d0d06adda052b0ee90b393be95926f2. Tổng batch 1.152/1.200 MP3 xác minh live; session 33936 báo sinh 1.184/1.200, 89973 và 4711 vẫn chạy tại lần poll.
- QA live content/_reports/qa-live-2026-11-26-1112.log exit 0: **288 đề (171 published, 117 draft), 18.960 câu, 7.614 nhóm, 10.422 headword duy nhất/10.443 bản ghi headword, 12.038 vocab**. IPA US/UK đủ, >=2 ví dụ song ngữ và nguồn đủ 12.038/12.038. Audio URL US/UK **6.314/10.443** mỗi giọng; thiếu US 4.129 và UK 3.085 theo ngưỡng 90%. Thiếu 12 đề theo ngưỡng 300, 29 theo tổng 317, 83 theo từng loại và 6.040 câu; fingerprint thiếu/trùng/sai lệch đều 0. TOEIC full 33/62, mini 16/30, listening 7/15, reading 13/15, SW 0/10; VSTEP 8/15; IELTS AR 11/15, L 6/15.
- L007 revision 3deca11dc748fabb9c3898417ada86bbf550a4464a2e601796299d230be3c5b8 đã giao Hilbert re-review sau khi sửa VSTEP009; VSTEP009 revision c852ec9f1ec85aa9be856f07b393572adee74343e92e648d89847db0322c04d9, blind SHA256 771b7c6c9ebef010e74c2615124aa52db8a7053529eef75aa61b4fda070db287 đã giao Boyle review nếu độc lập. Full034, Reading014, L008, Gap005 vẫn chờ kiểm định. Native SW schema live, admin sample/media và các chỉ tiêu thiếu vẫn pending. Goal active.

## Cập nhật 26/11/2026, 10:59 ICT — L006, Reading013, Mini016 và audio

- IELTS Listening006, TOEIC Reading013 và Mini016 đã qua phản biện độc lập lần cuối 40/40 + 100/100 + 100/100 PASS; strict seed 0 lỗi (exit 0), QA sync 6/6, readback 114 nhóm/240 câu/3.698 trường khớp, tất cả draft và admin sample pending. Receipt `content/_reports/qe-ielts-l-006-qe-reading-013-qe-mini-reading-016-live-verified.json`. Media thực tế L006/Mini016 còn pending.
- QA live `content/_reports/qa-live-2026-11-26-1058.log` exit 0: **287 đề (171 published, 116 draft), 18.760 câu, 7.511 nhóm, 10.315 headword duy nhất/10.336 bản ghi headword, 11.931 vocab**. Thiếu 13 đề theo ngưỡng 300, 30 theo tổng 317, 84 theo từng loại và 6.240 câu. IPA US/UK, >=2 ví dụ song ngữ và nguồn đủ; fingerprint thiếu/trùng/sai lệch đều 0. TOEIC full 32/62, mini 16/30, listening 7/15, reading 13/15, SW 0/10; VSTEP 8/15; IELTS AR 11/15, L 6/15.
- Words-missing-005 partial-026/027 đã xác minh local, preflight không collision, upload và readback 64 MP3/32 lemma, 318.864 byte; owner URL và metadata toàn bộ khớp. SHA256 026 `90f8724a0c50babb839d954318c0506861047bc3712a9ebc6017d99dfa9e084e`, 027 `b2e5605f6fe5afdbf968319748a6015885bd3c89bfb34e0a01a14b2abc652c39`. Tổng batch 1.056/1.200 audio đã xác minh. QA snapshot 10:58 ghi audio US/UK 6.250/10.336 mỗi giọng; 16 lemma sau snapshot được xác minh trực tiếp (6.266 mỗi giọng nếu không có thay đổi khác). Session 33936, 89973, 4711 còn chạy tại lần poll.
- Full033 blind review 200 câu phát hiện 4 điểm biên tập Q36/90/173/175. Hume sửa và tiếp tục Full034; Bohr re-review Full033 sau khi revision mới sẵn sàng, tiếp tục L008; Hilbert author VSTEP009. L007 đã có local/blind pack, chưa seed. S1 gap004 local 106 từ chưa seed vì phát hiện `been` là dạng biến tố của `be`; Peirce được giao thay và kiểm tra các dạng biến tố khác, ưu tiên từ đầu mục độc lập, rồi tiếp tục gap005. Native SW schema live, admin sample/media và các chỉ tiêu thiếu vẫn pending. Goal active.

## Cập nhật 26/11/2026, 10:53 ICT — Full032, AR011, S1 gap-003, audio

- Full032 revision c5bd40c84871ea4f4ee7aea538f923ac9c0e35d6fe13564e45c2bfd126daa9d1 qua re-review 200/200 PASS, 4 finding cũ được sửa; strict seed exit 0, QA sync 2/2, live readback 103 nhóm/200 câu/2.839 trường khớp. AR011 revision b1ea6dff962a40c7f8ce1f9bf2ee0dc39cc81568a17afa66423b6a43dd9291f0 qua re-review 40/40 PASS, rubric Q22 có a glossary, strict seed exit 0, sync 2/2, readback 3 nhóm/40 câu/521 trường khớp. Receipts content/_reports/qe-full-032-live-verified.json và qe-ielts-ar-011-live-verified.json. Cả hai draft, admin sample; Full032 còn media thực tế pending.
- S1 gap-003: 100 headword (A2 12/B1 35/B2 53, 15 CEFR-J xác thực/85 estimate), 200 ví dụ song ngữ, POS và IPA US/UK có nguồn; strict 0 lỗi, preflight live không trùng, seed 100/100 exit 0, readback 16 trường/100 từ khớp. reviewed=false, chưa audio. Receipt content/_reports/s1-gap-003-live-verified.json, SHA256 21845eb2d1302fc07d1f0e8a1fe0f6185a9814c5663a8cf7f93bba8145fa72f6. Expanded local 10.386; còn 830 canonical lemma thiếu cả DB snapshot/expanded, canonical A2/B1/B2 thiếu 357; 6 chưa phân loại.
- Words-missing-005 partial-025: xác minh local, preflight không collision, upload và readback 64 MP3/32 lemma, 322.464 byte, mọi asset và owner URL khớp. SHA256 885cb63f6ff6a64d3c6a8e088a075f4ec9c3538932b088a6546851e22612e72a. Tổng batch 992/1.200 audio đã xác minh; ba generator 33936, 89973, 4711 còn chạy tại lần poll.
- QA live content/_reports/qa-live-2026-11-26-1051.log exit 0: **284 đề (171 published, 113 draft), 18.520 câu, 7.397 nhóm, 10.315 headword duy nhất/10.336 bản ghi headword, 11.931 vocab**. IPA hai giọng 10.336/10.336, ví dụ/nguồn 11.931/11.931. Audio URL US/UK **6.234/10.336** mỗi giọng, thiếu US 4.102, UK 3.069 theo ngưỡng 90%. Thiếu 16 đề theo ngưỡng 300, 33 theo tổng 317, 87 theo từng loại, 6.480 câu; fingerprint thiếu/trùng/sai lệch đều 0.
- L006 bổ sung 5 biến thể Q2/7/36 theo review, strict dry-run PASS, revision 2076271d3295f04b5b222d6108ff08843659d2e97f185ff11fdedb13a87c662f. Reading013 sửa Q111/Q181, strict PASS, revision 48b5434db6c674845988d8571beb676725e8b314d0880d59060c57283591b496. Mini016 100 câu và Full033 200 câu hoàn tất authoring/strict dry-run, revision b7175edec... và a1ff791d..., chưa seed. Hilbert re-review L006 rồi author VSTEP009; Hume re-review Reading013 rồi review Mini016; Bohr author L007 rồi review Full033; Peirce tiếp tục S1 gap-004. Native SW schema live, admin sample/media và các chỉ tiêu thiếu vẫn pending. Goal active.
## Cập nhật 26/11/2026, 10:42 ICT — Audio và phản biện đề

- Words-missing-005 partial-023/024: đã kiểm định local, preflight không collision, upload 64 MP3/32 lemma (327.360 byte), readback 64 media_asset và 32 owner URL khớp toàn bộ manifest. Tổng batch xác minh 928/1.200 MP3. SHA256 partial-023 01eea3b621c32a5b6a66de2e7a8c10fc0b7e36569314739d667faa2b2dd2da84, partial-024 51be236474c6fdad8547e4d84ac102aeedc0fc4f9d3622f336bed8de0d59cbc2. Ba session audio 33936, 89973, 4711 được poll và còn chạy.
- QA live content/_reports/qa-live-2026-11-26-1042.log exit 0: **282 đề (171 published, 111 draft), 18.280 câu, 7.291 nhóm, 10.215 headword duy nhất/10.236 bản ghi headword, 11.831 vocab**. IPA hai giọng 10.236/10.236, ví dụ song ngữ và nguồn 11.831/11.831. Audio URL US/UK **6.202/10.236** mỗi giọng; thiếu US 4.034, UK 3.011 theo ngưỡng 90%. Thiếu 18 đề theo ngưỡng 300, 35 theo tổng 317, 89 theo phân bổ từng loại, 6.720 câu; fingerprint thiếu/trùng/sai lệch đều 0.
- Bohr hoàn thành re-review Full032 Q1–146, bốn finding cũ đã được sửa, chưa kết luận PASS. Đã giao tiếp tục Q147–200, hoàn thiện blind answers rồi review độc lập Reading013. AR011/L006 chờ xác minh revision và phản biện, Mini016 và S1 gap-003 đang authoring. Native SW schema live, admin sample/media và các chỉ tiêu còn thiếu vẫn pending. Goal active.
## Cập nhật 26/11/2026, 10:36 ICT — S1 gap-002 và audio

- S1 gap-002 đã preflight live 97 lemma không trùng, strict seed 97/97, exit 0. Readback 16 trường/97 từ khớp, reviewed=false và thiếu audio cả hai giọng; receipt `content/_reports/s1-gap-002-live-verified.json`, SHA256 `f2aeb67cc4855079f025382977d5c2dcfd18710274ce65c8a734be530382a044`. A2 3/B1 35/B2 59, 194 ví dụ song ngữ.
- Words-missing-005 partial-022 upload 64 MP3/32 lemma, 314.400 byte. Readback 32 owner URL và 64 asset khớp manifest. Tổng 864/1.200 MP3 đã xác minh. Session 33936, 89973, 4711 còn chạy tại lần poll.
- QA live `content/_reports/qa-live-2026-11-26-1036.log` exit 0: **282 đề (171 published, 111 draft), 18.280 câu, 7.291 nhóm, 10.215 headword duy nhất/10.236 bản ghi headword, 11.831 vocab**. IPA hai giọng 10.236/10.236, ví dụ và nguồn 11.831/11.831. Audio URL US/UK **6.170/10.236** mỗi giọng; thiếu US 4.066, UK 3.043 theo ngưỡng 90%. Thiếu 18 đề theo ngưỡng 300, 35 theo tổng 317, 89 theo từng loại, 6.720 câu; fingerprint thiếu/trùng/sai lệch đều 0.
- Full032 đã sửa 4/4 findings, revision `c5bd40c84871ea4f4ee7aea538f923ac9c0e35d6fe13564e45c2bfd126daa9d1`, strict validation/dry-run PASS; Bohr được giao re-review 200 câu. IELTS L006 revision `7024a17f32ead545b0be0038e8a26fa9a9e5e1368621dbea9f296844ae36db22` bổ sung 10 biến thể đáp án cho 8 câu, strict PASS; Hume được giao bổ sung biến thể AR011 Q22 rồi re-review L006. SHA blind pack cả hai khớp. Reading013 đã có file local, chưa xác minh kết quả agent. Peirce tiếp tục author gap-003; chưa có batch hoàn chỉnh, 930 headword canonical thiếu expanded record/DB, canonical A2/B1/B2 còn thiếu 357. Native SW schema live, admin sample/media và các chỉ tiêu chưa đạt vẫn pending. Goal active.

## Cập nhật 26/11/2026, 10:31 ICT — Listening007, audio và S1

- Listening007 revision `05074563b54c1d9180211cde026b12264cf94a5dfe5a309432b9d025854659aa` qua blind review 100/100, strict seed 0 lỗi (exit 0), sync QA 2/2, live readback 54 nhóm/100 câu/1.503 trường khớp; draft, admin sample và media pending. Có ghi chú nhẹ Q11/Q20/Q28/Q59–61, không có đáp án ngang bằng.
- QA live sau seed: **282 đề (171 published, 111 draft), 18.280 câu, 7.291 nhóm**, TOEIC Listening 7/15. Thiếu 18 đề theo ngưỡng 300, 35 theo tổng 317, 89 theo từng loại, 6.720 câu. Fingerprint thiếu/trùng/sai lệch đều 0.
- Words-missing-005 partial-021 xác minh live 32 MP3/16 lemma (159.072 byte), 32 asset/16 owner URL khớp manifest. Tổng 800/1.200 MP3 đã xác minh. QA `content/_reports/qa-live-2026-11-26-1029.log` và QA sau seed: audio URL US/UK **6.138/10.139** mỗi giọng, thiếu US 4.001 và UK 2.988 theo ngưỡng 90%. Cả ba session audio 33936, 89973, 4711 được poll, còn chạy tại lần quan sát.
- Full032 blind review 200/200, cần sửa Q22 mơ hồ và Q54/Q60/Q78; Hume đang sửa. IELTS AR011 và L006 grade PASS 40/40 mỗi đề; AR011 Q22 còn thiếu biến thể “a glossary”, L006 còn 6 biến thể hợp lệ cần bổ sung, Bohr đang sửa L006. Hilbert soạn Reading013. Các đề chưa seed không tính vào live.
- Peirce hoàn thành S1 gap-002 local 97 headword A2 3/B1 35/B2 59, 194 ví dụ, IPA US/UK 100% có nguồn, strict 0 lỗi, pipeline 15/15 và validator 25/25 PASS; SHA256 `f2aeb67cc4855079f025382977d5c2dcfd18710274ce65c8a734be530382a044`. Chưa seed. Peirce tiếp tục gap-003, sáu từ chưa phân loại, canonical thiếu 357. Native SW schema live, admin sample/media và các chỉ tiêu thiếu vẫn pending. Goal active.

## Cập nhật 26/11/2026, 10:24 ICT — S1, audio và phản biện đề

- QA live `content/_reports/qa-live-2026-11-26-1024.log` exit 0: **281 đề (171 published, 110 draft), 18.180 câu, 7.237 nhóm**. Thiếu 19 đề theo ngưỡng 300, 36 theo tổng 317, 90 theo từng loại, 6.820 câu. Fingerprint thiếu/trùng/sai lệch đều 0.
- S1 gap-001 seed strict 54 headword (A2 16/B1 21/B2 17), 108 ví dụ song ngữ; live readback 54/54 khớp 16 trường, reviewed=false. Receipt `content/_reports/s1-gap-001-live-verified.json`. Tổng live 10.118 headword duy nhất/10.139 bản ghi headword, 11.734 vocab. IPA hai giọng 10.139/10.139, ví dụ và nguồn 11.734/11.734. Audio URL US/UK 6.122/10.139 mỗi giọng; thiếu US 4.017, UK 3.004 theo ngưỡng 90%.
- Words-missing-005 partial-019/020 đã xác minh live 64 MP3/32 lemma; tổng batch 768/1.200 MP3. 54 từ mới chờ batch kế tiếp.
- Bốn đề local đã qua strict validation/dry-run (380 câu): AR011 revision 93b4d460…, Full032 900c3070…, Listening007 05074563…, IELTS L006 f3a284ce…. Đã xác minh SHA256 của bốn blind pack lúc 10:26 và giao Hilbert re-review AR011 rồi L006, Bohr review Full032, Hume review Listening007. Chưa tính các đề này vào live.
- Canonical S1 còn thiếu A2 59/B1 97/B2 201 và 6 headword chưa phân loại trong pool local; phân bổ curriculum có estimate, cần evidence bổ sung. Peirce tiếp tục kiểm tra. Native SW schema live, admin sample/media, audio và các chỉ tiêu thiếu vẫn pending. Goal active.

## Cập nhật 26/11/2026, 10:18 ICT — Full031, Mini015 và audio từ vựng

- QA live `content/_reports/qa-live-2026-11-26-1018.log` exit 0: **281 đề (171 published, 110 draft), 18.180 câu, 7.237 nhóm**. Thiếu 19 đề theo ngưỡng 300, 36 theo tổng 317, 90 theo từng loại và 6.820 câu. Full 31/62, Mini 15/30, Reading 12/15. Fingerprint thiếu/trùng/sai lệch đều 0.
- Full031 revision `0174043218b994a36597dd21033277c3d6a5d135a0cfa697254181737bfeaedc` qua blind re-review 200/200, đã sửa cả sáu phát hiện, strict seed 0 lỗi, QA sync 2/2; live readback 103 nhóm/200 câu/2.839 trường khớp. Mini015 revision `962ffc34021090d255948acf77bdabdf4389c52b7aef0aa0ced589576b79ac71` qua blind review 100/100, strict seed 0 lỗi, QA sync 2/2; live readback 61 nhóm/100 câu/1.660 trường khớp. Có bốn ghi chú biên tập nhỏ Q65/Q66/Q67/Q95; không có đáp án thay thế tương đương. Cả hai draft, admin sample và audio/ảnh thực tế pending.
- Words-missing-005 partial-018 xác minh live 32 MP3/16 lemma (146.256 byte), owner URL, metadata và checksum khớp; tổng 704/1.200 MP3. Audio URL US/UK **6.090/10.085** mỗi giọng; thiếu US 3.995, UK 2.987 theo ngưỡng 90%. IPA và ví dụ/nguồn giữ đủ.
- Bohr được giao tiếp tục IELTS Listening006; Hilbert soạn TOEIC Listening007; Hume đang sửa biến thể AR011 Q21 và soạn Full032; Peirce tiếp tục S1. Native SW schema live, admin sample/media và các chỉ tiêu chưa đạt vẫn pending. Goal active.

## Cập nhật 26/11/2026, 10:14 ICT — Reading012 và audio từ vựng

- QA live `content/_reports/qa-live-2026-11-26-1014.log` exit 0: **279 đề (171 published, 108 draft), 17.880 câu, 7.073 nhóm**. Thiếu 21 đề theo ngưỡng 300, 38 theo tổng 317, 92 theo từng loại và 7.120 câu. Reading 12/15. Fingerprint thiếu/trùng/sai lệch đều 0.
- Reading012 revision `e0fca02e5d98c6dcc19dce55567ce515e4983d0b3d20b69b707cc48ebac9ecdd` qua blind review 100/100, strict seed 0 lỗi, QA sync 2/2; live readback 49 nhóm/100 câu/1.503 trường khớp. Draft, admin sample pending.
- Words-missing-005 partial-016 và partial-017 đã xác minh live; partial-017 gồm 32 MP3/16 lemma (133.008 byte), owner URL, metadata và checksum khớp. Tổng 672/1.200 MP3. Audio URL US/UK **6.074/10.085** mỗi giọng; thiếu US 4.011, UK 3.003 theo ngưỡng 90%. IPA 10.085/10.085 hai giọng, ví dụ và nguồn 11.680/11.680. Ba session tạo audio 33936, 89973, 4711 đã poll và đang chạy.
- Full031 và Mini015 đang phản biện độc lập; Hume được giao xác minh biến thể đáp án Q21 của IELTS AR011, tạo revision và soạn Full032. Peirce tiếp tục S1. Native SW schema live, admin sample/media và các chỉ tiêu chưa đạt vẫn pending. Goal active.

## Cập nhật 26/11/2026, 10:07 ICT — Audio và phản biện đề

- QA live `content/_reports/qa-live-2026-11-26-1006.log` exit 0: **278 đề (171 published, 107 draft), 17.780 câu, 7.024 nhóm**. Thiếu 22 đề theo ngưỡng 300, 39 theo tổng 317, 93 theo từng loại và 7.220 câu. Fingerprint thiếu/trùng/sai lệch đều 0.
- Words-missing-005 partial-015 upload và xác minh live 64 MP3/32 lemma (288.624 byte), owner URL, metadata và checksum khớp toàn bộ. Tổng 608/1.200 file xác minh. Audio URL US/UK **6.042/10.085** mỗi giọng; thiếu US 4.043, UK 3.035 theo ngưỡng 90%. Ba session tạo audio vẫn chạy; manifest lessons004 53/80, Full009 35/54.
- Full031 blind review 200/200 câu, phát hiện mâu thuẫn lịch diễn giả Q154 và 5 điểm biên tập nhỏ Q27/30/38/118/165. Bohr được giao sửa và tạo revision mới. Reading012 hoàn tất authoring 100 câu, strict validation/dry-run PASS, revision `e0fca02e5d98c6dcc19dce55567ce515e4983d0b3d20b69b707cc48ebac9ecdd`; Hilbert được giao blind review. IELTS AR011 đã có revision mới `dfd0edf60c1c574732cb13bbc52af3d54bd804cac49a9596d67ec7703923e855`, chờ re-review độc lập sau Reading012. Hume tiếp tục Mini015; Peirce tiếp tục S1. Các đề chưa seed không tính vào live. Native SW schema, admin sample/media và các chỉ tiêu thiếu vẫn pending. Goal active.

## Cập nhật 26/11/2026, 10:03 ICT — Listening006, audio và S1

- QA live `content/_reports/qa-live-2026-11-26-1003.log` exit 0: **278 đề (171 published, 107 draft), 17.780 câu, 7.024 nhóm**. Thiếu 22 đề theo ngưỡng 300, 39 theo tổng 317, 93 theo từng loại và 7.220 câu. TOEIC Listening 6/15. Fingerprint thiếu/trùng/sai lệch đều 0.
- Listening006 revision `85e1196d35613c28775d59f19ac195224e91ac425da1ffce93d5ade547f0ae15` qua re-review độc lập 100/100, strict seed 0 lỗi, QA sync 2/2; live readback 54 nhóm/100 câu/1.503 trường khớp. Draft, admin sample và media pending; hai ghi chú nhỏ Q12/Q63 không ảnh hưởng đáp án.
- Words-missing-005 partial-014 upload và đọc lại 32 MP3/16 lemma (167.712 byte), owner URL, metadata và checksum đều khớp; tổng 544/1.200 file xác minh. Audio URL US/UK **6.010/10.085** mỗi giọng, thiếu US 4.075 và UK 3.067 theo ngưỡng 90%. Generator 33936 đã poll, báo 576/1.200 file đã tạo, hai session 89973/4711 còn chạy.
- IELTS AR011 blind review 40/40, grade PASS; Q20/Q22 cần bổ sung biến thể đáp án phù hợp chứng cứ, Hume sửa rồi soạn Mini015. Hilbert được giao review Full031, Bohr tiếp tục Reading012. S1 local 10.575 headword, đủ POS, IPA hai giọng 100% gồm 93 US/246 UK fallback chưa duyệt; phân bổ chương trình đạt các ngưỡng, canonical CEFR vẫn thiếu A2 59/B1 97/B2 201, 8 chưa xác định. Pipeline 15/15, validator 25/25, strict expanded 10.135 record 0 lỗi; 4.736 lỗi legacy còn cần xử lý. Peirce tiếp tục S1. Native SW schema live, admin sample/media và các chỉ tiêu chưa đạt vẫn pending. Goal active.

## Cập nhật 26/11/2026, 09:58 ICT — Audio và đề chờ phản biện

- QA live `content/_reports/qa-live-2026-11-26-0958.log` exit 0: **277 đề (171 published, 106 draft), 17.680 câu, 6.970 nhóm**. Thiếu 23 đề theo ngưỡng 300, 40 theo tổng 317, 94 theo từng loại và 7.320 câu. Fingerprint thiếu/trùng/sai lệch đều 0.
- Words-missing-005 partial-013: kiểm định local, preflight không collision, upload 32 MP3/16 lemma và đọc lại live; toàn bộ 183.696 byte, checksum, 32 media_asset và 16 owner URL khớp manifest. Tổng batch xác minh 512/1.200 MP3. Audio URL US/UK **5.994/10.085** mỗi giọng; thiếu US 4.091, UK 3.083 theo ngưỡng 90%. IPA hai giọng đủ 10.085/10.085, ví dụ song ngữ và nguồn đủ 11.680/11.680. Ba session tạo audio 33936, 89973, 4711 đã được poll, còn chạy.
- Listening006 sửa Q39/Q93, strict dry-run PASS, revision `85e1196d35613c28775d59f19ac195224e91ac425da1ffce93d5ade547f0ae15`; Hume được giao re-review độc lập. Full031 authoring 200 câu, strict validation/dry-run PASS, revision `de16e4956ee1bb60acd9714ee14ac3b767583502dff9df1f85a3719ddadd97ce`, chờ blind review. Hilbert được giao review IELTS AR011 (40 câu); Bohr tiếp tục Reading012, Peirce tiếp tục S1. Đề local chưa seed chưa tính vào QA live. Native SW schema, admin sample, media và các chỉ tiêu chưa đạt vẫn pending. Goal active.

## Cập nhật 26/11/2026, 09:53 ICT — Audio và phản biện đề thi

- QA live `content/_reports/qa-live-2026-11-26-0953.log` exit 0: **277 đề, 17.680 câu, 6.970 nhóm**; thiếu 23 đề theo ngưỡng 300, 40 theo tổng 317, 94 theo từng loại và 7.320 câu. Fingerprint thiếu/trùng/sai lệch đều 0.
- Words-missing-005 partial-012 đã kiểm định local, preflight, upload và đọc lại 32 MP3/16 lemma (164.832 byte), owner URL, metadata và checksum đều khớp. Tổng 480/1.200 file xác minh; audio URL US/UK **5.978/10.085** mỗi giọng, thiếu US 4.107 và UK 3.099 theo ngưỡng 90%. Ba session tạo audio vẫn chạy ở lần poll; manifest từ vựng chưa có thêm cặp hoàn chỉnh sau partial-012.
- Listening006 blind review 100 câu, phát hiện Q39 có thể mơ hồ về số người/chỗ ngồi và Q93 cần chỉnh wording. Hilbert đang sửa và chuẩn bị revision mới để re-review độc lập. IELTS AR011 hoàn tất authoring 40 câu, strict validation/dry-run PASS, revision `f3e66ba12b536948279d94c30b9a0322216f6e864bbfdc160dd2e526cfd25513`, chờ review. Hume tiếp tục Full031, Bohr được giao Reading012, Peirce tiếp tục S1. Hai đề local chưa seed. Native SW schema live, admin sample/media và các chỉ tiêu thiếu vẫn pending. Goal active.

## Cập nhật 26/11/2026, 09:50 ICT — VSTEP008 và audio từ vựng

- QA live `content/_reports/qa-live-2026-11-26-0950.log` exit 0: **277 đề (171 published, 106 draft), 17.680 câu, 6.970 nhóm**. Thiếu 23 đề theo ngưỡng 300, 40 theo tổng 317, 94 theo từng loại và 7.320 câu. VSTEP 8/15; các loại khác giữ nguyên. Fingerprint thiếu/trùng/sai lệch đều 0.
- VSTEP008 revision `56c54b87ecb77bcfd4a0d81b4909e8b7433f197477d305b652af687418e6dbf7` qua blind review 75/75, strict seed 0 lỗi, QA sync 2/2; live readback 18 nhóm/75 câu/1.016 trường khớp. Draft, admin sample và audio pending; còn ghi chú biên tập và độ khó distractor.
- Words-missing-005 partial-011 upload và xác minh live 32 MP3/16 lemma (172.896 byte), owner URL, metadata, checksum đều khớp; tổng 448/1.200 file xác minh. Audio URL US/UK **5.962/10.085** mỗi giọng, thiếu US 4.123 và UK 3.115 theo ngưỡng 90%. Headword, IPA và ví dụ/nguồn giữ nguyên. Ba session tạo audio đã poll và còn chạy.
- Listening006 authoring 100/100, strict validation/dry-run PASS, fingerprint cục bộ không trùng; revision `3814b8cbc01b71eac108c2658e8775315fd700aabd58ddfc6b998b332cfb9f66` giao Hilbert blind review. Bohr soạn IELTS AR011, Hume soạn Full031, Peirce tiếp tục S1. Chưa tính đề local chưa seed. Native SW schema live, admin sample/media và các chỉ tiêu thiếu vẫn pending. Goal active.

## Cập nhật 26/11/2026, 09:45 ICT — TOEIC Mini014 và audio từ vựng

- QA live `content/_reports/qa-live-2026-11-26-0945.log` exit 0: **276 đề (171 published, 105 draft), 17.605 câu, 6.952 nhóm**. Thiếu 24 đề theo ngưỡng 300, 41 theo tổng 317, 95 theo từng loại và 7.395 câu. TOEIC mini 14/30; các loại khác giữ nguyên. Fingerprint thiếu/trùng/sai lệch đều 0.
- Mini014 revision `a8e13a08fcd7d71db3573972b7a3e83a236911f812152879b533caf932fd51ee` qua re-review độc lập 100/100, strict seed 0 lỗi, sync QA 2/2; live readback 61 nhóm/100 câu/1.660 trường khớp. Draft, admin sample và media pending. Slug legacy `qe-mini-reading-014` chứa đúng cấu trúc mini 50 Listening/50 Reading; còn ghi chú nhẹ về distractor.
- Words-missing-005 partial-009/010 upload và xác minh live 64 MP3/32 lemma (329.376 byte), URL owner, metadata và checksum khớp toàn bộ; tổng 416/1.200 file xác minh. Audio URL US/UK **5.946/10.085** mỗi giọng, thiếu US 4.139 và UK 3.131 theo ngưỡng 90%. Headword, IPA và ví dụ/nguồn giữ nguyên. Ba session tạo audio còn chạy tại lần poll 09:44.
- VSTEP008 authoring 75/75, strict validation/dry-run PASS, fingerprint cục bộ không trùng; revision `56c54b87ecb77bcfd4a0d81b4909e8b7433f197477d305b652af687418e6dbf7` giao Hilbert blind review. Hume soạn Full031, Bohr soạn Listening006, Peirce tiếp tục S1. Các đề local chưa seed không tính vào live. Native SW schema live, admin sample/media và các mục tiêu còn thiếu vẫn pending. Goal active.

## Cập nhật 26/11/2026, 09:40 ICT — TOEIC Full030, audio và S1

- QA live `content/_reports/qa-live-2026-11-26-0940.log` exit 0: **275 đề (171 published, 104 draft), 17.505 câu, 6.891 nhóm**. Thiếu 25 đề theo ngưỡng 300, 42 theo tổng 317, 96 theo từng loại và 7.495 câu. TOEIC full 30/62, mini 13/30, listening 5/15, reading 11/15, SW 0/10, VSTEP 7/15, IELTS AR 10/15, IELTS Listening 5/15. Fingerprint thiếu/trùng/sai lệch đều 0.
- Full030 revision `2f0fbf3fa265c8c8074e6b02a14120989e8110c0e7d71c2a86ad2ace35658717` qua re-review độc lập 200/200, grade PASS, strict seed 0 lỗi, QA sync 2/2; live readback 103 nhóm/200 câu/2.839 trường khớp. Draft, admin sample và media pending; còn ghi chú nhẹ Q158 và độ khó distractor.
- Words-missing-005 partial-008 xác minh live 32 MP3/16 lemma, 156.336 byte, 32 media_asset và 16 owner URL khớp manifest. Tổng batch 352/1.200 file. Audio URL US/UK **5.914/10.085** mỗi giọng; thiếu US 4.171, UK 3.163 theo ngưỡng 90%. Headword 10.064, IPA hai giọng 10.085/10.085, ví dụ song ngữ và nguồn 11.680/11.680. Chưa có cặp mới cho partial-009 tại lần đọc manifest; cả ba session tạo audio 33936, 89973, 4711 đã poll và còn chạy.
- S1 local: 10.567 headword duy nhất, 100% IPA sau fallback (US 93, UK 246 trường ước tính reviewed=false), 800 từ specialty có bằng chứng NAWL/BSL, pipeline 14/14 PASS; thiếu phân bổ A2/B1/B2 và 8 CEFR chưa xác định. Báo cáo `content/_reports/s1-allocation-20261126-resolution.json`. Đã giao Peirce tiếp tục xử lý; chưa tính pool S1 vào live.
- Mini014 sửa đủ 4 finding, revision `a8e13a08fcd7d71db3573972b7a3e83a236911f812152879b533caf932fd51ee`, strict dry-run PASS; Hilbert re-review, Bohr soạn Listening006, Hume soạn VSTEP008. Native SW schema live, admin sample/media và các chỉ tiêu thiếu vẫn pending. Goal active.

## Cập nhật 26/11/2026, 09:33 ICT — IELTS Listening005 và audio từ vựng

- QA live `content/_reports/qa-live-2026-11-26-0933.log` exit 0: **274 đề (171 published, 103 draft), 17.305 câu, 6.788 nhóm**. Thiếu 26 đề theo ngưỡng 300, 43 theo tổng 317, 97 theo từng loại và 7.695 câu. TOEIC full 29/62, mini 13/30, listening 5/15, reading 11/15, part 90/70, SW 0/10; VSTEP 7/15, IELTS AR 10/15, IELTS Listening 5/15. Fingerprint thiếu/trùng/sai lệch đều 0.
- IELTS Listening005 revision `93156496465e5fd4ae29bfb7a520dfc6578ed93fb3fab63eb85ffe5456a308f5`: re-review độc lập 40/40, grade PASS, strict seed 0 lỗi, sync QA 2/2, live readback 4 nhóm/40 câu/535 trường khớp (`content/_reports/qe-ielts-l-005-live-verified.json`). Q4/Q26/Q34 có đầy đủ biến thể đã bổ sung. Draft; admin sample và audio pending, còn ghi chú về độ khó.
- Words-missing-005 partial-007: xác minh local/preflight, upload và tải lại 64 MP3/32 lemma, 344.784 byte, 64 media_asset và owner URL khớp toàn bộ. Tổng batch đã xác minh 320/1.200 file. Audio URL US/UK **5.898/10.085** mỗi giọng; thiếu US 4.187, UK 3.179 theo ngưỡng 90%. Headword 10.064, IPA hai giọng 10.085/10.085, ví dụ song ngữ và nguồn 11.680/11.680 dòng.
- Full030 đã sửa 6 finding, revision `2f0fbf3fa265c8c8074e6b02a14120989e8110c0e7d71c2a86ad2ace35658717`, strict dry-run 200 câu/0 lỗi. Mini014 (`qe-mini-reading-014`) hoàn tất authoring 100 câu, revision `8afd71ccc294f73cff93e15bdd78fca0161d7f4663590abb5f590542cdefb030`, strict dry-run PASS. Đã giao Hilbert re-review Full030, Bohr blind review Mini014 và Hume soạn VSTEP008; Peirce tiếp tục S1. Chưa tính 300 câu local này vào live.
- Listening recovery batch-004 session 89973 đã poll thành công, còn chạy; trước đó manifest 44/80. Full009 và words batch-005 manifest tiến triển. Native SW schema live chưa có, admin sample/media và chỉ tiêu thiếu vẫn pending. Goal active.

## Cập nhật 26/11/2026, 09:30 ICT — TOEIC Full029 và S1

- QA live `content/_reports/qa-live-2026-11-26-0930.log` exit 0: **273 đề (171 published, 102 draft), 17.265 câu, 6.784 nhóm**. Thiếu 27 đề theo ngưỡng 300, 44 theo tổng 317, 98 theo từng loại và 7.735 câu. TOEIC Full 29/62. Fingerprint thiếu/trùng/sai lệch đều 0. Audio URL US/UK 5.866/10.085 mỗi giọng; thiếu US 4.219, UK 3.211 theo ngưỡng 90%.
- Full029 revision `889de51b4b40874de17e295c3fb76f2d9e87efd36652389ba9a970c9924f3289` qua re-review độc lập 200/200, grade PASS, strict seed 0 lỗi, sync QA 2/2; live readback 103 nhóm/200 câu/2.839 trường khớp. Draft; admin sample, hình ảnh và audio pending, còn ghi chú nhẹ Q77/Q148 và độ khó distractor.
- Full030 review độc lập phát hiện Q48 ambiguity và 5 finding Q65/Q91/Q118/Q154/Q193; giao Bohr chỉnh và tạo revision mới. Hilbert re-review IELTS Listening005; Hume soạn Mini014.
- S1 subagent báo cáo POS 10.556/10.560 (4 từ non, multi, neo, capita chưa xác định); IPA có nguồn US 10.467, UK 10.312; bổ sung reviewed=false US 93, UK 247, tổng US 10.560 và UK 10.559. Còn multi UK và cần xử lý dino US, phân bổ CEFR/specialty; pipeline tests 13/13 PASS. Giao Peirce tiếp tục audit. Native SW schema live, admin sample/media và chỉ tiêu còn thiếu giữ nguyên. Goal active.

## Cập nhật 26/11/2026, 09:27 ICT — Kiểm kê live, audio từ vựng và đề chờ review

- QA live `content/_reports/qa-live-2026-11-26-0927.log` exit 0: **272 đề (171 published, 101 draft), 17.065 câu, 6.681 nhóm**; thiếu 28 đề theo ngưỡng 300, 45 theo tổng 317, 99 theo từng loại và 7.935 câu. TOEIC full 28/62, mini 13/30, listening 5/15, reading 11/15, part 90/70, SW 0/10; VSTEP 7/15, IELTS AR 10/15, IELTS Listening 4/15. Fingerprint thiếu/trùng/sai lệch đều 0.
- Words-missing-005 partial-005/006 đã kiểm định và xác minh live thêm 96 MP3/48 lemma; riêng 006 64 MP3/32 lemma, 329.520 byte, checksum, 64 media_asset và 32 owner URL khớp manifest. Tổng batch xác minh 256/1.200 file. Audio URL US/UK **5.866/10.085** mỗi giọng, thiếu US 4.219 và UK 3.211 theo ngưỡng 90%. IPA hai giọng 10.085/10.085, 10.064 headword phân biệt, ví dụ song ngữ và nguồn 11.680/11.680. Các chỉ tiêu số lượng khác tiếp tục đạt.
- Full029 đã sửa 7 finding, strict dry-run 200 câu, revision `889de51b4b40874de17e295c3fb76f2d9e87efd36652389ba9a970c9924f3289`; Full030 authoring 200 câu, strict dry-run PASS, revision `d941ddcadb09960fd4376764f0b1a18328469d9b4cd79c7fa88d62afb4c11a13`. Đã giao Hilbert và Bohr blind review độc lập; Hume soạn Mini014.
- IELTS Listening005 đã sửa Q4/Q25/Q26/Q34/Q36/Q39, strict dry-run 40 câu, 0 lỗi; revision `93156496465e5fd4ae29bfb7a520dfc6578ed93fb3fab63eb85ffe5456a308f5`, blind SHA `1d6f52b1ceb3192f5c736db2e3f8aa78f415190fb6d1c760b9836955ccc1ba21`, chờ re-review độc lập. Chưa tính 440 câu local vào DB.
- Sessions 33936 và 4711 xác nhận còn chạy; manifest mới nhất lần lượt 262/1.200 file từ vựng và 7/54 nhóm Full009. Listening recovery batch-004 manifest 43/80, lần poll trước bị chặn nên chưa xác nhận trạng thái session 89973. S1 POS/IPA còn đang xử lý; native SW live chưa có schema, admin sample/media và các chỉ tiêu chưa đạt vẫn pending. Goal active.

## Cập nhật 26/11/2026, 09:14 ICT — IELTS AR010, Reading011, VSTEP007 và audio

- QA live `content/_reports/qa-live-2026-11-26-0914.log` exit 0: **272 đề (171 published, 101 draft), 17.065 câu, 6.681 nhóm**. Thiếu 28 đề theo ngưỡng 300, 45 theo tổng 317, 99 theo phân bổ từng loại và 7.935 câu. TOEIC full 28/62, mini 13/30, listening 5/15, reading 11/15, part 90/70, SW 0/10; VSTEP 7/15, IELTS AR 10/15, IELTS Listening 4/15. Fingerprint thiếu/trùng/sai lệch đều 0.
- IELTS AR010, Reading011 và VSTEP007 qua re-review độc lập đúng revision (215/215 câu), strict seed 0 lỗi, QA sync 6/6 và live readback lần lượt 521, 1.503 và 1.016 trường khớp; receipts `content/_reports/qe-{ielts-ar-010,reading-011,vstep-007}-live-verified.json`. Ba đề ở trạng thái draft, admin sample và media liên quan pending; Reading011 có ghi chú về độ khó Part 7.
- Batch words-missing-005 partial-001–004 đã kiểm định, upload và xác minh live 160 MP3/80 lemma; riêng partial-004 là 64 MP3/32 lemma, 286.320 byte, khớp checksum, owner URL và media_asset. Audio URL US/UK **5.818/10.085** mỗi giọng; thiếu US 4.267 và UK 3.259 theo ngưỡng 90%. IPA DB đủ 10.085/10.085 dòng, 10.064 headword phân biệt, 11.680/11.680 dòng có hai ví dụ song ngữ và nguồn. Các chỉ tiêu số lượng khác tiếp tục đạt.
- S1 riêng: 10.262/10.560 có cả IPA, thiếu US 93 và UK 248, thiếu POS 220; phân bổ CEFR còn lệch. Full029 strict dry-run 200 câu, 0 lỗi, revision `11eab41dd96c3e5841bae4dd96648c1067f076739702abccdc909db2ee347f48`, đang phản biện độc lập. Subagent tiếp tục Full030 và IELTS Listening005; sessions 33936 và 89973 được poll còn chạy, manifest lần lượt 160/1.200 và 40/80. Native SW schema live chưa có, admin sample/media và các chỉ tiêu chưa đạt vẫn pending. Goal active.

## Cập nhật 26/11/2026, 08:55 ICT — Full028, VSTEP006, IELTS Listening004 và audio

- QA live `content/_reports/qa-live-2026-11-26-0855.log` exit 0: **269 đề (171 published, 98 draft), 16.850 câu, 6.611 nhóm**. Thiếu 31 đề theo ngưỡng 300, 48 theo tổng 317, 102 theo phân bổ loại và 8.150 câu. TOEIC full 28/62, mini 13/30, listening 5/15, reading 10/15, part 90/70, SW 0/10; VSTEP 6/15, IELTS AR 9/15, IELTS Listening 4/15. Fingerprint thiếu/trùng/sai lệch đều 0.
- Ba đề mới qua review độc lập 315/315, strict seed 0 lỗi, đồng bộ 6/6 bản ghi QA và live readback: Full028 2.839 trường/103 nhóm/200 câu, VSTEP006 1.016 trường/18 nhóm/75 câu, IELTS Listening004 535 trường/4 nhóm/40 câu. Receipts `content/_reports/qe-{full-028,vstep-006,ielts-l-004}-live-verified.json`. VSTEP006 và IELTS Listening004 đã re-review revision mới; các biến thể đáp án IELTS Q2/Q4/Q28/Q30/Q38 đã có trong answer_data. Cả ba draft, admin sample và media pending; còn ghi chú nhỏ về distractor, độ dài bài và độ khó phân biệt.
- Batch words-missing-004 đã hoàn thành 1.200/1.200 MP3/600 lemma. Partial-027–030 đã xác minh live 112 MP3/56 lemma; riêng 029 và 030 lần lượt 166.272 và 72.192 byte, toàn bộ checksum, URL owner và media_asset khớp. Audio URL US/UK **5.738/10.085** mỗi giọng; thiếu US 4.347 và UK 3.339 theo ngưỡng 90%. Headword 10.064 phân biệt, IPA hai giọng 10.085/10.085 dòng; ví dụ song ngữ và nguồn 11.680/11.680 dòng.
- Batch words-missing-005 chọn 600 lemma còn thiếu hai giọng, input SHA 996b98988fdcf8c2b89f9d8ea37b55095de01b77fd0baa4c23f23b0f1e639fd2. Session 33936 đang chạy; listening batch-004 session 89973 còn chạy, manifest 35/80. S1 riêng 10.254/10.560 có cả IPA, thiếu US 93 và UK 256. Subagent tiếp tục Full029, Reading011, IELTS AR010 và IPA S1. Native SW live chưa có schema, goal active.
## Cập nhật 26/11/2026, 08:40 ICT — Audio từ vựng

- QA live `content/_reports/qa-live-2026-11-26-0840.log` exit 0: **266 đề / 16.535 câu**, fingerprint thiếu/trùng/sai lệch đều 0. Audio US/UK **5.682/10.085** mỗi giọng; thiếu US 4.403 và UK 3.395 theo ngưỡng 90%.
- Partial-026 xác minh đủ 32 MP3/16 lemma, 151.296 byte; toàn bộ hash, 32 media_asset và 16 owner URL khớp manifest. Receipt `content/_reports/words-missing-004-partial-026-live-verified.json`. Tổng batch đã xác minh 1.088/1.200 MP3. Session 2946 và 89973 còn chạy ở lần poll cuối. Goal vẫn active.

## Cập nhật 26/11/2026, 08:38 ICT — VSTEP005, IELTS Academic Reading009

- QA live `content/_reports/qa-live-2026-11-26-0838.log` exit 0: **266 đề (171 published, 95 draft), 16.535 câu, 6.486 nhóm**; thiếu 34 đề theo ngưỡng 300, 51 theo tổng 317, 105 theo từng loại và 8.465 câu. VSTEP 5/15, IELTS Academic Reading 9/15. Fingerprint thiếu/trùng/sai lệch đều 0.
- VSTEP005 và IELTS AR009 qua review độc lập 75/75 và 40/40, strict seed 0 lỗi, QA sync 2/2 mỗi đề. Live readback VSTEP 1.016 trường/18 nhóm và IELTS 521 trường/3 nhóm; receipts `content/_reports/qe-vstep-005-live-verified.json`, `content/_reports/qe-ielts-ar-009-live-verified.json`. IELTS Q12 bổ sung `new screens`, revision mới được re-review. Hai đề ở trạng thái draft; admin sample và audio (VSTEP) pending.
- Partial-025 đã tải lại và đối chiếu 64 MP3/32 lemma, 310.080 byte, đủ 64 media_asset và 32 owner URL. Tổng batch 1.056/1.200 MP3 đã xác minh. Audio URL US/UK **5.666/10.085** mỗi giọng, thiếu US 4.419 và UK 3.411 theo ngưỡng 90%. Headword, IPA DB, ví dụ/nguồn và các chỉ tiêu khác giữ nguyên.
- Hume đang soạn Full028, Hilbert soạn VSTEP006, Bohr soạn IELTS Listening004, Peirce tiếp tục S1 IPA. Native SW live chưa đạt; goal active.

## Cập nhật 26/11/2026, 08:32 ICT — TOEIC Full027, Reading010, Listening005

- QA live `content/_reports/qa-live-2026-11-26-0832.log` exit 0: **264 đề (171 published, 93 draft), 16.420 câu, 6.465 nhóm**. Thiếu 36 đề theo ngưỡng 300, 53 theo tổng 317, 107 theo từng loại và 8.580 câu. TOEIC full 27/62, mini 13/30, listening 5/15, reading 10/15, part 90/70, SW 0/10; THPT 25/25, VSTEP 4/15, IELTS AR 8/15, IELTS Listening 3/15, placement 5/5, grammar 44/20, vocab 30/20.
- Ba đề mới qua kiểm định độc lập (400/400 câu), seed strict 0 lỗi, đồng bộ QA 2/2 mỗi đề và đối chiếu live: Full027 2.833 trường/103 nhóm/200 câu, Reading010 1.503 trường/49 nhóm/100 câu, Listening005 1.503 trường/54 nhóm/100 câu. Receipts `content/_reports/qe-{full-027,reading-010,listening-005}-live-verified.json`. Cả ba ở trạng thái draft, chờ admin/media.
- Headword 10.064 lemma phân biệt, 10.085/10.085 dòng đủ IPA US/UK, 11.680/11.680 dòng đủ ví dụ song ngữ/nguồn. Audio URL US/UK 5.634/10.085 mỗi giọng; thiếu US 4.451 và UK 3.443 theo ngưỡng 90%. Fingerprint thiếu/trùng/sai lệch đều 0. Partial-023/024 đã kiểm định, upload và đọc lại 64 MP3/32 lemma; tổng batch 992/1.200 file đã xác minh. QA live chỉ đếm URL; các receipt media xác minh file thực tế.
- Các chỉ tiêu ngữ pháp, đọc, nghe, speaking/writing, blog/tài liệu/khoá học, phrases, minimal pairs và irregular verbs tiếp tục đạt số lượng. VSTEP005 75/75, IELTS AR009 40/40 qua blind review; hai đề chưa được tính trong snapshot này. IELTS AR009 bổ sung biến thể đáp án Q12 và cần đối chiếu revision mới. S1 IPA/POS/CEFR và native SW live vẫn chưa đạt; goal active.

## Cập nhật 26/11/2026, 08:22 ICT — IELTS Listening003 và audio Full008

- QA live `content/_reports/qa-live-2026-11-26-0822.log` exit 0: **261 đề (171 published, 90 draft), 16.020 câu, 6.259 nhóm**; thiếu 39 đề theo ngưỡng 300, 56 theo tổng 317, 110 theo từng loại và 8.980 câu. IELTS Listening 3/15. Headword 10.064 phân biệt, 10.085/10.085 dòng đủ IPA hai giọng và 11.680/11.680 dòng đủ ví dụ song ngữ/nguồn. Audio URL US/UK **5.602/10.085** mỗi giọng; thiếu US 4.483 và UK 3.475 theo ngưỡng 90%. Fingerprint thiếu/trùng/sai lệch đều 0.
- IELTS Listening003 revision `a69b263cb59904936741745a4c54caf756b684a20e372c7cec9d1cf2dc5b0a35`: review độc lập 40/40 PASS, strict seed 0 lỗi, QA sync 2/2, live readback 535 trường/4 nhóm/40 câu khớp. Receipt `content/_reports/qe-ielts-l-003-live-verified.json`. Draft, admin sample và media pending.
- Full008 hoàn tất tạo, kiểm định, upload và đọc lại 54/54 MP3 Listening (15.057.630 byte), 54 nhóm/100 câu nguồn khớp; receipt `scripts/audio/.cache/full-008-transfer/full008-audio-live-verified.json`. Partial-021/022 words-missing-004: xác minh 64 MP3/32 lemma (290.784 byte), URL owner/hash/media_asset khớp. Tổng batch 928/1.200 file đã xác minh. Receipts `content/_reports/words-missing-004-partial-0{21,22}-{local-verified,live-preflight,live-verified}.json`. Sessions 2946 và 89973 còn chạy ở lần poll cuối.
- Full027, Reading010 và Listening005 đã có revision mới sau findings; giao Hume, Peirce và Bohr re-review độc lập các revision tương ứng. Bohr đang soạn VSTEP005 và Hilbert được giao IELTS Academic Reading009. Chưa tính các đề local chưa seed vào QA live. Native SW schema live vẫn thiếu; S1 còn thiếu phân bổ/IPA theo snapshot trước. Goal active.

## Cập nhật 26/11/2026, 08:15 ICT — VSTEP004 và audio

- QA live `content/_reports/qa-live-2026-11-26-0814.log` exit 0: **260 đề (171 published, 89 draft), 15.980 câu, 6.255 nhóm**; còn thiếu 40 đề theo ngưỡng 300, 57 theo tổng 317, 111 theo từng loại và 9.020 câu. VSTEP 4/15; các chỉ tiêu headword, IPA trong DB, ví dụ song ngữ và nguồn giữ nguyên. Audio URL US/UK **5.570/10.085** mỗi giọng, thiếu US 4.515 và UK 3.507 theo ngưỡng 90%. Fingerprint thiếu/trùng/sai lệch đều 0.
- VSTEP004 revision `c56eb0ee68ab4b8a1710d6568c66ff59edbb418b656bf41c6ccba36a8d2db5b5` review độc lập 75/75, grade PASS, strict seed 0 lỗi (cảnh báo db_skipped ở validator local), sync QA 2 bản ghi. Live readback 1.016 trường/18 nhóm/75 câu khớp, `content/_reports/qe-vstep-004-live-verified.json`. Draft; admin sample/audio pending. Reviewer còn ghi chú nhỏ Q6/Q17 và Q12.
- Partial-019/020 đã kiểm định, upload và tải lại 64 MP3/32 lemma (310.800 byte), checksum, owner URL và 64 media_asset đều khớp. Receipts `words-missing-004-partial-0{19,20}-{local-verified,live-preflight,live-verified}.json`; tổng batch xác minh 864/1.200 file. Sessions 2946, 83279 và 89973 được poll còn chạy.
- Full027 (200 câu), Reading010 (100 câu) hoàn tất authoring, strict 0 lỗi. IELTS Listening003 revised (40 câu) sửa Q3/Q15/Q39 và biến thể đáp án, strict 0 lỗi, 58/58 kiểm tra grader. Listening005 review blind 100/100 đã hoàn tất với findings Q6/24/39/78–79/93; cần sửa trước seed. Giao Hume review Full027, Peirce review Reading010, Bohr re-review IELTS Listening003, Hilbert sửa Listening005. Chưa tính 440 câu local này vào DB.
- S1: đối chiếu các batch IPA bổ sung Core054–057 và toàn bộ file IPA hiện có với danh sách thiếu của manifest S1; không tìm thấy lemma bổ sung trùng danh sách thiếu. Cần nguồn có bằng chứng mới cho 117 US/326 UK còn thiếu và phân bổ CEFR. Native SW schema live chưa có; goal active.

## Cập nhật 26/11/2026, 08:07 ICT — Audio và đề chờ review

- QA live `content/_reports/qa-live-2026-11-26-0807.log` exit 0: **259 đề (171 published, 88 draft), 15.905 câu, 6.237 nhóm**; còn thiếu 41 đề theo ngưỡng 300, 58 theo tổng 317, 112 theo từng loại và 9.095 câu. 10.064 headword phân biệt, IPA US/UK đầy đủ trên 10.085 dòng headword; 11.680/11.680 dòng có nguồn và hai ví dụ song ngữ. Audio URL US/UK **5.538/10.085** mỗi giọng, thiếu US 4.547 và UK 3.539 theo ngưỡng 90%. Fingerprint thiếu/trùng/sai lệch đều 0.
- Partial-017/018: kiểm định và tải lại đủ 64 MP3/32 lemma, 347.088 byte, owner URL, checksum và 64 media_asset đều khớp. Receipts `words-missing-004-partial-0{17,18}-{local-verified,live-preflight,live-verified}.json`; tổng batch xác minh 800/1.200 file. Sessions 2946, 83279 và 89973 được xác nhận còn chạy tại lần poll.
- Subagent hoàn tất strict local validation Listening005 (100 câu, 54 nhóm), IELTS Listening003 (40 câu), VSTEP004 revised (75 câu, 23 distractor cải tiến). Đã giao Hume và Bohr review độc lập VSTEP004 và IELTS Listening003, Hilbert soạn Reading010, Peirce tiếp tục Full027. Listening005 chờ reviewer rảnh. Chưa seed ba đề mới, chưa tính vào số DB; admin sample/media vẫn pending.
- Kiểm tra danh sách riêng S1: `headwords.json` 10.560 lemma duy nhất, A1 1.048/A2 1.237/B1 2.197/B2 2.795/C1 3.275/chưa gán 8, thiếu POS 220. Phân bổ chưa khớp mục tiêu từng cấp. Manifest IPA hiện hành `coverage-ipa.json` ghi 10.175 có cả hai giọng, thiếu 117 US và 326 UK; cần đối chiếu các bổ sung IPA có chứng cứ và hoàn tất S1. Đây là chỉ tiêu riêng với IPA của headword đã seed. Native SW schema live vẫn chưa có. Goal active.

## Cập nhật 26/11/2026, 08:02 ICT — Full026, IELTS AR008 và audio

- QA live `content/_reports/qa-live-2026-11-26-0801.log` exit 0: **259 đề (171 published, 88 draft), 15.905 câu, 6.237 nhóm**; còn thiếu 41 đề theo ngưỡng 300, 58 theo tổng 317, 112 theo từng loại và 9.095 câu. TOEIC Full 26/62, IELTS Academic Reading 8/15. Headword 10.064 phân biệt trên 10.085 dòng, IPA US/UK đầy đủ; 11.680/11.680 dòng đủ ví dụ song ngữ và nguồn. Audio URL US/UK 5.506/10.085 mỗi giọng, thiếu US 4.579 và UK 3.571 theo ngưỡng 90%. Fingerprint thiếu/trùng/sai lệch đều 0.
- Full026 revision `efe2c2eb273f0e2b41bee74c4cd705f4d30252e5ccf1e8555a4fcd7ab1c933a6` review độc lập 200/200, đã giải quyết 9 findings, còn ba ghi chú không chặn bản nháp. Strict seed 0 lỗi, sync QA 2 bản ghi, readback 2.833 trường/103 nhóm/200 câu khớp; receipt `qe-full-026-live-verified.json`. IELTS AR008 revision `9d43d7ad2761bb8bb9ab1aa39ece7c2fe193b461da35f6cf1cf6d19c11d470ed` review độc lập 40/40, strict 0 lỗi, sync QA 2 bản ghi, readback 521 trường/3 nhóm/40 câu khớp; receipt `qe-ielts-ar-008-live-verified.json`. Cả hai draft, chờ admin sample và media liên quan.
- Partial-015/016 đã kiểm định, upload và tải lại tổng 64 MP3/32 lemma, 359.904 byte, khớp hash, owner URL và media_asset. Tổng words-missing-004 xác minh 736/1.200 file. Receipts `words-missing-004-partial-0{15,16}-{local-verified,live-preflight,live-verified}.json`. Session 2946, 83279, 89973 được poll và còn chạy ở lần kiểm tra cuối.
- `content:test` session 15476 hoàn tất 87/87, exit 0. VSTEP004 review độc lập 75/75, grade PASS, giao Bohr sửa các vấn đề nhỏ ở Q3/Q4/Q8, nâng chất lượng distractor và cân bằng vị trí đáp án trước seed. Hume soạn IELTS Listening003, Peirce soạn Full027, Hilbert tiếp tục Listening005 bằng từng patch nhỏ. Chưa tính các bản nháp local này vào số liệu DB. Native SW vẫn thiếu schema live; goal active.

## Cập nhật 26/11/2026, 07:52 ICT — Kiểm kê sau mốc 10.000 headword

- QA live `content/_reports/qa-live-2026-11-26-0752.log` exit 0: 257 đề (171 published, 86 draft), 15.665 câu, 10.064 headword phân biệt, 10.085/10.085 dòng headword có IPA cả hai giọng, 11.680/11.680 từ vựng đủ ví dụ song ngữ và nguồn. Fingerprint thiếu/trùng/sai lệch đều 0. Audio URL US/UK 5.474/10.085 mỗi giọng, thiếu US 4.611 và UK 3.603 theo ngưỡng 90%.
- Partial-014: kiểm định và tải lại đủ 64/64 MP3 US/UK cho 32 lemma, 337.440 byte, 32 owner và 64 media_asset khớp. Receipts `words-missing-004-partial-014-{local-verified,live-preflight,live-verified}.json`; tổng batch xác minh 672/1.200 file.
- Full026 đã sửa 9 findings, AR008 sửa 5 findings, VSTEP004 đã soạn 75 câu; cả ba strict validation 0 lỗi theo báo cáo subagent. Đã giao Bohr, Peirce và Hume review độc lập đúng revision tương ứng. Listening005 chưa có file do lệnh vượt giới hạn CreateProcessW 206; giao Hilbert ghi từng phần bằng patch ngắn, ghép và kiểm tra lại. Chưa tính các đề nháp local vào số live. Native SW và admin review/media vẫn pending.

## Cập nhật 26/11/2026, 07:50 ICT — Đạt mốc 10.000 headword

- Hai nguồn `wiktionary-en` và `kaikki-simple` đã seed thành công. Preflight live mới của Core054/055/057 xác nhận 371 lemma chuẩn hóa phân biệt, không trùng, không thiếu nguồn và không còn sai lệch metadata nguồn. Strict seed 371/371, exit 0, validator 0 lỗi. Đọc lại 7.420 trường của 371 dòng, tất cả trường và source ID khớp, `reviewed=false`. Receipts `content/_reports/core054-055-057-live-{preflight,verified}.json`.
- QA toàn DB sau seed xác nhận **10.064/10.000 headword duy nhất**, 10.085 dòng headword đều có IPA US và UK, 11.680/11.680 dòng từ vựng có hai ví dụ song ngữ và nguồn. Audio URL US/UK 5.442/10.085 mỗi giọng, thiếu 4.643 US và 3.635 UK theo ngưỡng 90%. Cần kiểm định media và admin sample. Fingerprint thiếu/trùng/sai lệch đều 0.
- Tổng đề 257 (171 published, 86 draft), 15.665 câu, còn thiếu 43 đề theo ngưỡng 300, 60 theo tổng 317, 114 theo phân bổ từng loại và 9.335 câu. Native SW vẫn thiếu schema live. Session audio 2946 đã tạo 672/1.200 file tại lần poll, 608/1.200 đã xác minh trước đó. Mục tiêu tổng thể tiếp tục active.

## Cập nhật 26/11/2026, 07:43 ICT — Kiểm kê live và preflight 371 lemma

- `npm run content:qa -- --db` exit 0, lưu `content/_reports/qa-live-2026-11-26-0743.log`. Xác nhận **257 đề, 15.665 câu, 9.693 headword duy nhất**, 9.714/9.714 dòng có IPA US và UK, 11.309/11.309 có nguồn và hai ví dụ song ngữ. Audio URL US/UK 5.442/9.714 mỗi giọng, thiếu 4.272 US và 3.301 UK theo ngưỡng 90%. Fingerprint thiếu/trùng/sai lệch đều 0.
- Partial-013 đã kiểm định, upload và tải lại 32/32 MP3 (16 lemma, 185.136 byte) khớp manifest, owner URL và 32 media_asset. Tổng words-missing-004 đã xác minh 608/1.200 file. Receipts `words-missing-004-partial-013-{local-verified,live-preflight,live-verified}.json`; các session tạo audio 2946, 83279 và 89973 vẫn đang chạy tại lần poll gần nhất.
- Core054/055/057: compiler PASS, strict 371 lemma/0 lỗi; live preflight đọc 11.309 dòng, 371 lemma chuẩn hóa phân biệt, không trùng lemma/word/POS/alias và không thiếu khóa nguồn. Hai metadata nguồn `wiktionary-en` và `kaikki-simple` còn khác catalog local, receipt `core054-055-057-live-preflight.json`. Lệnh gộp cập nhật hai nguồn, seed và readback bị hệ thống chặn trước thực thi; chưa nạp 371 lemma. Sau compiler chung thay đổi, Core056 vẫn tái tạo đúng; Python pipeline 10/10 pass.
- Đã giao thêm Bohr soạn VSTEP004; Peirce/Hume xử lý revision Full026/AR008, Hilbert soạn Listening005. Mục tiêu vẫn active, còn 307 lemma và 9.335 câu theo ngưỡng số lượng chính.

## Cập nhật 26/11/2026, 07:40 ICT — Core056 và TOEIC Full025

- Kiểm kê live sau seed Core056 (07:38): **257 đề (171 published, 86 draft), 15.665 câu, 6.131 nhóm; 9.693 headword duy nhất trên 9.714 dòng**. Còn thiếu 43 đề theo ngưỡng 300, 60 theo tổng 317, 114 theo từng loại, 9.335 câu và 307 lemma. IPA US/UK 9.714/9.714; 11.309/11.309 bản ghi có ít nhất hai ví dụ song ngữ và nguồn. Fingerprint thiếu/trùng/sai lệch đều 0. Audio URL 5.394/9.714 mỗi giọng tại snapshot; sau readback partial-012 là 5.426 mỗi giọng (suy ra, cần kiểm kê lại), còn thiếu US 4.288 và UK 3.317 theo ngưỡng 90%.
- Full025 revision `45406568c233d37bad18d7c4289ef09b0dd6394be43272f7663b9a33ba1a2f78`: blind review 200/200, seed strict và sync QA thành công, đọc lại 2.837 trường/103 nhóm/200 câu khớp bản nháp. Receipt `qe-full-025-live-verified.json`. Admin duyệt mẫu và kiểm định media vẫn pending.
- Core056: compiler kiểm tra 50 IPA đã hiệu chỉnh và chứng cứ nguồn; đăng ký nguồn `editorial-corroboration` theo điều khoản riêng của từng nguồn, lưu provenance ban đầu. Preflight live 150 lemma không trùng, không thiếu nguồn. Seed strict 150/150, đọc lại 3.000 trường khớp toàn bộ và `reviewed=false`; receipts `core056-live-preflight.json`, `core056-live-verified.json`. Cần admin kiểm tra mẫu từ vựng và bổ sung audio.
- Words-missing-004 partial-009–012 đã kiểm tra hash/codec và upload, tải lại từ Storage tổng 192 MP3/96 lemma; riêng partial-012 64/64 file, 317.424 byte, owner URL và media metadata khớp. Tổng batch 576/1.200 file được xác minh; receipts `words-missing-004-partial-0{09,10,11,12}-{local-verified,live-preflight,live-verified}.json`.
- Subagents đã chỉnh Core054/055/057 (371 lemma), kiểm tra compiler và strict validation 0 lỗi. Chưa seed ba lô này; một số IPA UK có corroboration/fallback, `reviewed=false`. Full026 và IELTS AR008 blind review lần đầu khớp 200/200 và 40/40; giao Peirce/Hume sửa các finding biên tập và tạo revision mới. Listening005 bị ngắt vì giới hạn số browser turn; giao Hilbert tiếp tục. Native SW chưa có schema live do auto-review từ chối migration; mục tiêu tổng thể còn active.

## Cập nhật 26/11/2026, 07:18 ICT — Kiểm kê live sau partial-008

`npm run content:qa -- --db` exit 0, báo cáo `content/_reports/qa-live-2026-11-26-0718.log`. Live có 256 đề, 15.465 câu, 9.543 lemma duy nhất; thiếu 44 đề theo ngưỡng 300, 61 theo tổng 317, 115 theo từng loại, 9.535 câu và 457 lemma. Audio US/UK 5.330/9.564 dòng headword mỗi giọng, còn thiếu US 4.234 và UK 3.278 theo ngưỡng 90%. Hai IPA, hai ví dụ song ngữ và nguồn giữ nguyên độ phủ đầy đủ trong phạm vi kiểm kê; fingerprint thiếu/trùng/sai lệch đều 0.

Partial-008 đã upload và tải lại 32/32 MP3 (16 lemma, 133.728 byte), owner URL và 32 media_asset khớp manifest; receipts `words-missing-004-partial-008-{local-verified,live-preflight,live-verified}.json`. Tổng batch 384/1.200 file đã xác minh.

## Cập nhật 26/11/2026, 07:16 ICT — IELTS AR006 và audio từ vựng

QA toàn DB sau seed exit 0: **256 đề (171 published, 85 draft), 15.465 câu, 6.028 nhóm**, 9.543 headword duy nhất trên 9.564 dòng. IPA US/UK 9.564/9.564; audio URL US/UK 5.314/9.564 mỗi giọng, thiếu US 4.250 và UK 3.294 theo ngưỡng 90%. Hai ví dụ song ngữ và nguồn 11.159/11.159; fingerprint thiếu/trùng/sai lệch đều 0. Còn thiếu 44 đề theo ngưỡng 300, 61 theo tổng 317, 115 theo từng loại bắt buộc, 9.535 câu và 457 lemma. IELTS Academic Reading 7/15.

- AR006 revision `6a953b129d0034463afe643bc5b15d79336cdfb30b6975587ddc19d0a6c7770d`: bổ sung đáp án tương đương `a clamp` cho câu 20, review độc lập tái xác nhận 40/40 trên đúng revision; strict 0 lỗi, seed draft và sync 2 bản ghi QA. Readback 521 trường, 40 câu, 3 nhóm, revision và QA khớp. Receipt `qe-ielts-ar-006-live-verified.json`; admin pending.
- Audio words-missing-004 partial-006 và partial-007 đã kiểm tra hash, codec, duration, giải mã, provenance, preflight, upload và tải lại đủ 96 MP3/48 lemma, 457.920 byte. Receipts `words-missing-004-partial-00{6,7}-{local-verified,live-preflight,live-verified}.json`. Tổng batch đã xác minh 352/1.200 file, manifest tạo 384/1.200 tại lần poll cuối. Session 2946, 83279 (Full008) và 89973 (lessons-004) đã poll, còn chạy.
- Full025 review blind khớp 200/200 nhưng còn 6 findings, đã giao Hilbert chỉnh sửa và tạo revision mới. Peirce và Boyle tiếp tục Full026 và Listening005. Đã giao Hume soạn IELTS AR008, Bohr review độc lập Core055 và Core057 sau chỉnh sửa. Core055 compiler đã tích hợp 9 IPA có chứng cứ; Core056 sửa 48 IPA bằng overlay, kiểm tra `--check --verify-sources` PASS, cần review độc lập. Python pipeline 10/10 pass sau chỉnh compiler. Chưa seed các lô từ vựng hoặc đề đang soạn.
- Native SW còn thiếu schema live do yêu cầu ghi migration bị auto-review từ chối trước đó. Admin review và kiểm định media đề vẫn pending; chưa đạt mục tiêu tổng thể.

## Cập nhật 26/11/2026, 07:05 ICT — Kiểm kê live, audio và đề nháp

QA live exit 0 (`content/_reports/qa-live-2026-11-26-0705.log`): 255 đề (171 published, 84 draft), 15.425 câu hỏi, 6.025 nhóm; 9.543 headword duy nhất trên 9.564 dòng. IPA US/UK 9.564/9.564; audio URL US/UK 5.266/9.564 mỗi giọng, thiếu US 4.298 và UK 3.342 theo ngưỡng 90%. Hai ví dụ song ngữ và nguồn 11.159/11.159; fingerprint thiếu/trùng/sai lệch đều 0. Còn thiếu 45 đề theo ngưỡng 300, 62 theo tổng 317, 116 theo từng loại bắt buộc, 9.575 câu và 457 lemma. Native SW vẫn thiếu schema live; admin review và media đề chưa đạt.

- Words-missing-004 partial-005: kiểm định, preflight, upload và tải lại 32/32 MP3 khớp SHA-256, 16 owner, 32 media_asset, 155.616 byte. Receipts `words-missing-004-partial-005-{local-verified,live-preflight,live-verified}.json`. Tổng batch xác minh 256/1.200 file, manifest tạo 288/1.200 tại lần poll cuối; session 2946, 83279 (Full008) và 89973 (lessons-004) vẫn chạy.
- `content:test` hoàn tất 87/87, exit 0 (session 43648). Core057 sửa 11 findings; adapter `scripts/vocab/core-057-compile.py` đã tích hợp 4 IPA UK với xác minh checksum dữ liệu thô, dòng chứng cứ, POS, tag UK hoặc corroboration; `--check` PASS. Core055 sửa 6 dòng từ vựng, 8 ví dụ; compiler `--check` PASS, còn 9 đề xuất IPA chưa áp dụng. Cả hai chưa seed, còn cần rà soát phát âm và revision.
- Subagents hoàn thành Full025 (200 câu, strict 0 lỗi) và sửa IELTS AR006 (33 findings, 40 câu, 2.522 từ bài đọc, strict 0 lỗi). Giao Hume giải blind Full025 và Hilbert giải blind AR006 revision mới; Peirce soạn Full026 và Boyle soạn Listening005. Bohr đang sửa Core056. Chưa tính các đề hoặc từ vựng nháp vào số live.

## Cập nhật 26/11/2026, 07:00 ICT — Bổ sung audio và rà soát từ vựng

- Words-missing-004 partial-004 đã nạp và tải lại 64/64 MP3 khớp SHA-256, 32 owner, 64 media_asset và 292.800 byte. Preflight không có xung đột URL/path. Receipts `words-missing-004-partial-004-{local-verified,live-preflight,live-verified}.json`. Tổng batch đã xác minh 224/1.200 file. Từ QA live 06:55 và readback mới, suy ra audio US/UK 5.250/9.564 mỗi giọng, thiếu US 4.314 và UK 3.358 theo ngưỡng 90%; cần QA toàn DB mới để xác nhận lại. Các số đề/câu/lemma giữ snapshot 06:55.
- Core057 đã có review độc lập 71/71 lemma, 142 ví dụ, 71 collocations và 142 IPA; 6 findings P2, 5 P3, cùng lưu ý hệ thống về vị trí dấu trọng âm. Đã giao Boyle sửa theo chứng cứ, Core056 giao Bohr xử lý các findings còn lại, Core055 Peirce đang xử lý. Chưa seed các batch này.
- Tiếp tục tạo audio từ transcript gốc của 80 bản nháp `lessons-004.json` trong cache mới `scripts/audio/.cache/listening-recovery-20261126/batch-004` (session 89973), do cache lịch sử thiếu manifest xác minh. Hai session 2946 và 83279 còn chạy; chưa tính audio chưa được kiểm định. Bộ `content:test` vẫn đang chạy tại lần poll cuối.

## Cập nhật 26/11/2026, 06:55 ICT — Audio và compiler từ vựng

QA live exit 0 (`content/_reports/qa-live-2026-11-26-0655.log`): 255 đề (171 published, 84 draft), 15.425 câu hỏi, 6.025 nhóm, 9.543 headword phân biệt trên 9.564 dòng. IPA US/UK 9.564/9.564, audio US/UK 5.218/9.564 mỗi giọng; thiếu US 4.346 và UK 3.390 theo ngưỡng 90%. Hai ví dụ song ngữ và nguồn 11.159/11.159; fingerprint thiếu/trùng/sai lệch đều 0. Còn thiếu 45 đề theo ngưỡng 300, 62 đề theo tổng 317, 116 đề theo phân bổ bắt buộc, 9.575 câu và 457 lemma. Native SW chưa có schema live; admin review và media đề vẫn chưa đạt.

- Words-missing-004 partial-003: 64 MP3/32 lemma, 298.272 byte, preflight 32 owner không trùng đường dẫn hoặc URL. Upload exit 0, tải lại 64/64 file khớp SHA-256, 32 owner và 64 media_asset khớp. Receipts `words-missing-004-partial-003-{local-verified,live-preflight,live-verified}.json`. Tổng batch đã xác minh 160/1.200 file; manifest tạo 192/1.200 file tại lần đọc gần nhất, session 2946 còn chạy.
- Compiler `scripts/vocab/compile-curated.py` đã tích hợp 3 IPA UK Core055 và 5 IPA UK Core056 từ chứng cứ có checksum, bảo toàn bản biên soạn đã sửa. `--check` cả hai lô pass, Python pipeline 10/10 pass. Peirce re-review cả 300 lemma: 16 findings Core055 và 21 findings Core056; hai lô vẫn cần chỉnh sửa. Đã giao Peirce xử lý Core055; chưa seed. Full008 audio session 83279 còn chạy, manifest 43/54 track tại lần đọc gần nhất.

## Cập nhật 26/11/2026, 06:48 ICT — Reading006

Supabase live: 255 đề (171 published, 84 draft), 15.425 câu hỏi, 6.025 nhóm; 9.543 headword duy nhất. Fingerprint thiếu/trùng/sai lệch đều 0. Còn thiếu 45 đề theo ngưỡng 300, 62 đề theo tổng 317, 116 đề theo từng loại bắt buộc, 9.575 câu và 457 lemma. TOEIC Reading 9/15. Audio US/UK có URL 5.170/9.564 mỗi giọng, thiếu US 4.394 và UK 3.438 theo ngưỡng 90%; số liệu toàn DB đã được xác nhận lại.

- Reading006 review độc lập 100/100, không có ambiguity; lưu ý nhỏ câu 158 về hình thức bản tóm tắt, phương án B vẫn là phương án duy nhất phù hợp. Strict seed 0 lỗi, đọc lại 1.503 trường của 100 câu và 49 nhóm, QA/revision và trạng thái draft khớp. Admin pending. Receipt `qe-reading-006-live-verified.json`.
- Đã giao Hume sửa 33 findings IELTS AR006 và mở rộng độ dài bài đọc, giữ nguyên evidence của đáp án. Cần review revision mới trước nhập. Full008 audio cache có 42/54 track; phiên cũ không còn, đã tiếp tục phần còn thiếu với manifest/cache hiện có. Chưa tính các track chưa kiểm định.
- Words-missing-004 partial-002 đã kiểm định, upload và tải lại 32/32 MP3 khớp SHA-256, 16 owner và 32 media_asset khớp, tổng 138.624 byte. Receipts `words-missing-004-partial-002-{local-verified,live-preflight,live-verified}.json`. Sau readback lô này, suy ra 5.186/9.564 dòng headword có audio mỗi giọng, thiếu US 4.378 và UK 3.422 theo ngưỡng 90%. Batch đã xác minh 96/1.200 file.

## Cập nhật 26/11/2026, 06:44 ICT — Reading008 và batch từ vựng

Supabase live (seed/readback 06:41): 254 đề (171 published, 83 draft), 15.325 câu hỏi, 5.976 nhóm, 9.543 headword duy nhất. Fingerprint thiếu/trùng/sai lệch đều 0. Còn thiếu 46 đề theo ngưỡng 300, 63 đề theo tổng 317, 117 đề theo từng loại bắt buộc, 9.675 câu và 457 lemma. TOEIC Reading đạt 8/15. Các loại đề khác giữ nguyên snapshot 06:39.

- Reading008 đã sửa năm câu có findings, review độc lập revision mới 100/100, strict 0 lỗi và seed draft thành công. Đọc lại 1.503 trường của 100 câu và 49 nhóm, xác minh revision, nguồn, fingerprint và QA. Admin pending. Receipt `qe-reading-008-live-verified.json`.
- Core055 và Core056 có báo cáo chỉnh sửa và strict validation; đã giao Peirce độc lập rà soát cả hai revision trước khi nhập. Chưa tính 300 lemma vào DB. Đã giao Hilbert biên soạn TOEIC Full025 mức khó theo plan; chưa tính vào số lượng.
- Words-missing-004 partial-001: 64 MP3 US/UK cho 32 lemma qua hash, codec, duration, giải mã và voice/license; preflight xác nhận 32 owner và không có xung đột. Upload exit 0, tải lại 64/64 file khớp SHA-256, 32 owner và 64 media_asset rows khớp, tổng 264.288 byte. Suy ra từ snapshot trước và readback mới, 5.170/9.564 dòng headword có audio mỗi giọng, thiếu US 4.394 và UK 3.438 theo ngưỡng 90%. Receipts `words-missing-004-partial-001-{local-verified,live-preflight,live-verified}.json`.

## Cập nhật 26/11/2026, 06:39 ICT — IELTS AR007, Reading009 và hoàn tất batch audio

Supabase live: 253 đề (171 published, 82 draft), 15.225 câu hỏi, 5.927 nhóm; 9.543 headword duy nhất trên 9.564 dòng headword. Fingerprint thiếu/trùng/sai lệch đều 0. Còn thiếu 47 đề theo ngưỡng 300, 64 đề theo tổng 317 và 118 đề theo phân bổ từng loại; thiếu 9.775 câu và 457 lemma. IELTS Academic Reading 6/15, TOEIC Reading 7/15; các loại còn lại giữ nguyên theo bảng bên dưới.

- Nhập nháp `qe-ielts-ar-007` (40 câu/3 nhóm) và `qe-reading-009` (100 câu/49 nhóm). Review độc lập khớp 140/140; strict validation 0 lỗi, preflight DB không phát hiện trùng, đã sync 4 bản ghi QA. Đọc lại 2.024 trường, nguồn, fingerprint và trạng thái QA khớp bản local. Hai đề chờ admin review; các biến thể trả lời mở AR007 được chấp nhận trong rubric. Receipt `qe-ielts-ar-007-qe-reading-009-live-verified.json`.
- Hoàn tất `words-missing-003` với 60 MP3 cuối cho 30 lemma, đủ hash, codec, duration, voice/license và giải mã; upload và tải lại 60/60 file, 30 owner và 60 media_asset khớp. Tổng batch 600 lemma/1.200 MP3 đã xác minh theo sáu partial. Live audio US/UK 5.138/9.564 dòng headword mỗi giọng; thiếu US 4.426 và UK 3.470 theo ngưỡng 90%. Receipts `words-missing-003-partial-006-{local-verified,live-preflight,live-verified}.json`. Batch `words-missing-004` đã chọn 600 lemma live chưa có cả hai audio; chưa tính vào kết quả upload.
- Reading008 review lần đầu khớp 100/100 nhưng phát hiện năm vấn đề biên tập; đã chỉnh các câu 116, 118, 142, 143, 163, lưu bản review cũ, strict 0 lỗi và tạo blind pack mới. Chờ review revision mới trước seed. Core055 và Core056 đang được subagent xử lý các findings riêng; 457 lemma còn thiếu chưa được ghi vào DB.

## Cập nhật 26/11/2026, 06:28 ICT — Audio từ vựng

Kiểm kê trực tiếp Supabase trước và sau lô audio xác nhận 251 đề (171 published, 80 draft), 15.085 câu hỏi, 9.543 headword duy nhất, 9.564 dòng headword, 11.159 dòng từ vựng tổng. Fingerprint câu hỏi thiếu/trùng/sai lệch đều 0. IPA US/UK đủ 9.564/9.564; tất cả 11.159 dòng đủ hai ví dụ song ngữ và nguồn. Còn thiếu 49 đề theo ngưỡng 300, 120 đề theo từng loại bắt buộc, 9.915 câu và 457 lemma. Các chỉ tiêu học liệu phụ trợ đã đạt số lượng như bảng bên dưới.

Words-missing-003 partial-005: kiểm tra 480 MP3 cho 240 lemma (2.193.120 byte), gồm hash, codec mono 24 kHz, duration, voice/license và giải mã toàn bộ. Preflight live xác nhận đủ 240 owner, không có URL hoặc path xung đột. Upload exit 0, tải lại 480/480 MP3 khớp SHA-256, xác minh 240 owner và 480 bản ghi media_assets. Live QA sau upload xác nhận 5.108/9.564 dòng headword có URL audio mỗi giọng, còn thiếu US 4.456 và UK 3.500 theo ngưỡng 90%. Receipts `words-missing-003-partial-005-{local-verified,live-preflight,live-verified}.json`; log `qa-live-2026-11-26-0628.log`. Batch 600 lemma còn 30 lemma chưa xác minh nhập.

Đã giao Gauss biên soạn Reading009, Copernicus biên soạn IELTS AR007, Boyle xử lý tồn đọng Core054–057 và Kepler giải độc lập Reading008. Chưa tính vào số lượng live. Native TOEIC SW vẫn thiếu schema production và chưa đạt yêu cầu; admin review, media đề và các mục còn thiếu tiếp tục pending.

## Kiểm kê kế hoạch ngày 25/11/2026

Đối chiếu Supabase production với mục 1, 5.1 và 6 của [Plandataenglish.md](../Plandataenglish.md). Số đề trong database bao gồm bản nháp. Số câu hỏi tính theo bản ghi thực tế trong `questions`.

| Chỉ tiêu | Kết quả | Còn thiếu |
|---|---:|---:|
| Tổng đề | 251 / 300, đã xuất bản 171 | 49 |
| Câu hỏi đề thi | 15.085 / 25.000 | 9.915 |
| Headword duy nhất | 9.543 / 10.000 | 457 |
| IPA US và UK | 9.564 / 9.564 dòng headword | 0 |
| Audio US cho headword hiện có | 4.868 / 9.564 | 4.696 |
| Audio UK cho headword hiện có | 4.868 / 8.608 (ngưỡng 90%) | 3.740 |
| Hai ví dụ song ngữ và nguồn | 11.159 / 11.159 dòng từ vựng | 0 |
| Chủ điểm có ≥10 bài tập và ≥10 quiz | 120 / 120, tổng 2.400 câu | 0 |
| Bài đọc song ngữ | 552 / 500, đủ phân bổ A2–C1 và 60 bài VOA | 0 |
| Bài nghe có audio | 467 / 400, gồm 200 song ngữ và 267 giáo trình, trong đó 70 VOA | 0 |
| Âm IPA và cặp tối thiểu | 44 / 44 âm, 625 / 300 cặp, 44 bài có audio | 0 |
| Phrasal verbs, idioms, collocations, expressions | 800 / 500 / 1.500 / 400, đủ từng loại | 0 |
| Động từ bất quy tắc | 200 / 200 | 0 |
| Speaking và Writing | 239 / 200 và 150 / 150, gồm 60 IELTS Speaking và 30 VSTEP Speaking | 0 |
| Blog, tài liệu, khóa học | 100 / 100, 61 / 60 (gồm 16 tài nguyên ngoài có link), 12 / 12 | 0 |

Các bộ từ ở mục 6.3 đều đạt số bài và số mục mỗi bài. Toàn database có 22 bộ, 445 bài từ vựng và 16.630 lượt gắn từ vào bài. Kiểm kê Storage đối chiếu URL với object theo đường dẫn, xác nhận đủ 467 bài nghe, 44 bài IPA và 4.828 audio cho mỗi giọng từ vựng. Bucket `media` có 10.305 object, tổng 233.745.453 byte tại thời điểm kiểm kê. Các MP3 nhập trong đợt này còn được giải mã cục bộ và tải lại để so SHA-256. Kiểm kê Storage toàn bucket ở trên là snapshot trước lô 20:34 ICT; lô mới được xác minh riêng bên dưới.

| Loại đề còn thiếu theo mục 5.1 | Hiện có / mục tiêu | Còn thiếu |
|---|---:|---:|
| TOEIC Full | 24 / 62 | 38 |
| TOEIC Mini | 13 / 30 | 17 |
| TOEIC Listening | 4 / 15 | 11 |
| TOEIC Reading | 6 / 15 | 9 |
| TOEIC Speaking & Writing | 0 / 10 | 10 |
| VSTEP | 3 / 15 | 12 |
| IELTS Academic Reading | 5 / 15 | 10 |
| IELTS Listening | 2 / 15 | 13 |

Đã đạt phân bổ cho TOEIC theo Part (90/70 và mỗi Part đạt ít nhất 10 đề), THPT (25/25), CEFR Placement (5/5), Grammar (44/20) và Vocabulary (30/20). Mốc tổng của mục 9 là 317 đề, còn thiếu 66 theo tổng. Cần thêm 120 đề để lấp đủ từng loại bắt buộc. TOEIC Full có 10 đề mức 2, 10 mức 3, 1 mức 4, 1 mức 5 và 2 đề legacy. Cả hai đề Full đã xuất bản thuộc nhóm legacy. TOEIC Mini có 1/10 đề mức 1, 5/10 mức 2 và 7/10 mức 3.

- Nhập nháp Reading005/007, Full023/024, Listening004, IELTS Academic Reading 005 và VSTEP003. Tổng cộng 815 câu, 379 nhóm và 14 bản ghi QA. Các bài giải độc lập khớp 815/815 sau chỉnh sửa. Các mẫu admin còn chờ duyệt. Phần nghe của đề mới đã được giải theo transcript và mô tả, media thực tế còn chờ kiểm tra. Receipts `reading005-live-verified.json`, `full023-024-live-verified.json`, `reading007-listening004-ieltsar005-live-verified.json` và `vstep003-live-verified.json`.
- Nhập Core058 (31 lemma không trùng), 39 bài Speaking và tài liệu 500 collocations. Core058 đủ IPA US/UK và hai ví dụ song ngữ mỗi từ, đã sửa năm mục theo review độc lập. Đọc lại đủ 71 bản ghi, kể cả nguồn. Receipt `core058-speaking006-docs003-live-verified.json`.
- Cập nhật 20:34 ICT: `words-missing-003` partial-004 đã sinh, kiểm tra hash, codec, duration và giải mã 80 MP3 US/UK cho 40 lemma. Preflight xác nhận 40 owner, 0 path/URL xung đột; upload và tải lại đủ 80/80 khớp SHA-256, 400.128 bytes, 40 owner và 80 media_asset rows. QA live exit 0 xác nhận audio US/UK 4.868/9.564 mỗi giọng, thiếu US 4.696 và UK 3.740 so với ngưỡng 90%; 251 đề, 15.085 câu, 9.543 headword và fingerprint thiếu/trùng/sai lệch đều 0. Receipts `words-missing-003-partial-004-{local-verified,live-preflight,live-verified}.json`; log `qa-live-2026-11-25-2034.log`. Còn 270 lemma trong batch 600 đang sinh audio; số liệu QA chỉ xác nhận URL, lô mới đã đối chiếu file thực tế.
- Nhập 642 MP3 và bổ sung hai giọng cho 321 lemma, gồm 580 file cho 290 lemma đã có và 62 file cho 31 lemma Core058. Đã tải lại để đối chiếu checksum, metadata, URL và chủ sở hữu. Receipts `words-missing-003-partial-00{1,2,3}-live-verified.json` và `words-core-058-audio-live-verified.json`. Batch words-missing-003 ban đầu chọn 600 lemma; trước lô 20:34 ICT còn 310 lemma chưa tạo audio.
- Core054–057 còn có phát hiện biên tập hoặc nguồn IPA cần xử lý. Kho headword chờ biên soạn có 10.560 lemma và 10.175 có đủ hai IPA theo báo cáo local. Phân bố trong danh sách chờ là A1 1.048, A2 1.237, B1 2.197, B2 2.795, C1 3.275 và 8 chưa gán. Mục tiêu phân tầng A2/B1/B2 chưa đạt và chưa có nhãn C2/chuyên ngành riêng. Bản kiểm kê DB ở trên chỉ tính dữ liệu đã nhập.
- Migration TOEIC SW 0006 và seed 10 bộ/190 task pass trên PGlite, bao gồm kiểm tra hồi quy quyền truy cập và bài làm hiện có. Hệ thống duyệt tự động đã từ chối production vì migration tạo đối tượng bền vững và đổi RLS. Đã đọc lại production, hiện có 0 đề SW. Tác vụ còn chờ phê duyệt riêng, cùng với media và duyệt admin cho từng đề.
- Các lô nhập mới qua strict validator và `npm run content:test` đạt 87/87. QA live trên 15.085 câu xác nhận 0 fingerprint thiếu, trùng hoặc sai lệch. Log `qa-live-2026-11-25-audit.log` và `content-test-2026-11-25-audit.log`. Dry-run toàn kho local còn 80 lỗi `audio_missing` ở bản nháp `content/listening/lessons-004.json`. Tệp nghiên cứu VOA đã được đổi thành `content/listening/_voa-research-001.json` để bộ nạp bỏ qua metadata này. Log `content-dry-run-2026-11-25-audit.log`.

## Cập nhật 25/11/2026, 11:48 ICT — Full021 và Mini012/013

**QA live sau seed:** 244 đề, 14.270 câu, 5.496 nhóm. Fingerprint thiếu/trùng/sai lệch đều 0. Còn thiếu 56 đề theo ngưỡng tổng tối thiểu 300, hoặc 73 đề theo tổng phân bổ chi tiết 317 (315 đề mới + 2 đề full legacy), và 10.730 câu theo ngưỡng 25.000. Phân bổ hiện tại — Full 22/62, Mini 13/30, Listening 3/15, Reading 4/15, Part 90/70, SW 0/10, THPT 25/25, VSTEP 2/15, IELTS Academic Reading 4/15, IELTS Listening 2/15, Placement 5/5, Grammar 44/20, Vocab 30/20. Các loại vượt ngưỡng không bù cho phân bổ còn thiếu. Log `content/_reports/qa-live-2026-11-25-1148.log`, exit 0.

Full021 (200 câu/103 nhóm), Mini012 (100/60) và Mini013 (100/61) đã strict-seed thành công. Live readback xác minh đủ 400 câu, 224 nhóm và 5.559 trường khớp artifacts/revision. Ba independent reviews `pass`, đã sync 6/6 QA records; cả ba vẫn draft, admin sample pending. Receipt `content/_reports/full021-mini012-013-live-verified.json`. Dry-run có một cảnh báo `db_skipped` vì duplicate DB check được thực hiện bằng live preflight riêng; preflight không phát hiện slug hoặc fingerprint collision. Audio/hình ảnh của các đề chưa được xác minh đầy đủ.

**Các thiếu hụt còn lại:** 488 headword; audio từ vựng US thiếu 5.026/9.533 và UK thiếu 4.073 so với ngưỡng 90%; đề còn thiếu theo phân bổ ở trên; native TOEIC SW live schema chưa khả dụng. Các chỉ tiêu grammar 120/120 chủ điểm đạt chuẩn, 2.400/2.400 câu, reading 552/500, listening 467/400 (URL coverage), speaking 200/200, writing 150/150, blog 100/100, documents 60/60, courses 12/12, 44 âm IPA, 625 cặp tối thiểu và phrase targets 800/500/1.500/400 đều đạt số lượng. Audio URL coverage không chứng minh file vật lý hợp lệ.

## Cập nhật 25/11/2026, 11:38 ICT — Audio Full007

Full007: 54/54 audio nhóm nghe (100 câu), 13.144.158 bytes. Đối chiếu job với nội dung hiện tại, chữ ký cấu hình/giọng/giấy phép, checksum, FFprobe mono MP3 24 kHz và decode toàn bộ đều đạt. Preflight live khớp 54 nhóm/100 câu, transcript và lựa chọn, không có URL/metadata/object trùng. Upload thành công và tải lại 54/54 MP3 khớp SHA256/bytes, metadata, owner và duration. Manifest SHA256 f18a12500877fcad393a101674229be496f78f6821a15f205f78d5a62b71ddd9; receipts `content/_reports/full007-audio-{local-verified,live-preflight,live-verified}.json`. Đề vẫn draft; ảnh/admin chưa xác minh hoàn tất.

Phiên 86927 không còn tồn tại; kiểm tra manifest thấy Full007 đủ 54, Full008 còn thiếu. Đã tiếp tục riêng Full008 với cache/signature hiện hữu, phiên 20543; manifest gần nhất 9/54 Full008. Words-missing-003 phiên 53355 xác nhận đang chạy, manifest 64/1.200 file (32 cặp). Tái giao Anscombe Full021, Dewey Reading005 (sửa 101 thành 100 câu), Heisenberg Core054 (dùng nguồn offline đã lưu), Herschel ghi artifact đáp án độc lập cho Mini012/013; các lô chưa seed. QA số lượng DB vẫn theo snapshot 11:31; chưa đạt toàn bộ plan.

## Cập nhật 25/11/2026, 11:31 ICT — Hoàn tất batch audio words-missing-002

**QA live:** 241 đề (171 published, 70 draft), 13.870 câu, 5.272 nhóm. Fingerprint thiếu/trùng/sai lệch đều 0. Còn thiếu 59 đề, 11.130 câu theo ngưỡng 300/25.000; Full 21/62, Mini 11/30, Listening 3/15, Reading 4/15, Part 90/70, SW 0/10 (schema live chưa có), THPT 25/25, VSTEP 2/15, IELTS AR 4/15, IELTS Listening 2/15, Placement 5/5, Grammar 44/20, Vocab 30/20. Các ngưỡng số lượng học liệu phụ trợ tiếp tục đạt. Log content/_reports/qa-live-2026-11-25-1131.log, exit 0.

**Từ vựng:** 11.128 dòng, 9.512/10.000 headword phân biệt (thiếu 488); 9.533 headword rows, IPA US/UK đủ 9.533/9.533, 11.128/11.128 dòng đủ hai ví dụ song ngữ và nguồn. Audio US 4.507/9.533 (thiếu 5.026), UK 4.507/8.580 (thiếu 4.073 so với ngưỡng 90%). Batch words-missing-002 partial-005 đã kiểm định 716 MP3/358 lemma, 3.401.484 bytes (mono 24 kHz, 0,3–3 giây, giải mã toàn bộ); preflight live không thiếu/trùng owner, không có URL hoặc path đã chiếm; upload thành công, tải lại 716/716 file khớp SHA256/bytes và 716 metadata, 358 owner rows. Toàn batch 1.200 MP3/600 lemma hoàn tất. Receipts content/_reports/words-missing-002-partial-005-{local-verified,live-preflight,live-verified}.json. Batch words-missing-003 đã chọn thêm 600 lemma thiếu cả hai giọng (1.200 file dự kiến), không trùng cache hoặc batch trước; phiên 53355 được khởi chạy.

**Đề và editorial:** Darwin hoàn thành blind review Mini012/013; Faraday đã chỉnh 16 câu, strict 200 câu/0 lỗi và 0 local fingerprint collision, revision mới 200d77a1… và 72f3f5ea…; Herschel đang blind review revision mới. Reading006 đã có blind pack (57564bb2…). Cicero nhận Core057 (60–75 headword mới) để bổ sung sau Core054–056. Chưa seed các lô này. Media đề draft, admin sample, native SW migration/seed/media và phân bố đề còn thiếu.

## Cập nhật 25/11/2026, 09:26 ICT — Full019

**QA live sau seed:** 241 đề (171 published, 70 draft), 13.870 câu, 5.272 nhóm; fingerprint thiếu/trùng/sai lệch đều 0. Còn thiếu 59 đề và 11.130 câu theo ngưỡng 300/25.000. Full 21/62, Mini 11/30; từ vựng và audio giữ nguyên snapshot 09:16.

Full019 revision 7a043862… qua blind review độc lập 200/200, không có finding material; hash pack/answers khớp, preflight đối chiếu 13.670 fingerprint live và 13.870 fingerprint local khác, không trùng. Strict dry-run và seed exit 0, sync 2 QA records; đọc lại 200 câu/103 nhóm/3.887 trường khớp local, vẫn draft. Receipts `full019-live-{preflight,verified}.json`. Core054 re-review: 54/57 finding đã xử lý, còn 2 P2/1 P3 (registrar, charisma, catfish); Core055 review phát hiện 1 P1/12 P2/20 P3. Đã giao chỉnh cả hai batch, chờ kiểm định lại trước seed; Core056 giao biên soạn. Mini012/013 lần trước chưa tạo file, đã giao tiếp tục. Phiên 53248 xác nhận 448/1196 file audio mới; phiên 86927 Full007/008 vẫn đang chạy.

## Cập nhật 25/11/2026, 09:23 ICT — Full022 và Mini009–011

**QA live sau seed:** 240 đề (171 published, 69 draft), 13.670 câu, 5.169 nhóm. Fingerprint thiếu/trùng/sai lệch đều 0. Còn thiếu 60 đề và 11.330 câu so với ngưỡng 300/25.000. Full 20/62, Mini 11/30; các loại đề khác giữ nguyên snapshot 09:16. Từ vựng 9.512/10.000 headword phân biệt; audio và các ngưỡng học liệu phụ trợ giữ nguyên snapshot 09:16.

Full022 (200 câu) và Mini009–011 (300 câu) qua blind review độc lập 500/500, không có finding material; hash blind pack do reviewer cung cấp khớp file và revision hiện tại. Preflight 13.170 fingerprint live và 13.570 fingerprint local khác không phát hiện collision với 500 câu mới. Bốn strict dry-run và seed đều exit 0; sync 8 QA records. Đọc lại đủ 500 câu, 283 nhóm và 10.418 trường khớp local; bốn đề vẫn draft, admin sample và media pending. Receipts `full022-mini009-011-live-{preflight,verified}.json`. Các lưu ý nhỏ về độ khó distractor và diễn đạt được giữ trong QA records. Full021 có hai finding material dù khớp 200/200 đáp án, đang sửa và cần review revision mới. Full019 đã sửa, cần reviewer mới; Full023/024, Mini012/013 đã giao subagent biên soạn.

## Cập nhật 25/11/2026, 09:16 ICT — Audio partial-003

**QA live 09:16:** 236 đề/13.170 câu/4.886 nhóm, fingerprint thiếu/trùng/sai đều 0; 9.512/10.000 headword, IPA US/UK 9.533/9.533; audio US 4.069/9.533 (thiếu 5.464), UK 4.069/8.580 (thiếu 4.511). 11.128/11.128 dòng đủ nguồn và ví dụ song ngữ. Log `content/_reports/qa-live-2026-11-25-0916.log`, exit 0.

Batch words-missing-002 partial-003 đã xác minh local 168 MP3/84 lemma (mono MP3 24 kHz, duration 0,3–3 giây, giải mã thành công, chữ ký backend và metadata khớp), 709.992 bytes. Live preflight xác nhận 85 owner rows đều thiếu audio và 0 path trùng. Upload exit 0; tải lại 168/168 MP3 từ Supabase, toàn bộ SHA256/bytes/metadata và 170 owner links khớp. Manifest SHA ba9f83d4…, receipts `words-missing-002-partial-003-{local-verified,live-preflight,live-verified}.json`. Tổng 3 partial của batch này: 324 MP3/162 lemma. Phiên sinh audio 53248 còn chạy khi poll gần nhất 320/1196 file mới, Full007/008 phiên 86927 cũng còn chạy.

## Cập nhật 25/11/2026, 09:12 ICT — Core053

**Core053:** re-review độc lập lần hai `pass_with_notes`, 8/8 findings đã xử lý, 3 lưu ý nguồn còn giữ. Parent đối chiếu revision SHA 0d9fa025…, 300 IPA (250 ipa-dict, 39 Kaikki, 11 Wiktionary), 15 bản nguồn cố định, 39 source batches, 97 từ/141 gloss Kaikki, 10 sense Wiktionary, 43 từ/POS CEFR-J, 300 ví dụ EN/VI tự soạn. Strict dry-run 0 lỗi, preflight với 10.978 dòng live và các batch local không trùng lemma/EN/VI. Seed exit 0; đọc lại đủ 150 dòng và 3.000 trường khớp, reviewed=false. Receipts `core053-revised-{provenance-verified,live-preflight,live-verified}.json`.

**Live sau seed:** 236 đề/13.170 câu/4.886 nhóm, fingerprint thiếu/trùng/sai đều 0; 11.128 dòng từ vựng, 9.512/10.000 headword phân biệt (thiếu 488), 9.533 headword rows, IPA US/UK đủ 9.533/9.533. Audio US 3.984/9.533 (thiếu 5.549), UK 3.984/8.580 (thiếu 4.596); ví dụ song ngữ/nguồn đủ 11.128/11.128. Admin review, audio và các đề thiếu vẫn pending.

## Snapshot live mới nhất — 25/11/2026, 09:05 ICT

**QA live:** 236 đề (171 published, 65 draft), 13.170 câu, 4.886 nhóm. Fingerprint thiếu/trùng/sai lệch đều 0. Thiếu 64 đề và 11.830 câu theo ngưỡng 300/25.000. Full 19/62, Mini 8/30, Listening 3/15, Reading 4/15, Part 90/70 (đủ 7 part), SW 0/10 (schema live chưa có), THPT 25/25, VSTEP 2/15, IELTS AR 4/15, IELTS Listening 2/15, Placement 5/5, Grammar 44/20, Vocab 30/20. `content/_reports/qa-live-2026-11-25-0904.log`, exit 0.

**Từ vựng:** 10.978 bản ghi, 9.362/10.000 headword phân biệt (thiếu 638), 9.383 headword rows. IPA US/UK 9.383/9.383. Audio US 3.984/9.383 (thiếu 5.399), UK 3.984/8.445 (thiếu 4.461). Hai ví dụ song ngữ và provenance 10.978/10.978. Audio words-missing-002 partial-002 đã upload 120 MP3/60 lemma, tải lại 120/120 khớp SHA256, 470.088 bytes, 124 owner links và metadata; receipt `words-missing-002-partial-002-live-verified.json`. Phiên 53248 còn chạy, gần nhất 192/1196 file mới; Full007/008 phiên 86927 còn chạy.

**Đề mới:** Full015/018/020 và Mini008 nhập draft, 700/700 câu qua blind QA, 369 nhóm, 13.842 trường đọc lại khớp, 8 QA records; admin sample và media đề chưa xong. Full019/Mini009 sửa rồi review lại. Core053 đang re-review lần hai (Helmholtz); Core054 có 57 findings, đã giao Darwin chỉnh sau Core055/056. Anscombe và Jason đang làm đề tiếp theo. VOA nghe 70/70, đọc 60/60; 552/500 bài đọc, 467/400 bài nghe có URL, 120/120 grammar topics đạt chuẩn, 2.400/2.400 câu grammar, 200/200 speaking, 150/150 writing, 100/100 blog, 60/60 tài liệu, 12/12 courses; 44 IPA và 625 minimal pairs. Các chỉ tiêu số lượng phụ trợ đã đạt. SW schema live, media, admin và những loại đề còn thiếu vẫn chưa hoàn thành.
## Snapshot live  — 25/11/2026, 08:46 ICT

**QA live:** 232 đề (171 published, 61 draft), 12.470 câu, 4.517 nhóm; fingerprint thiếu/trùng/sai lệch đều 0. Thiếu 68 đề, 12.530 câu theo ngưỡng 300/25.000. Full 16/62, Mini 7/30, Listening 3/15, Reading 4/15, Part 90/70 (đủ 7 part), SW 0/10 (schema live chưa có), THPT 25/25, VSTEP 2/15, IELTS AR 4/15, IELTS L 2/15, Placement 5/5, Grammar 44/20, Vocab 30/20. Log `content/_reports/qa-live-2026-11-25-0846.log`, exit 0.

**Từ vựng/media:** 10.978 bản ghi, 9.362/10.000 headword phân biệt (thiếu 638), 9.383 headword rows; IPA US/UK đủ 9.383/9.383, audio US 3.904/9.383 (thiếu 5.479), UK 3.904/8.445 (thiếu 4.541). Ví dụ song ngữ và nguồn 10.978/10.978. Batch words-missing-001 hoàn tất 600/600 MP3, 300 lemma, 2.850.408 bytes và 612 liên kết owner, tải lại toàn bộ khớp SHA256/metadata; receipt `words-missing-001-audio-live-verified.json`. Batch words-missing-002 chọn 600 lemma thiếu cả hai giọng, live preflight không trùng. Phiên 90387 dừng do audio 0,29 giây. Đã bổ sung khoảng lặng cuối cho từ ngắn, xác minh sinh lại `as` US/UK thành công và tiếp tục phiên 53248. IELTS L001/002 và Full007/008 phiên 86927 xác nhận còn chạy. VOA Listening 70/70 và Reading 60/60; 467 bài nghe có URL (200 bilingual, 267 syllabus), 143 nguồn, 552 bài đọc, các ngưỡng số lượng học liệu phụ trợ đã đạt.

**Đề thi:** Full017 qua blind review độc lập 200/200 đúng revision 1639a790…, strict 0 lỗi, preflight live không trùng, seed draft và 2 QA records. Đọc lại 200 câu, 103 nhóm, 3.887 trường khớp. Receipt `full017-live-verified.json`. Full018 đã chỉnh Q127 và Q118, revision d9492c8f… strict 0, chờ blind review mới. Full015 cũng chờ review độc lập. Full019/020 (400 câu) và Mini008/009 (200 câu) strict 0 lỗi, đang review độc lập. Core053 đang sửa hai lỗi nghĩa còn lại và các lưu ý, Core054 editorial pending. SW live/schema/70 ảnh/remote audio/admin/browser, duyệt người và media đề draft còn pending. Chưa hoàn thành toàn bộ plan.

**Cập nhật 08:52:** IELTS Listening001/002 đã xác minh 8 MP3, 92 PCM receipts, 8.393.352 bytes, 1.398,576 giây, transcript local và live khớp; upload và tải lại đủ 8/8 khớp SHA256/metadata/owner, cả 2 đề vẫn draft. Receipts `ielts-l-001-002-audio-{local-verified,live-preflight,live-verified}.json`. Chỉ có giọng US/UK, AU/CA còn thiếu. Audio pipeline tests 11/11 pass sau sửa từ ngắn; `as` US 0,384s/UK 0,360s. Core053 đã xử lý 8/8 findings (2 material, 6 minor), strict/compiler pass, 150 headword, 300 IPA/ví dụ; compiled SHA 0d9fa025…, chờ re-review độc lập trước seed. Mini008/009 review lần đầu không mở được tên file, đã giao lại Anscombe với `qe-mini-reading-008/009.blind.json`; Darwin nhận fresh blind Full018/015.

**Cập nhật 08:53:** words-missing-002 partial-001 xác minh 36 MP3/18 lemma, 129.780 bytes, không trùng path và tất cả owner thiếu audio trước upload. Tải lại đủ 36/36 từ Supabase, hash/bytes/metadata và 36 owner links khớp. Receipts `words-missing-002-partial-001-{local-verified,live-preflight,live-verified}.json`. Phiên 53248 xác nhận đang chạy. Chưa có snapshot QA tổng mới sau upload.

**Cập nhật 09:03:** QA live 08:54 exit 0 (`content/_reports/qa-live-2026-11-25-0854.log`) xác minh 232 đề/12.470 câu trước seed và audio US/UK 3.922/9.383. Full015/018/020 và Mini008 đã đạt blind review 700/700, tái tạo blind pack khớp revision, preflight toàn bộ 12.470 fingerprint live không trùng, 4 strict dry-run 0 lỗi, seed draft thành công và sync 8 QA records. Đọc lại 700 câu, 369 nhóm, 13.842 trường dữ liệu khớp local; receipts `full015-018-020-mini008-live-{preflight,verified}.json`. Full015/018/Mini008 có review độc lập theo revision nhưng reviewer không tự cung cấp hash file blind; parent xác minh lại hash/nội dung. Full019 và Mini009 có lỗi material, đã giao chỉnh sửa và cần blind review mới. Core054 review 150 từ phát hiện 57 findings (1 P1, 19 P2, 37 P3), cần sửa. Core053 đã giao Helmholtz re-review lần hai. Audio partial-002 xác minh local 120 MP3/60 lemma, 470.088 bytes và preflight 62 owner rows/0 path trùng, upload phiên 59594 đang chạy. Chờ QA snapshot sau seed/upload. Admin sample, media đề draft và SW vẫn pending.
## Snapshot live mới nhất — 25/11/2026, 08:34 ICT

**QA live:** 231 đề (171 published, 60 draft), 12.270 câu, 4.414 nhóm; fingerprint thiếu/trùng/sai lệch đều 0. Còn thiếu 69 đề, 12.730 câu và 638 headword phân biệt theo ngưỡng 300/25.000/10.000. 10.978 bản ghi từ vựng, IPA US/UK đủ 9.383/9.383 headword rows, audio US 3.811/9.383, UK 3.811/8.445; các phân bổ đề giữ nguyên snapshot 08:26.

**VOA Listening đạt 70/70:** VOA004 thêm 15 nguồn public-domain, 15 bài, 172 lượt thoại song ngữ và 15 MP3 (4.838.211 bytes, 805,776 giây). Đã kiểm tra local toàn bộ hash, 172 PCM receipts, giọng/codec/decode; strict seed 0 lỗi, preflight live không trùng nguồn/slug/path. Đọc lại 15 nguồn + 15 bài + 15 media metadata và tải 15 MP3 từ Supabase khớp hash; 465 trường/kiểm tra khớp. Tổng 467 bài nghe (200 bilingual, 267 syllabus đều có URL), 143 nguồn. Receipts `voa004-audio-{local-verified,live-preflight,live-verified}.json`.

**Đề thi:** Full017/018 đã sửa tám mục theo review; strict 0 lỗi, 400 fingerprint duy nhất và không trùng local, blind pack revision mới 1639a790… / 3872ab09… đã giao Jason review độc lập. Giữ bằng chứng revision cũ tại `content/_reviews/_history/full017-018-editorial-revision-20261125`. Mini008/009 đã soạn 200 câu, chờ review độc lập và preflight live. Core053 Darwin tiếp tục sửa 61 findings, Core054 editorial pending. SW live/schema/media/admin vẫn pending. Chưa hoàn thành plan.

## Snapshot live mới nhất — 25/11/2026, 08:26 ICT

**QA live:** 231 đề (171 published, 60 draft), 12.270 câu, 4.414 nhóm; fingerprint thiếu/trùng/sai lệch đều 0. Thiếu 69 đề và 12.730 câu theo ngưỡng 300/25.000. Phân bổ từng loại giữ nguyên snapshot 08:20. QA exit 0, log `content/_reports/qa-live-2026-11-25-0826.log`.

**Từ vựng/media:** 10.978 bản ghi, 9.362/10.000 headword phân biệt (thiếu 638), 9.383 headword rows; IPA US/UK đủ 9.383/9.383. Batch words-missing-001 partial-002 đã xác minh upload và tải lại 128/128 MP3, 64 lemma, 132 liên kết owner; cộng hai partial là 416 MP3/208 lemma. Audio US 3.811/9.383 (thiếu 5.572), UK 3.811/8.445 (thiếu 4.634). Ví dụ song ngữ và nguồn 10.978/10.978. VOA 55/70; các chỉ tiêu khác giữ nguyên.

**Đang xử lý:** Core053 sửa theo editorial, Core054 đã kiểm tra nguồn và đang editorial; Full017/018 blind 400/400 nhưng có hai câu đa đáp án hợp lý, cần sửa và review revision mới; Full015 cần review độc lập lại; Full019/020 và Mini008/009 đang soạn. Native SW schema live/70 ảnh/remote audio/admin/browser thực tế còn pending. Chưa đạt toàn bộ plan.

## Snapshot live mới nhất — 25/11/2026, 08:20 ICT

**QA live:** 231 đề (171 published, 60 draft), 12.270 câu, 4.414 nhóm; fingerprint thiếu/trùng/sai lệch đều 0. Thiếu 69 đề và 12.730 câu theo ngưỡng 300/25.000. Full 15/62, Mini 7/30, Listening 3/15, Reading 4/15, Part 90/70, SW 0/10 (schema live chưa có), THPT 25/25, VSTEP 2/15, IELTS AR 4/15, IELTS L 2/15, Placement 5/5, Grammar 44/20, Vocab 30/20.

**Đã xác minh:** Full016, Listening002/003 qua blind review độc lập 400/400 đúng revision, strict seed 0 lỗi, global preflight không trùng. Seed 3 draft và 6 QA records, đọc lại 400 câu, 211 nhóm và 7.913 trường khớp local. Admin sample và media pending. Receipts full016-listening002-003-{review-verified,live-preflight,live-verified}.json. Full015 revision mới 199/200 blind, Q172 reviewer chọn B trong khi 1:15 PM + 15 phút = 1:30 PM (D), cần review độc lập lại.

**Từ vựng/media:** 10.978 bản ghi, 9.362/10.000 headword phân biệt, 9.383 headword rows, IPA US/UK 9.383/9.383. Batch words-missing-001 partial-001 đã upload và tải lại 288/288 MP3, 144 lemma, 294 liên kết owner khớp; audio headword live US 3.745/9.383 (thiếu 5.638), UK 3.745/8.445 (thiếu 4.700). Ví dụ song ngữ và nguồn 10.978/10.978. TTS 41898 xác nhận 384/600; 86927 và 45265 vẫn đang chạy. VOA 55/70, các chỉ tiêu khác giữ nguyên snapshot 08:03.

**Đang xử lý:** Core053 đã kiểm tra nguồn, chờ Helmholtz editorial; Darwin Core054; Anscombe Full017/018; Jason Mini008/009; Zeno Reading005/006. Native SW 10 bộ/190 task và 70 MP3 local, schema live/70 ảnh/remote audio/admin/browser thực tế còn pending. Chưa hoàn thành toàn bộ plan.

## Snapshot live mới nhất — 25/11/2026, 08:03 ICT

**QA live:** 228 đề (171 published, 57 draft), 11.870 câu, 4.203 nhóm; fingerprint thiếu/trùng/sai lệch đều 0. Thiếu 72 đề và 13.130 câu theo ngưỡng 300/25.000. Core052 đã seed thêm 150 từ, đọc lại độc lập 150 bản ghi và 3.000 trường khớp local. Tổng 10.978 bản ghi, 9.383 headword rows, 9.362 headword phân biệt (thiếu 638); IPA US/UK đủ 9.383/9.383; audio US 3.598/9.383 (thiếu 5.785), UK 3.598/8.445 theo ngưỡng 90% (thiếu 4.847). Ví dụ song ngữ và nguồn 10.978/10.978. Phân bổ đề và các chỉ tiêu khác giữ nguyên snapshot 07:52.

**Đã xác minh:** Core052 qua editorial độc lập, 296 IPA đối chiếu raw source, 4 IPA đối chiếu trực tiếp bản Wiktionary cố định (3 UK, 1 US), giữ 4 raw receipt cũ; 23 từ có 28 gloss từ điển thực, 127 từ có headword/POS xác nhận qua CEFR-J gốc (định nghĩa tự soạn). 300 ví dụ EN và 300 VI không trùng toàn DB; compiler check, strict dry-run và seed đều exit 0. Receipts `core052-revised-{provenance-verified,live-preflight,live-verified}.json`. Chưa có duyệt người hoặc audio cho batch này.

**Đang xử lý:** Full015/016 blind review Jason 400/400 theo revision cũ; phát hiện câu 12 Full016 có hai đáp án hợp lý và bốn ghi chú nhỏ, Helmholtz đang chỉnh sửa, cần blind review revision mới trước seed. Darwin soạn Core053, Anscombe Full017/018, Zeno TOEIC Listening002/003. TTS 41898 xác nhận 224/600, 86927 và 45265 vẫn đang chạy. Native SW live schema/ảnh/audio/admin/browser còn pending. Chưa đạt toàn bộ plan.

## Snapshot live mới nhất — 25/11/2026, 07:52 ICT

**QA live:** 228 đề (171 published, 57 draft), 11.870 câu, 4.203 nhóm; fingerprint thiếu/trùng/sai lệch đều 0. Thiếu 72 đề và 13.130 câu theo ngưỡng 300/25.000. Core050/051 đã seed thêm 300 headword, đọc lại đủ 300 bản ghi và 6.000 trường khớp local. Tổng 10.828 bản ghi, 9.233 headword rows, 9.212 headword phân biệt (thiếu 788); IPA US/UK đủ 9.233/9.233; audio US 3.598/9.233 (thiếu 5.635), UK 3.598/8.310 theo ngưỡng 90% (thiếu 4.712). Ví dụ song ngữ và nguồn 10.828/10.828. Các số lượng học liệu còn lại giữ nguyên snapshot 07:48. Core050/051 đã qua editorial độc lập, sửa 33/52 mục, kiểm chứng 600 IPA từ raw receipt và 435 gloss nguồn, 600 ví dụ EN/VI không trùng toàn bộ DB trước seed. Receipts `core050-revised-{provenance-verified,live-preflight,live-verified}.json` và tương tự `core051`; reviewed=false, CEFR một phần là ước lượng.

**Đang xử lý:** Full015/016 đã soạn 400 câu, strict pass và blind packs đúng revision; Jason đang blind review. Anscombe được giao Full017/018, Zeno soạn TOEIC Listening002/003, Darwin sửa Core052 theo editorial. Batch TTS 41898 xác nhận 96/600; session IELTS Listening/Full007–008 86927 và VOA004 45265 tiếp tục được xác nhận đang chạy. Đã chuẩn hóa LF cho IT Core001 và thêm `.gitattributes` giữ nguyên byte JSON từ vựng qua các checkout Windows; Python vocab pipeline 10/10 PASS, kiểm tra diff sạch. Native SW live schema/ảnh/audio/admin/browser còn pending. Chưa hoàn thành toàn bộ plan.

## Snapshot live mới nhất — 25/11/2026, 07:48 ICT

**QA live:** 228 đề (171 published, 57 draft), 11.870 câu, 4.203 nhóm; fingerprint thiếu/trùng/sai lệch đều 0. Thiếu 72 đề và 13.130 câu theo ngưỡng 300/25.000. Core049 đã seed 150 headword và đọc lại chính xác 150 bản ghi, 3.000 trường; tổng 10.528 bản ghi, 8.933 headword rows, 8.912 headword phân biệt (thiếu 1.088). IPA US/UK đủ 8.933/8.933; audio US 3.598/8.933 (thiếu 5.335), UK 3.598/8.040 theo ngưỡng 90% (thiếu 4.442). Ví dụ song ngữ và nguồn 10.528/10.528. 22 bộ, 445 bài, 16.630 liên kết; 452 bài nghe có URL, VOA 55/70. Receipts Core049 `core049-revised-{provenance-verified,live-preflight,live-verified}.json`; CEFR chủ yếu ước lượng, chưa duyệt người.

**Đề thi:** Full 14/62, Mini 7/30, Listening 1/15, Reading 4/15, Part 90/70 (đủ 7 part), SW 0/10 (schema live chưa có), THPT 25/25, VSTEP 2/15, IELTS AR 4/15, IELTS Listening 2/15, Placement 5/5, Grammar 44/20, Vocab 30/20. Placement001–005 đã upload 25 MP3, tải lại toàn bộ khớp SHA256/bytes/owner/metadata, 111 lượt thoại, 4.635.381 bytes; 5 đề vẫn draft, chờ admin. Receipts `placement001-005-audio-{local,live}-verified.json`.

**Đang xử lý:** Core050/051 chỉnh theo review, Core052 đã soạn và đang review; Full015/016 đang hoàn thiện. Batch Kokoro tái sử dụng engine, hỗ trợ đường dẫn lemma Unicode và kiểm tra hash; smoke 8/8, cache rerun 8/8, `content:test` 87/87 pass. Session 41898 xác nhận đang chạy 64/600 audio; 86927 (IELTS L/Full007–008) và 45265 (VOA004) cũng xác nhận đang chạy. VOA004 còn 15 bài chưa seed. SW native 10 bộ/190 task và 70 MP3 local đã xác minh; schema live, 70 ảnh, remote audio, admin và browser thực tế còn pending. Chưa hoàn thành toàn bộ plan.

## Snapshot live mới nhất — 25/11/2026, 07:33 ICT

**QA live:** 228 đề (171 published, 57 draft), 11.870 câu, 4.203 nhóm; fingerprint thiếu/trùng/sai lệch đều 0. Thiếu 72 đề theo ngưỡng 300 và 13.130 câu theo ngưỡng 25.000. 8.762/10.000 headword phân biệt (thiếu 1.238), 8.783 headword rows, 10.378 bản ghi từ/cụm từ. IPA US/UK đủ 8.783/8.783, audio US 3.598/8.783 (thiếu 5.185), UK 3.598/7.905 theo ngưỡng 90% (thiếu 4.307). Ví dụ song ngữ và nguồn 10.378/10.378. 22 bộ, 445 bài, 16.630 liên kết. 452 bài nghe có URL, VOA 55/70. Các chỉ tiêu học liệu khác đạt số lượng như snapshot trước; chất lượng và media có điều kiện kiểm tra riêng.

**Đề thi:** Full 14/62, Mini 7/30, Listening 1/15, Reading 4/15, Part 90/70 (đủ cả 7 part), SW 0/10 (schema live chưa có), THPT 25/25, VSTEP 2/15, IELTS AR 4/15, IELTS Listening 2/15, Placement 5/5, Grammar 44/20, Vocab 30/20. Full013/014 blind review 400/400 đúng revision; strict dry-run 0 lỗi, preflight 11.470 fingerprint live không trùng; seed 2 đề draft và 4 QA record thành công. Đọc lại 400 câu, 206 nhóm, 6.958 trường khớp local. Admin mẫu 10 câu/đề còn pending, media chưa xác minh. Receipts full013-014-{review-verified,live-preflight,live-verified}.json.

**Media:** Core031 300 MP3 US/UK kiểm tra local và tải lại remote 300/300 khớp SHA256, bytes, owner và metadata. SW001–010 examiner 70 MP3 đã xác minh local (2.734.878 bytes), chưa upload. Kiểm tra lại danh sách audio thiếu với đủ cột IPA: 5.164 lemma thiếu cả hai giọng, 5.163 phù hợp tên file ASCII; résumé cần hỗ trợ riêng. Receipt headword-audio-missing-20261125-0727.json đã sửa sai lệch do projection thiếu IPA. Các session Placement 41583, IELTS L/Full007–008 86927 và VOA004 45265 được xác nhận còn chạy.

**Đang xử lý:** Core049 đã qua kiểm tra nguồn và QA biên tập, cần chỉnh nghĩa/bản dịch; Jason đang sửa và review Core050. Core050/051 mỗi batch 150 headword đã soạn, Core051 đang review độc lập, Darwin tiếp tục Core052. Anscombe soạn Full015/016. VOA004 15 bài đã xác minh nguồn và preflight, đang TTS, chưa seed. SW native local đủ 10 bộ/190 task, PGlite migration 1–6 và adversarial integration pass, content:test 86/86 pass; schema live, 70 ảnh, remote audio, admin và browser thực tế còn pending. Chưa hoàn thành toàn bộ plan.

## Snapshot live mới nhất — 25/11/2026, 07:12 ICT

**QA live:** 226 đề (171 published, 55 draft), 11.470 câu, 3.997 nhóm; fingerprint thiếu/trùng/sai lệch đều 0. Thiếu 74 đề theo ngưỡng 300 và 13.530 câu theo ngưỡng 25.000. 8.762/10.000 headword phân biệt (thiếu 1.238), tổng 10.378 bản ghi từ/cụm từ. IPA US/UK đều 8.783/8.783; audio US 3.448/8.783, UK 3.448/7.905 theo ngưỡng 90%. 452 bài nghe có URL, VOA 55/70. Các chỉ tiêu học liệu và bộ từ vựng khác giữ nguyên snapshot 07:00. QA exit 0, log content/_reports/qa-live-2026-11-25-0712.log.

**Đã xác minh:** Full011/012 revision đã qua blind review độc lập 400/400; strict dry-run 0 lỗi, đối chiếu fingerprint với toàn bộ 11.070 câu trước seed không trùng. Seed hai đề draft thành công, đồng bộ 4 bản ghi QA. Đọc lại 400/400 câu, 206 nhóm và 5.742 trường dữ liệu từ Supabase khớp local; admin pending, media chưa xác minh. TOEIC Full 12/62, thiếu 50; phân bổ các loại khác giữ nguyên. Receipts content/_reports/full011-012-live-preflight.json và full011-012-live-verified.json.

**Đang xử lý:** Jason được giao review độc lập Core049, Darwin soạn Core050, Anscombe soạn Full013/014, Zeno nghiên cứu 15 VOA còn thiếu, Helmholtz tiếp tục SW native. Bốn session TTS 72545/41583/86927/74531 đã xác nhận còn chạy. Lần content:test trước fix SW survey 81/82; chạy lại session 65564, kiểm tra SW regression đã pass, chờ kết quả toàn bộ. SW 10 bộ/190 task mới ở local; chưa triển khai schema live. Chưa hoàn thành toàn bộ plan.

## Snapshot live mới nhất — 25/11/2026, 07:00 ICT

**QA live:** 224 đề (171 published, 53 draft), 11.070 câu, 3.791 nhóm; fingerprint thiếu/trùng/sai lệch đều 0. 10.378 bản ghi từ/cụm từ, 10.357 lemma toàn bộ, 8.783 headword rows thuộc 8.762 headword phân biệt (thiếu 1.238). IPA US/UK đều 8.783/8.783; audio US 3.448/8.783 (thiếu 5.335), UK 3.448/7.905 theo ngưỡng 90% (thiếu 4.457). Ví dụ song ngữ và provenance 10.378/10.378. 22 bộ, 445 bài, 16.630 liên kết. Thiếu 76 đề theo ngưỡng 300 và 13.930 câu theo ngưỡng 25.000. QA exit 0, `content/_reports/qa-live-2026-11-25-0700.log`.

**Phân bổ đề:** Full 10/62, Mini 7/30, Listening 1/15, Reading 4/15, Part 90/70 (đủ cả 7 part), SW 0/10 (schema chưa có live), THPT 25/25, VSTEP 2/15, IELTS AR 4/15, IELTS Listening 2/15, Placement 5/5, Grammar 44/20, Vocab 30/20. Listening 452/400 bài có URL, gồm VOA 55/70 (thiếu 15); VOA Reading 60/60. Các chỉ tiêu số lượng học liệu khác giữ nguyên và đạt theo QA live; chất lượng và media vẫn có điều kiện kiểm tra riêng.

**Đã xác minh:** VOA002/003 seed 42 nguồn, 42 bài, 449 đoạn song ngữ; độc lập đọc lại tất cả nguồn, segment, owner, URL, metadata, tải 42/42 MP3 remote khớp SHA-256 và 11.328.066 bytes. Core048 thêm 150 headword, 300 ví dụ song ngữ, 300 IPA đối chiếu nguồn, strict pass, preflight toàn bộ 10.228 bản ghi không trùng; seed exit 0, đọc lại 150/150 và 3.000 trường khớp. Core048 CEFR chủ yếu C1 ước lượng, chưa duyệt người. Receipts `content/_reports/voa-002-003-audio-live-verified.json`, `core048-{provenance-verified,live-preflight,live-verified}.json`.

**Đang xử lý:** Core031 TTS và Placement TTS đã xác nhận session 72545/41583 vẫn chạy, lần đếm 148/300 và 9/25 MP3. IELTS L001/002 và Full007/008 TTS khởi chạy tuần tự session 86927 với input hash đã đối chiếu. Giao subagent Core049, Full011/012 blind review revision sửa, Full013/014, 15 VOA còn thiếu, frontend native SW. SW schema và 10 bộ local chưa triển khai live. Chưa đạt toàn bộ plan.

## Snapshot live mới nhất — 25/11/2026, 06:47 ICT

**QA live:** 224 đề (171 published, 53 draft), 11.070 câu, 3.791 nhóm; fingerprint thiếu/trùng/sai lệch đều 0. Có 10.228 bản ghi từ/cụm từ, 10.207 lemma toàn bộ, 8.633 headword rows thuộc 8.612 headword phân biệt (thiếu 1.388). IPA US và UK đều 8.633/8.633; audio US 3.448/8.633 (thiếu 5.185), UK 3.448/7.770 theo ngưỡng 90% (thiếu 4.322). Ví dụ song ngữ và provenance 10.228/10.228. 22 bộ, 445 bài, 16.630 liên kết. Thiếu 76 đề theo ngưỡng 300 và 13.930 câu theo ngưỡng 25.000. QA exit 0, log `content/_reports/qa-live-2026-11-25-0647.log`.

**Phân bổ đề:** Full 10/62, Mini 7/30, Listening 1/15, Reading 4/15, Part 90/70 (đủ cả 7 part), SW 0/10 (schema native chưa có live), THPT 25/25, VSTEP 2/15, IELTS AR 4/15, IELTS Listening 2/15, Placement 5/5, Grammar 44/20, Vocab 30/20. Ngưỡng số lượng khác đạt như snapshot 02:26; VOA Listening còn 13/70, VOA Reading 60/60. Chất lượng, media và duyệt người vẫn là các điều kiện riêng.

**Đã xác minh:** Core047 thêm 150 headword phân biệt, 300 ví dụ song ngữ và 300 IPA đối chiếu nguồn; strict pass, preflight không trùng toàn DB sau sửa một ví dụ, seed và đọc lại 150/150 (2.850 trường) khớp nguồn. Core047 CEFR C1 ước lượng, chưa duyệt người. IPA UK legacy 100/100 cập nhật live, đồng bộ 122 tham chiếu trong 7 file local, nguồn fallback ghi rõ và reviewed=false. Core030 300 MP3 và Part3/4 008–010 69 MP3 đã qua SHA256/bytes/ffprobe/decode local, upload và đọc lại remote toàn bộ 369/369 file khớp hash, owner URL và metadata. Receipts `content/_reports/core047-{provenance-verified,live-preflight,live-verified}.json`, `legacy-headword-uk-local-synced.json`, `core030-audio-{local,live}-verified.json`, `p3-p4-008-010-audio-{local,live}-verified.json`. Legacy collection local vẫn còn lỗi strict tồn tại trước lần đồng bộ IPA, cần đối chiếu đúng lemma/nghĩa với dữ liệu live.

**Đang xử lý:** VOA002/003 gồm 42 bài, 449 đoạn đối thoại có chứng cứ nguồn và 42 MP3 đã kiểm tra local; preflight live không trùng slug/source/path, 6 câu ngắn thông dụng trùng nguyên văn nhưng khác hội thoại. Chưa seed/upload. Core031 và Placement TTS vẫn chạy (72545/41583). Core048 đang soạn; Full011/012 cần sửa bốn câu và fresh blind review trước seed; Full013/014 và SW009/010 đang giao subagent. SW001–008 đã có 56 MP3 examiner local và seed SQL offline 8 bộ/152 task; schema cần hoàn tất kiểm tra bảo vệ draft, publish media và lịch sử revision trước apply live. `content:test` lần gần nhất 82/82 pass, cần chạy lại sau thay đổi mới. Chưa đạt toàn bộ plan.

## Snapshot live mới nhất — 25/11/2026, 03:03 ICT

**QA live sau Full009/010 và Core029 audio:** 224 đề (171 published, 53 draft), 11.070 câu, 3.791 nhóm; fingerprint thiếu/trùng/sai lệch đều 0. 10.078 từ/cụm từ, 10.057 lemma toàn bộ, 8.483 headword rows thuộc 8.462 headword phân biệt (thiếu 1.538). IPA US 8.483/8.483, UK 8.383/8.483 (thiếu 100); audio US 3.298/8.483 (thiếu 5.185), UK 3.298/7.635 theo ngưỡng 90% (thiếu 4.337). Ví dụ song ngữ và provenance đều 10.078/10.078. 22 bộ, 445 bài, 16.630 liên kết. Thiếu 76 đề theo ngưỡng 300 và 13.930 câu theo ngưỡng 25.000. QA exit 0, log content/_reports/qa-live-2026-11-25-0303.log.

**Phân bổ đề:** TOEIC Full 10/62, Mini 7/30, Listening 1/15, Reading 4/15, Part 90/70 (đủ 7 part), SW 0/10; THPT 25/25, VSTEP 2/15, IELTS AR 4/15, IELTS Listening 2/15, Placement 5/5, Grammar 44/20, Vocab 30/20. Các chỉ tiêu học liệu phụ trợ giữ nguyên snapshot 02:50.

**Đã xác minh:** Full009/010 blind review độc lập 400/400 đúng revision cf68a11f/2e46cdf9; strict dry-run 0 lỗi mỗi đề, preflight 10.670 fingerprint live + 400 mới không trùng. Seed draft và sync QA exit 0; direct readback khớp 400 câu, 206 nhóm, 108 nhóm transcript và 4 QA đúng revision. Admin mẫu 10 câu mỗi đề còn pending; ảnh/audio thật chưa được review. Receipts content/_reports/full-009-010-live-preflight.json và qe-full-00{9,10}-live-verified.json. Core029 tạo 300 MP3 US/UK cho 150 lemma, đối chiếu SHA256/bytes, ffprobe mono 24 kHz và decode 300/300; 1.492.092 bytes, 0,504–1,344 giây. Upload 300/300, đọc lại 300 metadata và URL owner, tải lại 300 file khớp hash. Manifest SHA 02f4cc0ee776f6af25cf38dcd86783b5b0f29546bd7b5b8d48dd061d1b13f3c9. Receipts core029-audio-{local,live}-verified.json. npm run content:test 81/81 pass.

**Đang xử lý:** Core030 TTS session 88914, VOA002/003 session 40799, Part3/4 session 28662. SW migration đã có local nhưng QA live xác nhận schemaUnavailable=true; chưa seed native. Jason được giao blind review SW007/008 theo revision chính xác; Core047 và Full011/012 đang soạn. 100 IPA UK còn thiếu đã rà danh sách candidate, cần kiểm tra nguồn/biến thể hoặc fallback có ghi provenance và reviewed=false. Chưa đạt toàn bộ plan.

## Snapshot trước Full009/010 và Core029 — 25/11/2026, 02:50 ICT

**QA live sau Legacy009/010:** 222 đề (171 published, 51 draft), 10.670 câu, 3.585 nhóm; fingerprint thiếu/trùng/sai lệch đều 0. Có 10.078 từ/cụm từ, 10.057 lemma toàn bộ, 8.483 headword rows thuộc 8.462 headword phân biệt (thiếu 1.538). IPA US 8.483/8.483, UK 8.383/8.483 (thiếu 100); audio US 3.148/8.483 (thiếu 5.335), UK 3.148/7.635 theo ngưỡng 90% (thiếu 4.487). **Ví dụ song ngữ ≥2: 10.078/10.078; provenance 10.078/10.078 (đều đủ)**. 22 bộ, 445 bài, 16.630 liên kết. Thiếu 78 đề theo ngưỡng 300 và 14.330 câu theo ngưỡng 25.000. QA exit 0, log content/_reports/qa-live-2026-11-25-0250.log.

**Đã xác minh:** Legacy009/010 hoàn tất 178 bản ghi/356 cặp ví dụ song ngữ mới. Parent đọc toàn bộ và sửa bốn mục (thank you for your patience, vacancy, Will it take long to recover?, zoning). Preflight chung 10.078 bản ghi và hai batch không trùng ví dụ EN/VI; cập nhật có điều kiện và đọc lại độc lập 178/178 đúng ví dụ, mọi trường ngoài examples/updated_at giữ nguyên. Đồng bộ 90+73 tham chiếu local, giữ 11+8 mảng hợp lệ, mỗi batch qua 8 file. Receipts content/_reports/legacy-examples-{009,010}-{live-preflight,live-verified,local-synced}.json. Toàn bộ 898 mục thiếu ví dụ legacy trong snapshot đã được xử lý. Vẫn cần duyệt chất lượng người và phát âm/media.

**Đang xử lý:** Full009/010 đã sửa theo phản biện, blind revision mới cf68a11f/2e46cdf9, giao Jason giải độc lập cả 400 câu trước seed. Core047, SW007/008, schema/runtime SW và các đề tiếp theo đang giao subagent; SW chưa có native set live. Các ngưỡng còn thiếu và phân bổ đề giữ nguyên snapshot 02:38. Chưa đạt toàn bộ plan.

## Snapshot trước Legacy009/010 — 25/11/2026, 02:44 ICT

**QA live sau Core046 và legacy examples008:** 222 đề (171 published, 51 draft), 10.670 câu, 3.585 nhóm; fingerprint thiếu/trùng/sai lệch đều 0. Có 10.078 từ/cụm từ, 10.057 lemma toàn bộ, 8.483 headword rows thuộc 8.462 headword phân biệt (thiếu 1.538). IPA US 8.483/8.483, UK 8.383/8.483 (thiếu 100); audio US 3.148/8.483 (thiếu 5.335), UK 3.148/7.635 theo ngưỡng 90% (thiếu 4.487); ví dụ song ngữ 9.900/10.078 (thiếu 178), provenance 10.078/10.078. 22 bộ, 445 bài, 16.630 liên kết. Thiếu 78 đề theo ngưỡng 300, 14.330 câu theo ngưỡng 25.000. QA exit 0, log content/_reports/qa-live-2026-11-25-0244.log.

**Đã xác minh:** Core046 150 headword, 300 ví dụ song ngữ, 300 IPA đối chiếu raw source có giấy phép, 11 batch IPA, 150 sense không phải biến thể, compiler check và strict 0 lỗi. Preflight 9.928 bản ghi không trùng, dry-run và seed exit 0, đọc lại 150/150 khớp mọi trường nguồn và UUID original. Receipts content/_reports/core046-{provenance-verified,live-preflight,live-verified}.json. CEFR 146 C1/4 B2 ước lượng, chưa duyệt người. Legacy008 bổ sung 100 bản ghi/200 ví dụ song ngữ nguyên bản, preflight toàn DB không trùng, cập nhật có điều kiện, đọc lại 100/100, đồng bộ 94 tham chiếu local qua 8 file, giữ 11 mảng ví dụ hợp lệ. Receipts content/_reports/legacy-examples-008-{live-preflight,live-verified,local-synced}.json.

**Đang xử lý:** Full009/010 đã soạn 400 câu (strict 0 lỗi theo agent, chưa seed) và SW005/006 38 task (strict 0 lỗi theo agent, chưa seed), đã giao blind review độc lập đúng revision. Legacy009/010 đang soạn 178 mục còn lại. Agent schema/runtime SW gặp lỗi giới hạn 5 browser turn đồng thời, đã giao lại sau khi có slot. Core029/Part3–4 TTS session 18071/28662 xác nhận vẫn chạy, lần đếm gần nhất 152/300 và 59/69 MP3. Chưa xác minh media mới, duyệt admin và E2E. Phân bổ đề và các chỉ tiêu khác giữ nguyên snapshot 02:38. Chưa đạt toàn bộ plan.

## Snapshot trước Core046 — 25/11/2026, 02:38 ICT

**QA live sau Core045 và legacy examples007:** 222 đề (171 published, 51 draft), 10.670 câu, 3.585 nhóm; fingerprint thiếu/trùng/sai lệch đều 0. Có 9.928 từ/cụm từ, 9.907 lemma toàn bộ, 8.333 headword rows thuộc 8.312 headword phân biệt (thiếu 1.688). IPA US 8.333/8.333, UK 8.233/8.333 (thiếu 100); audio US 3.148/8.333 (thiếu 5.185), UK 3.148/7.500 theo ngưỡng 90% (thiếu 4.352); ví dụ song ngữ 9.650/9.928 (thiếu 278), provenance 9.928/9.928. 22 bộ, 445 bài, 16.630 liên kết. Thiếu 78 đề theo ngưỡng 300, 14.330 câu theo ngưỡng 25.000. QA exit 0, log content/_reports/qa-live-2026-11-25-0238.log.

**Phân bổ đề:** TOEIC Full 8/62, Mini 7/30, Listening 1/15, Reading 4/15, Part 90/70 (đủ 7 part), SW 0/10; THPT 25/25, VSTEP 2/15, IELTS Academic Reading 4/15, IELTS Listening 2/15, Placement 5/5, Grammar 44/20, Vocab 30/20. Các chỉ tiêu số lượng học liệu phụ trợ giữ nguyên so với snapshot trước; 410/400 bài nghe có URL, VOA Listening 13/70. Số lượng và URL chưa chứng minh chất lượng hoặc khả năng phát media.

**Đã xác minh:** Core045 150 headword, 300 ví dụ song ngữ, 300 IPA đúng nguồn có giấy phép, strict 0 lỗi. Thay ví dụ maid bị trùng bản dịch trước preflight 9.778 bản ghi, seed và đọc lại trực tiếp 150/150 khớp mọi trường nguồn được nhập và UUID original. CEFR C1 ước lượng, chưa duyệt người. Receipts content/_reports/core045-{provenance-verified,live-preflight,live-verified}.json. Legacy007 bổ sung 100 bản ghi/200 ví dụ song ngữ nguyên bản, preflight không trùng, cập nhật có điều kiện và đọc lại 100/100, đồng bộ 97 tham chiếu local, giữ 9 mảng ví dụ hợp lệ. Receipts content/_reports/legacy-examples-007-{live-preflight,live-verified,local-synced}.json. Content:test parent 74/74 pass.

**Đang xử lý:** Core046, legacy008, Full009/010, SW005/006 và schema/runtime SW native đã giao subagent. SW001–004 có blind review 76 task đúng revision; còn 2 lưu ý SW004, chưa seed và chưa xác minh media/admin/browser. TTS Core029 và Part3/4 008–010 session 18071/28662 được xác nhận vẫn chạy. Chưa đạt toàn bộ plan.

## Snapshot trước Core045 — 25/11/2026, 02:26 ICT

**QA live sau Core044 và legacy examples005/006:** 222 đề (171 published, 51 draft), 10.670 câu, 3.585 nhóm; fingerprint thiếu/trùng/sai lệch đều 0. Có 9.778 từ/cụm từ, 9.757 lemma toàn bộ, 8.183 headword rows thuộc 8.162 headword phân biệt (thiếu 1.838). IPA US 8.183/8.183, UK 8.083/8.183 (thiếu 100); audio US 3.148/8.183 (thiếu 5.035), UK 3.148/7.365 theo ngưỡng 90% (thiếu 4.217); ví dụ song ngữ 9.400/9.778 (thiếu 378), provenance 9.778/9.778. 22 bộ, 445 bài, 16.630 liên kết. Thiếu 78 đề theo ngưỡng 300, 14.330 câu theo ngưỡng 25.000. Log QA `content/_reports/qa-live-2026-11-25-0226.log`.

**Phân bổ đề:** TOEIC Full 8/62, Mini 7/30, Listening 1/15, Reading 4/15, Part 90/70 (đủ cả 7 part), SW 0/10; THPT 25/25, VSTEP 2/15, IELTS Academic Reading 4/15, IELTS Listening 2/15, Placement 5/5, Grammar 44/20, Vocab 30/20. 410/400 bài nghe có URL (200 song ngữ, 210 giáo trình), VOA Listening 13/70, VOA Reading 60/60. Reading 552/500 (A2/B1/B2/C1: 111/167/164/110). 120 chủ điểm ngữ pháp/2.400 câu, 200 speaking, 150 writing, 100 blog, 60 tài liệu, 12 khóa/124 bài, 44 âm IPA, 625 cặp tối thiểu, 200 động từ bất quy tắc, 800 phrasal, 500 idiom, 1.500 collocation, 400 expression; đủ 13 họ collection theo plan. Số lượng và URL chưa chứng minh chất lượng hoặc khả năng phát media.

**Đã xác minh:** Core044 150 headword, 300 ví dụ song ngữ và 300 IPA đúng nguồn có giấy phép, strict 0 lỗi, preflight 9.628 bản ghi không trùng, seed và đọc lại 150/150 đúng trường nguồn và UUID. CEFR C1 ước lượng, chưa duyệt người. Receipts `content/_reports/core044-{provenance-verified,live-preflight,live-verified}.json`. Legacy005/006 bổ sung 200 bản ghi/400 ví dụ song ngữ nguyên bản, sửa 5 cặp ở batch006, kiểm tra không trùng toàn DB, cập nhật có điều kiện và đọc lại 200/200, đồng bộ 96 + 91 liên kết local, giữ các ví dụ hợp lệ. Receipts `content/_reports/legacy-examples-00{5,6}-{live-preflight,live-verified,local-synced}.json`. Core028 đủ 300 MP3 (1.506.204 byte, 0,456–1,224 giây), SHA/bytes/ffprobe/decode và tải lại remote 300/300 HTTP200 khớp owner URL/metadata; receipts `content/_reports/core028-audio-{local,live}-verified.json`.

**Đang xử lý:** Core045, legacy007, Full009/010 giao subagent. SW003 blind review pass; SW001/002/004 sửa các task Writing6/7 theo phản biện, strict 0 lỗi, giao fresh blind review 57 task đúng revision. Chưa seed đề SW, còn schema, media, admin và E2E runtime. Core029 và Part3/4 008–010 xác nhận còn chạy (session 18071/28662, Part3/4 54/69 MP3 lần đếm gần nhất). `content:test` parent session 40852 còn chạy. Chưa đạt toàn bộ plan.
## Snapshot trước Core044 — 25/11/2026, 02:10 ICT

**QA live toàn bộ sau Core043 và legacy examples004:** 222 đề (171 published, 51 draft), 10.670 câu, 3.585 nhóm; fingerprint thiếu/trùng/sai lệch đều 0. Có 9.628 bản ghi từ/cụm từ, 9.607 lemma toàn bộ, 8.033 headword rows thuộc 8.012 headword phân biệt (thiếu 1.988). IPA US 8.033/8.033, UK 7.933/8.033 (thiếu 100); audio US 2.998/8.033 (thiếu 5.035), UK 2.998/7.230 theo ngưỡng 90% (thiếu 4.232); ví dụ song ngữ 9.050/9.628 (thiếu 578), provenance 9.628/9.628. 22 bộ, 445 bài, 16.630 liên kết. Thiếu 78 đề theo ngưỡng 300, 14.330 câu theo ngưỡng 25.000. Log QA: content/_reports/qa-live-2026-11-25-0210.log.

**Phân bổ đề:** TOEIC Full 8/62, Mini 7/30, Listening 1/15, Reading 4/15, Part 90/70 (đủ cả 7 part), SW 0/10; THPT 25/25, VSTEP 2/15, IELTS Academic Reading 4/15, IELTS Listening 2/15, Placement 5/5, Grammar 44/20, Vocab 30/20. Các ngưỡng số lượng học liệu phụ trợ đạt: 120 chủ điểm ngữ pháp đủ bài tập/quiz, 2.400 câu, 552 bài đọc, 410 bài nghe có URL, 200 speaking, 150 writing, 100 blog, 60 tài liệu, 12 khóa/124 bài, 44 âm IPA, 625 cặp tối thiểu, 200 động từ bất quy tắc, 800 phrasal, 500 idiom, 1.500 collocation, 400 expression. URL presence và số lượng không chứng minh chất lượng/media hoàn chỉnh.

**Đã xác minh:** Core042/043 tổng 300 headword, 600 ví dụ song ngữ, 600 IPA có chứng cứ nguồn, strict 0 lỗi, preflight không trùng, seed exit 0, đọc lại 300/300 khớp các trường nguồn và source UUID. Receipts content/_reports/core04{2,3}-{provenance,live}-verified.json. Core042 có hai biến thể UK CEFR-J alias được ghi trong receipt; Core043 CEFR ước lượng theo rank, chưa duyệt người. Legacy examples003/004 bổ sung 200 nghĩa, 400 ví dụ song ngữ sau đối chiếu snapshot, không trùng toàn DB, cập nhật có điều kiện và đọc lại đủ, đồng bộ 87 + 92 tham chiếu local (bảo toàn 15 + 11 mảng ví dụ hợp lệ). Receipts content/_reports/legacy-examples-00{3,4}-{live-verified,local-synced}.json. Batch004 sửa sáu ví dụ/bản dịch trước cập nhật.

CEFR Placement001–005: 300/300 blind review đúng revision, strict 0, preflight không trùng, seed draft, đọc lại 300 câu/100 nhóm/25 transcript song ngữ và 10 QA. Full007/008: 400/400 blind review revision sau sửa, strict 0, preflight 400 fingerprint mới, seed draft, đọc lại 400 câu/206 nhóm/108 transcript và 4 QA. Receipts content/_reports/qe-placement-00{1..5}-live-verified.json và qe-full-00{7,8}-live-verified.json. Tất cả đề mới còn cổng admin, audio/image và chất lượng bản dịch cần kiểm tra; Placement chưa hiệu chỉnh thực nghiệm.

**Đang xử lý:** Core044, Full009/010, legacy examples006 đang giao agent; legacy examples005 đã soạn 100 nghĩa/200 cặp, chờ parent kiểm tra và cập nhật. SW001/002 blind review 38/38, 33 pass, 3 lưu ý, 2 W6 cần bổ sung thông tin; SW003/004 đã soạn 38 task, strict pass và giao blind review. Agent báo runtime SW typecheck/lint và content:test 74/74 pass; parent chưa chạy lại, browser timing/media và schema/seed DB còn mở. Core028 và Part3/4 008–010 phiên 68633/28662 xác nhận còn chạy, đếm gần nhất 260/300 và 51/69 MP3, chưa upload. Content:test trước runtime SW 69/69 pass. Chưa đạt toàn bộ plan.

## Snapshot trước Core042/043 — 25/11/2026, 01:45 ICT

**QA live sau Core041 và phục hồi nguồn legacy:** 215 đề (171 published, 44 draft), 9.970 câu, 3.279 nhóm; fingerprint thiếu/trùng/sai lệch đều 0. Có 9.328 bản ghi từ/cụm từ, 9.307 lemma toàn bộ, 7.733 headword rows và 7.712 headword phân biệt (thiếu 2.288). IPA US 7.733/7.733, UK 7.633/7.733 (thiếu 100); audio US 2.998/7.733, UK 2.998/6.960 theo ngưỡng 90%; ví dụ song ngữ 8.550/9.328 (thiếu 778), provenance 9.328/9.328 (đủ). 22 bộ, 445 bài, 16.630 liên kết. Thiếu 85 đề theo ngưỡng 300 và 15.030 câu theo ngưỡng 25.000; phân bổ chi tiết 317 đề vẫn chưa đủ.

**Đã xác minh:** Core041 150 headword, 300 ví dụ song ngữ, 300 IPA đúng nguồn có giấy phép (21 batch), strict 0 lỗi, preflight 9.178 bản ghi, seed exit 0 và đọc lại đủ 150/150. Receipt `content/_reports/core041-{provenance,live}-verified.json`. Khôi phục source original cho 1.448 nghĩa từ legacy bằng lịch sử Git commit 476a581d6ba35323a8b18ea673d245635988f81f, khớp chính xác word/POS/meaning_vi/definition_en, đọc lại trực tiếp 1.448/1.448 và đồng bộ 1.312 tham chiếu local trong 8 file (196 đã original). Chứng cứ chỉ xác lập nguồn nghĩa/định nghĩa, chưa xác minh IPA, danh sách bên thứ ba hoặc duyệt người. Receipt `content/_reports/legacy-source-{history-verified,live-verified,local-synced}.json`. Core027 đủ 300 MP3 US/UK, 1.408.428 byte, 0,456–1,296 giây, kiểm tra SHA/bytes/voice/ffprobe/ffmpeg decode và đọc lại 300 URL, metadata, SHA tải từ remote sau upload. Receipt `content/_reports/core027-audio-{local,live}-verified.json`. content:test 69/69 pass trước đồng bộ legacy/Core041.

**Đang xử lý:** Core042 đang soạn, Full007/008 và CEFR Placement001–005 (700 câu) đã sửa và giao blind review độc lập theo revision mới. Hai bộ TOEIC Speaking/Writing đầu tiên đang soạn và kiểm tra schema/runtime. Legacy examples003 đã soạn 200 ví dụ song ngữ, đã sửa hai bản dịch; đang kiểm tra và cập nhật live. TTS Core028 và Part3/4 008–010 đang theo dõi cùng session. Duyệt admin, media, UI/browser và các chỉ tiêu còn thiếu chưa hoàn tất.

## Snapshot trước Core041 — 25/11/2026, 01:33 ICT

**QA live sau Core040 và ví dụ legacy 002:** 215 đề (171 published, 44 draft), 9.970 câu, 3.279 nhóm; fingerprint thiếu/trùng/sai lệch 0. Có 9.178 bản ghi từ/cụm từ, 9.157 lemma toàn bộ, 7.583 headword rows thuộc 7.562 headword phân biệt (thiếu 2.438). IPA US 7.583/7.583, UK 7.483/7.583; audio US 2.848/7.583, UK 2.848/6.825 theo ngưỡng 90%; ví dụ song ngữ 8.400/9.178 (thiếu 778), provenance 7.730/9.178 (thiếu 1.448). 22 bộ, 445 bài, 16.630 liên kết.

**Đã xác minh:** Core040 strict 0 lỗi, 150 lemma, 300 ví dụ nguyên bản, 300 IPA khớp nguồn và hash 4 batch (US `postman` dùng biến thể có trong nguồn), live preflight 9.028 bản ghi không trùng lemma/ví dụ, seed exit 0 và đọc lại trực tiếp 150/150 đầy đủ trường. Receipt `content/_reports/core040-{provenance,live}-verified.json`. Legacy 002 bổ sung 200 ví dụ song ngữ cho 100 mục, chỉnh 3 ví dụ trong QA biên tập, kiểm tra không trùng toàn DB, cập nhật có điều kiện và đọc lại 100/100, các trường còn lại giữ nguyên. Đồng bộ 87 tham chiếu đúng nghĩa trong 8 file local, giữ 14 tham chiếu đã có ví dụ. Receipt `content/_reports/legacy-examples-002-{live-verified,local-synced}.json`. Snapshot 1.448 bản ghi thiếu source lưu `content/_reports/legacy-source-missing-snapshot.json`; tất cả thiếu lists/topics, chưa đủ bằng chứng để gắn nguồn hợp lệ.

**Đang xử lý:** Placement 001–005 đã có 300 câu trả lời độc lập, phát hiện bốn câu có khả năng mơ hồ và một số nhiễu B2/C1 cần cải thiện; đã giao agent sửa và tạo revision mới trước blind review lại. Core041 và legacy examples 003 đang soạn, Full007/008 tiếp tục chờ agent. Hai phiên TTS 28662 và 34898 vẫn chạy, đếm lần cuối 41/69 và 298/300 MP3, chưa upload. content:test đang chạy lại sau các thay đổi. Cổng duyệt admin, media và các chỉ tiêu còn thiếu vẫn mở.

## Snapshot trước Core040 và ví dụ legacy 002 — 25/11/2026, 01:25 ICT

**QA live sau Core039 và IELTS Listening001/002:** 215 đề (171 published, 44 draft), 9.970 câu, 3.279 nhóm; fingerprint thiếu/trùng/sai lệch đều 0. Còn thiếu 85 đề theo ngưỡng 300, 15.030 câu và các chỉ tiêu riêng trong phân bổ 317 đề. 9.028 bản ghi từ/cụm từ, 9.007 lemma toàn bộ, 7.433 headword rows thuộc 7.412 headword phân biệt (thiếu 2.588). IPA US 7.433/7.433, UK 7.333/7.433; audio US 2.848/7.433, UK 2.848/6.690 theo ngưỡng 90%; ví dụ song ngữ 8.150/9.028 (thiếu 878), provenance 7.580/9.028 (thiếu 1.448). 22 bộ, 445 bài, 16.630 liên kết. QA live exit 0, content:test 69/69 pass.

**Đã xác minh:** Core039 thay 54 mục nghi vấn để giữ lemma độc lập, bổ sung 150 headword, 300 ví dụ song ngữ, 300 IPA đối chiếu nguồn và hash, strict pass, preflight live không trùng, seed và đọc lại trực tiếp 150/150 bản ghi. Receipt `content/_reports/core039-{provenance,live}-verified.json`. IELTS Listening001/002 strict pass, fresh blind review 80/80 đúng revision 71d03d5a/c440ce3f, preflight 9.890 fingerprint live và 80 mới không trùng, seed draft mỗi đề 40 câu/4 nhóm. Đọc lại trực tiếp fingerprint, đáp án, biến thể, kiểu câu, giải thích, bản dịch, 8 transcript song ngữ và 4 QA đúng revision (independent pass/admin pending). Receipt `content/_reports/qe-ielts-l-00{1,2}-live-verified.json`. TTS 8 nhóm đã chuẩn bị input, chưa tạo và xác minh audio.

**Đang xử lý:** 5 đề CEFR Placement đã soạn đủ 300 câu/100 nhóm, mỗi đề 40 phút, 12 câu/mức A1–C1, strict 0 lỗi; parent xác minh manifest/hash/blind pack và fingerprint 300/300, đang chờ blind review độc lập trước seed. Core040, Full007/008, 100 bản ghi thiếu ví dụ tiếp theo đang giao subagent. Audio Part3/4 008–010 session 28662 và Core027 session 34898 vẫn chạy qua lần kiểm tra 01:27; chưa upload. Chưa xác minh media mới, provenance legacy, duyệt admin, UI/browser và các chỉ tiêu còn thiếu.

## Snapshot trước Core039 và IELTS Listening001/002 — 25/11/2026, 01:11 ICT

**QA live sau bổ sung ví dụ legacy 001:** 213 đề, 9.890 câu, 3.271 nhóm; fingerprint thiếu/trùng/sai lệch đều 0. Có 8.878 bản ghi từ/cụm từ, 7.262 headword phân biệt (thiếu 2.738). Bổ sung 40 ví dụ song ngữ gốc cho 20 bản ghi thiếu, kiểm tra không trùng toàn DB, cập nhật có điều kiện và đọc lại 20/20, mọi trường ngoài examples giữ nguyên. Đồng bộ 17 vị trí đúng nghĩa ở 6 file local, giữ 6 vị trí đã có ví dụ hoặc khác nghĩa. Receipt content/_reports/legacy-examples-001-live-verified.json và legacy-examples-001-local-synced.json. QA live exit 0 xác nhận 8.000/8.878 bản ghi có ≥2 ví dụ (thiếu 878); provenance vẫn 7.430/8.878, UK IPA còn thiếu 100. Audio US 2.848/7.283, UK 2.848/6.555 theo ngưỡng 90%.

**Tiến độ:** Core039 soạn đủ 150 nhưng kiểm tra parent phát hiện các dạng phân từ/so sánh/gerund có nguy cơ tính trùng lemma; đã yêu cầu agent thay 53 mục nghi vấn bằng headword độc lập và cập nhật chứng cứ/hash, chưa seed. IELTS Listening001/002 đã soạn 80 câu/8 sections, transcript song ngữ, strict 0 lỗi theo báo cáo agent; parent đối chiếu file SHA-256 trùng báo cáo, blind revision 0ec7b390/01196888, giao Zeno blind review độc lập; chưa seed/TTS. Đã triển khai route và filter theo loại đề, lộ trình Placement dựa trên kết quả thực tế; parent chạy lại exam-catalog.test.mjs 3/3 pass. Ngưỡng CEFR nội bộ 70% từng mức liên tiếp, chưa chuẩn hóa chính thức; browser E2E/persistence chưa xác minh. Đã giao agent soạn 5 đề Placement. Audio sessions 28662 và 34898 xác nhận vẫn chạy; số MP3 quan sát gần nhất 36/69 và 79/300, chưa upload. Danh sách 898 mục thiếu ví dụ trước batch001 đã lưu tại content/_reports/legacy-examples-missing-snapshot.json để soạn các batch tiếp theo.

## Snapshot trước bổ sung ví dụ legacy 001 — 25/11/2026, 01:02 ICT

**QA live sau Core038 và IELTS Academic Reading 001–004:** 213 đề (171 published, 42 draft), 9.890 câu, 3.271 nhóm; fingerprint thiếu/trùng/sai lệch đều 0. Thiếu 87 đề theo ngưỡng 300, 15.110 câu và còn thiếu theo từng loại đề. 8.878 bản ghi từ/cụm từ, 8.857 lemma toàn bộ, 7.283 headword rows thuộc 7.262 headword phân biệt (thiếu 2.738). IPA US 7.283/7.283, UK 7.183/7.283; audio US 2.848/7.283, UK 2.848/6.555 theo ngưỡng 90%; ví dụ song ngữ 7.980/8.878, provenance 7.430/8.878. 22 bộ, 445 bài, 16.630 liên kết.

**Đã xác minh:** Core038 bổ sung 150 headword, 300 ví dụ song ngữ, 300 IPA đối chiếu nguồn và hash, strict pass, seed và đọc lại trực tiếp toàn bộ trường đã nhập 150/150; receipt content/_reports/core038-live-verified.json và core038-provenance-verified.json. IELTS AR001/002 fresh blind review 80/80, strict 0 lỗi, preflight fingerprint toàn DB không trùng, seed draft 40 câu/3 nhóm mỗi đề. Đã đọc lại đúng 80 fingerprint, 80 đáp án, 80 question_type và 80 answer_data (kể cả accepted variants), 4 QA đúng revision 3403b3e7/7969aaed; receipt content/_reports/qe-ielts-ar-00{1,2}-live-verified.json. Một số lưu ý biên tập nhỏ về mức độ cụ thể của đáp án và thứ tự matching còn được ghi trong review. AR003/004 cũng blind review 80/80, strict 0 lỗi và preflight 9.810 fingerprint live + 80 mới không trùng; seed draft, đối chiếu trực tiếp đủ 80 fingerprint/đáp án/question_type/answer_data và 4 QA đúng revision 435be167/5a47770c. Tất cả biến thể reviewer đề nghị đã có trong accepted. Hai đề có độ khó thiên về mức dễ hơn IELTS Academic khó, chưa kiểm tra giao diện và bản dịch. Receipt content/_reports/qe-ielts-ar-00{3,4}-live-verified.json. QA toàn DB: independent pass 7/171 published, 42/42 draft; admin pass 0. Chưa xuất bản bốn đề IELTS mới. content:test 66/66 pass (exit 0), trong đó 8 test structured answer/score/recovery.

**Đang thực hiện:** Core039 đã soạn 75/150 (giao agent làm tiếp); Full007/008 lượt trước lỗi turn token invalid/expired/revoked, đã giao lại; IELTS Listening001/002 đang giao agent soạn. Structured exam runtime đã hỗ trợ IELTS band ước tính, VSTEP bậc ước tính từ Nghe/Đọc, THPT /10, matching dropdown, TFNG/YNNG và khôi phục Practice; typecheck/lint agent báo pass (2 cảnh báo lint ngoài phạm vi), chưa nghiệm thu trình duyệt/live persistence. Đã giao agent route theo loại đề và CEFR placement/lộ trình. Audio Part3/4 008–010 session 28662 xác nhận còn chạy, lần đếm gần nhất 34/69 MP3; chưa upload. Audio Core027 US/UK bắt đầu session 34898, chưa upload. Còn thiếu 898 bản ghi ví dụ, 1.448 provenance, 100 IPA UK, 4.435 audio US và 3.707 audio UK theo ngưỡng, 57 bài nghe VOA; cổng duyệt admin, media và các loại đề còn thiếu vẫn mở.

**Snapshot lịch sử trước Core038/IELTS AR001/002 — 25/11/2026**

**QA live sau Full005/006, Mini006/007 và bổ sung ví dụ NGSL:** Supabase có 209 đề (171 published, 38 draft), 9.730 câu, 3.259 nhóm; fingerprint thiếu/trùng/sai lệch đều 0. Thiếu 91 đề so với ngưỡng 300 và 15.270 câu. 8.728 bản ghi từ/cụm từ, 8.707 lemma toàn bộ, 7.133 headword rows thuộc 7.112 headword phân biệt (thiếu 2.888). IPA US 7.133/7.133, UK 7.033/7.133; audio US 2.848/7.133, UK 2.848/6.420 theo ngưỡng 90%; ví dụ song ngữ 7.830/8.728, provenance 7.280/8.728. 22 bộ, 445 bài, 16.630 liên kết.

**Đã xác minh:** Core037 150 headword mới, 300 ví dụ song ngữ, 300 IPA kiểm tra nguồn độc lập, seed và đọc lại trực tiếp 150/150 (content/_reports/core037-live-verified.json). Mini005/006/007 đều strict pass, blind review 100/100 từng đề, seed nháp mỗi đề 100 câu/61 nhóm, direct readback fingerprint, key và QA independent pass/admin pending; receipt content/_reports/qe-mini-reading-00{5,6,7}-live-verified.json. NGSL đủ 28×100, 550 mục bổ sung 1.100 ví dụ gốc, direct readback xác nhận đúng ví dụ và metadata giữ nguyên (content/_reports/ngsl-enrichment-examples-live-verified.json); Đồng bộ local 488 vị trí còn thiếu ví dụ thuộc 473 khóa đúng nghĩa; giữ 97 vị trí đã có ít nhất hai ví dụ (receipt ngsl-enrichment-examples-local-synced.json). 550 nguồn cũ chưa rõ và 18 IPA UK trong nhóm này chưa có. 176 expressions đã thay 352 ví dụ gốc, strict pass, đọc lại toàn bộ 400 bản ghi xác nhận metadata và 224 bản ghi khác giữ nguyên (content/_reports/phrase-expression-repair-live-verified.json). content:test sau đồng bộ local chạy lại 58/58 pass, exit 0. Full005/006 strict 0 lỗi, blind review đúng 400/400 theo revision 2185c446/207ee71c; preflight 9.330 fingerprint live và 400 fingerprint mới không trùng. Đã seed nháp 200 câu/103 nhóm mỗi đề, đồng bộ 4 QA và đọc lại đúng 400 fingerprint/đáp án, QA independent pass/admin pending (content/_reports/qe-full-00{5,6}-live-verified.json). Còn lưu ý editorial nhỏ Q68/Q166/Q80, media và bản dịch chưa được blind review xác minh.

**Giao diện:** Bổ sung route, card và sidebar cho NGSL, THPT, Business English, Phrasal verbs và Idioms; thêm link sidebar CNTT. Typecheck pass, truy vấn anon xác nhận 28/2800, 30/900, 20/1000, 40/800, 25/500 bài/tham chiếu. HTTP local 7 route đều 200, bài NGSL đầu hiển thị 100 từ và ghi công CC BY-SA 4.0 trên trang bộ và bài. Chưa kiểm tra tương tác trình duyệt/deploy.

**Đang xử lý:** IELTS AR001/002 fresh blind review 80/80 đúng revision 8ca216d5/50777f7e, grade pass; bổ sung 6 biến thể hợp lệ, strict 0 lỗi và tạo revision mới 3403b3e7/7969aaed, đã giao Anscombe fresh blind review 80 câu theo revision mới và đang kiểm tra chấm dạng điền từ trước seed. Phrasal 393 dòng đã rà, 392 dòng thay 524 ví dụ, một dòng audit false positive; cập nhật live có điều kiện exit 0 và đọc lại 800/800 bản ghi xác nhận 392 cập nhật chính xác, giữ metadata và 408 bản ghi khác (content/_reports/phrase-phrasal-repair-live-verified.json). Core038, IELTS AR003/004 và hỗ trợ câu hỏi cấu trúc IELTS đang giao agent. Audio Part3/4 008–010 session 28662 còn chạy, 31/69 MP3 lần đếm gần nhất, chưa upload. Cổng admin và media vẫn chưa đạt.

**Snapshot lịch sử trước Mini005/Core037 — 25/11/2026**

**QA live sau Core036, VSTEP001/002 và NGSL:** Seed NGSL exit 0, Supabase có 204 đề (171 published, 33 draft), 9.030 câu, 2.870 nhóm; fingerprint thiếu/trùng/sai lệch đều 0. Thiếu 96 đề so với ngưỡng 300 và 15.970 câu. 8.578 bản ghi từ/cụm từ, 8.557 lemma toàn bộ, 6.983 headword rows thuộc 6.962 headword phân biệt (thiếu 3.038). IPA US 6.983/6.983, UK 6.883/6.983; audio US 2.848/6.983, UK 2.848/6.285 theo ngưỡng 90%; ví dụ song ngữ và provenance mỗi loại 7.130/8.578. 22 bộ, 445 bài, 16.630 liên kết.

**Đã xác minh:** Core036 150 headword mới, 300 ví dụ song ngữ và 300 IPA kiểm tra nguồn độc lập, seed và đọc lại trực tiếp 150/150 (content/_reports/core036-live-verified.json). VSTEP001/002 mỗi đề 75 câu, strict pass, blind review độc lập 75/75 theo revision feafd23f/8790d821; seed draft, đọc lại đủ câu và QA independent pass/admin pending. Còn lưu ý nhỏ Q24/Q18, media chưa kiểm tra. Bộ NGSL Core 2800 đủ 28×100 tham chiếu, 2.800 ID và lemma phân biệt, nguồn NGSL 1.2 CC BY-SA 4.0, đối chiếu trực tiếp đúng thứ tự và từng bài (content/_reports/ngsl-core-2800-live-verified.json). Danh sách hợp nhất có 2.801 mục NGSL, criteria là dạng số nhiều của criterion nên dùng lemma criterion; sắp theo tần suất tổng quát. 2.250/2.800 mục được chọn đủ đồng thời IPA US/UK, hai ví dụ và source live; 550 cần bổ sung ít nhất một trường (content/_reports/ngsl-core-2800-preflight.json).

**Đang xử lý:** Mini005 sửa Q18/Q54/Q62/Q79, revision 4a35ee2b; Mini006/007 soạn đủ 200 câu, strict 0, revision 87c8405a/45ec8b52. Đã giao Zeno phản biện độc lập cả ba đề theo revision mới, chưa seed. Core037, IELTS Reading001/002 và sửa expression đang giao agent. Audio Part3/4 008–010 session 28662 xác nhận còn chạy, 23/69 MP3 lần đếm gần nhất; chưa upload. Toàn bộ content:test lần trước thất bại ở ca so sánh file thật trong lúc nhiều agent chỉnh nội dung; cần xác minh lại, chưa tính pass. Cổng admin và media vẫn chưa đạt.

**Snapshot lịch sử trước Core036/VSTEP/NGSL — 24/11/2026**

**QA live mới nhất sau Core035 và Mini004:** Seed exit 0. Supabase có 202 đề, 8.880 câu, 2.834 nhóm, fingerprint thiếu/trùng/sai lệch đều 0; 171 published/31 draft. Thiếu 98 đề theo ngưỡng 300, 16.120 câu; phân bổ TOEIC mini 4/30. Core035 đã bổ sung 150 headword mới, 300 ví dụ song ngữ, 300 IPA US/UK, xác minh nguồn IPA độc lập và đọc lại đủ 150/150 bản ghi; receipt `content/_reports/core035-live-verified.json`. Live 8.428 từ/cụm từ, 8.407 lemma toàn bộ, 6.833 bản ghi headword thuộc 6.812 headword phân biệt (thiếu 3.188). IPA US 6.833/6.833, UK 6.733/6.833 (thiếu 100); audio US 2.848/6.833 (thiếu 3.985), UK 2.848/6.150 theo mục tiêu 90% (thiếu 3.302); ví dụ song ngữ và nguồn 6.980/8.428 (thiếu 1.448). 21 bộ từ, 417 bài, 13.830 liên kết.

Mini004 strict pass, blind review 100/100 đúng revision b94c7381, seed nháp 100 câu/61 nhóm và đồng bộ QA. Đọc lại trực tiếp xác nhận independent pass/admin pending cùng revision, published=false. Lưu ý editorial nhỏ Q89/Q93, media và bản dịch chưa được blind review kiểm tra. Mini005 revision 8e04acb5 đã giao Einstein phản biện độc lập; VSTEP001/002 đã chỉnh sửa và giao Jason phản biện lại. Core036 và Mini006/007 đang giao agent. Audio Part3/4 008–010 session 28662 xác nhận còn chạy, đã có 21/69 MP3, chưa upload. Các mục tiêu thiếu, media và cổng duyệt admin vẫn mở.

**Snapshot lịch sử trước Core035 và Mini004:**

**QA live sau khi seed Core034, cụm từ và bổ sung 26 bản ghi cũ (24/11/2026):** `npm run content:qa -- --db` exit 0, 8.278 bản ghi từ/cụm từ, 8.257 lemma toàn bộ, 6.683 bản ghi headword thuộc 6.662 headword phân biệt (thiếu 3.338/10.000). 21 bộ từ, 417 bài, 13.830 liên kết từ/bài. IPA US 6.683/6.683, UK 6.583/6.683 (thiếu 100); audio US 2.848/6.683 (thiếu 3.835), UK 2.848/6.015 theo ngưỡng 90% (thiếu 3.167). Ví dụ song ngữ và nguồn 6.830/8.278 (thiếu 1.448 mỗi loại). 201 đề, 8.780 câu, 2.773 nhóm, fingerprint thiếu/trùng/sai lệch đều 0. Các chỉ tiêu số lượng khác giữ như QA trước; thiếu 99 đề theo ngưỡng 300, 16.220 câu và các phân loại đề riêng theo kế hoạch 317 đề.

**Đã hoàn thành và xác minh:** Core034 150 headword và 1.274 từ/cụm từ (775 phrasal, 499 idiom) seed thành công, strict 0 lỗi. Hai bộ phrasal 40×20 và idiom 25×20 đã seed và đối chiếu trực tiếp thứ tự đủ 1.300 liên kết. 26 khóa đã có được bổ sung 52 ví dụ nguyên bản song ngữ và source original bằng cập nhật có điều kiện, giữ nguyên nghĩa/ID và trạng thái reviewed=false, đọc lại đủ 26/26; receipt `content/_reports/phrase-overlap-enrichment-applied.json`. Đồng bộ 27 vị trí tương ứng trong ba tệp từ vựng cũ (một khóa lặp ở hai bộ), kiểm tra strict riêng 26 khóa pass. `content:test` 57/57 pass trước đợt này; cần chạy lại sau thay đổi Core035. Kiểm toán mẫu câu cũ phát hiện dấu hiệu câu mẫu máy móc ở 393/800 phrasal, 176/400 expression và hai trường hợp cần xác minh thêm; chưa tính chất lượng cụm từ hoàn tất. Báo cáo `content/_reports/phrase-existing-template-audit.json`.

**Đang xử lý:** Core035 150 từ đã được agent biên soạn và strict pass, cần kiểm tra độc lập provenance, trùng DB trước seed. NGSL local 2.797/2.801, còn criteria, hence, i, wound; Core036 đã giao agent. Mini004 sửa lỗi editorial, revision b94c7381, đang blind re-review; Mini005 đã có bài giải độc lập, chờ grade và đối chiếu editorial; Mini006/007 đã giao soạn. VSTEP001/002 đang sửa theo QA. Part 3/4 008–010 phiên 11134 lỗi ETIMEDOUT; đã thêm tách lượt câu hỏi dài >250 ký tự trên ranh giới dòng, giữ voice/cache, audio test 8/8 pass. Phiên 28662 đã chạy lại, còn hoạt động và lần đếm gần nhất có 19/69 MP3, chưa upload. VOA002/003 còn 42 audio. Cổng duyệt admin, media và các chỉ tiêu thiếu vẫn chưa đạt.


**QA live 23:25:** `npm run content:qa -- --db` kết thúc mã 0. DB có 201 đề, 8.780 câu, 6.512 headword phân biệt (6.533 bản ghi), 6.854 từ/cụm từ. IPA US đủ 6.533/6.533, IPA UK 6.433/6.533 (thiếu 100). Audio US 2.848/6.533 (thiếu 3.685), audio UK 2.848/5.880 theo mục tiêu 90% (thiếu 3.032). Đã kiểm tra 3 IPA UK của `enrol`, `terms`, `neighbourhood` trong bản trích Simple English Wiktionary qua Kaikki (SHA-256 xác minh), cập nhật riêng cột IPA UK còn null và đọc lại cả ba bản ghi. Receipt `content/_reports/legacy-headword-uk-applied-2026-11-24.json` ghi nguồn/giấy phép, còn chờ duyệt người. Core026 hoàn thành 300 MP3, 1.451.772 byte, 0,456–1,344 giây; SHA-256, kích thước, đủ 150 cặp US/UK, upload exit 0 và kiểm tra trực tiếp 300 URL/owner/metadata live (150 owner). Fingerprint 8.780 câu không thiếu/trùng/sai lệch. Ví dụ song ngữ và nguồn vẫn thiếu 1.474 bản ghi mỗi loại.

**Đang xử lý:** hai bộ collection phrasal 40×20 và idiom 25×20 có đủ 1.300 tham chiếu, 26 khóa đã có trên DB và 1.274 khóa phrase mới. Sửa validator để IPA/audio sinh sẵn chỉ bắt buộc với headword, nhận dạng biến thể ngữ pháp của cụm từ và tải bảng động từ bất quy tắc khi kiểm tra một tệp. Strict giảm từ 3.708 lỗi xuống 58 lỗi ví dụ cần chỉnh; giao lại Zeno, chưa seed. `content:test` trước thay đổi validator pass 56/56; test validator sau thay đổi pass 25/25, gồm ca phrase mới. VOA Listening003 đã soạn 27 bài A2/B1 có nguồn chính thức và 248 lượt thoại song ngữ, strict còn 27 lỗi thiếu audio; cùng 15 bài batch002 chờ Kokoro. Part 3/4 008–010 phiên 4746 kết thúc mã 1 do python.exe ETIMEDOUT lần thứ hai tại cùng đoạn dài; đã xác định 18/69 MP3, 130 receipt đoạn và câu hỏi tiếp theo dài 346 ký tự. Sau khi Core026 kết thúc đã chạy lại đúng input/config/output (phiên 11134), chưa upload. Core034 và Mini004 đang được tiếp tục hoàn thiện bởi subagent, chưa seed. Full005/006 subagent gặp giới hạn 5 lượt browser đồng thời; cần giao lại khi có slot. VSTEP001/002 đang được kiểm tra tiến độ. Chưa đạt toàn bộ plan.

Đối chiếu `Plandataenglish.md` bằng QA live sau khi seed Core-029, các bộ từ mở rộng, Business English BSL, Batch nghe 008 và THPT 019–025; đối chiếu live gần nhất sau đồng bộ QA THPT 022–025 và seed VOA Reading 002, Core-029 và TOEIC Reading002; đã xác minh thêm Core-030/031, Full003/004, Listening001, VOA Reading003 và 5 bài nghe VOA; Core-032, bộ giao tiếp 40 tình huống và 4 bài nghe VOA Lesson 8–11 đã seed, đối chiếu trực tiếp trên DB.

| Chỉ tiêu | Live / mục tiêu | Thiếu |
|---|---:|---:|
| Đề thi | 213 / 300 | 87 |
| Câu hỏi đề thi | 9.890 / 25.000 | 15.110 |
| Headword phân biệt (không tính cụm từ) | 7.262 / 10.000 | 2.738 |
| Bài nghe có audio URL | 410 / 400 | 0 |
| Chủ điểm ngữ pháp đủ bài tập và quiz | 120 / 120 | 0 |
| Câu hỏi ngữ pháp | 2.400 / 2.400 | 0 |
| Bài đọc | 552 / 500 | 0 |
| Bài đọc chuyển thể VOA | 60 / 60 | 0 |
| Bài nghe VOA có audio URL | 13 / 70 | 57 |
| Speaking / Writing | 200 / 150 (đạt cả hai mục tiêu) | 0 |
| Blog / Tài liệu / Khóa học | 100 / 60 / 12 (đạt) | 0 |
| Phrasal verbs / Idioms / Collocations / Expressions | 800 / 500 / 1.500 / 400 (đạt) | 0 |
| Âm IPA / Cặp tối thiểu / Động từ bất quy tắc | 44 / 625 / 200 (đạt) | 0 |

Phân bổ đề live (mục tiêu tính cả hai đề cũ): full 6/62, mini 7/30, listening 1/15, reading 4/15, part 90/70, SW 0/10, THPT 25/25, VSTEP 2/15, IELTS reading 4/15, IELTS listening 0/15, placement 0/5, grammar 44/20, vocab 30/20. Cả 7 Part đạt ít nhất 10 đề (10/10/10/10/20/10/20). Fingerprint không thiếu, không trùng, không sai lệch. Live ghi nhận 171 đề đã xuất bản, 42 đề nháp. Truy vấn live xác nhận 7/171 đề đã xuất bản và 42/42 đề nháp có bản ghi independent review pass; 0/171 đề đã xuất bản và 0/42 đề nháp có admin sample review pass. Đợt mới đã đồng bộ 12 bản ghi QA cho 6 đề nháp (THPT 012–015, P7-008, Reading-001), tổng 330 câu được giải độc lập đúng đáp án. Trạng thái xuất bản cũ đã thay đổi so với snapshot trước; chưa xác định nguyên nhân, không tính cổng duyệt admin 5% là hoàn thành.

Từ vựng có 6.854 bản ghi: thiếu IPA US 150, IPA UK 424, audio US 4.156, audio UK 4.156 (thiếu 3.471 bản ghi để đạt ngưỡng 90%), thiếu hai ví dụ song ngữ và nguồn 1.474. Đã seed Core-021/022/023/024/025/026/027 mỗi batch 150 lemma có IPA US/UK và ví dụ gốc; Core-025 bổ sung 104 mục NGSL, Core-026 bổ sung 107 mục BSL và 73 mục TSL (có thể giao nhau). Core-027 bổ sung 121 mục BSL, 43 mục TSL, 22 mục NAWL (có thể giao nhau). Audio Batch 021, 022, 023 đã upload mỗi batch 300 MP3 (Batch 023 có receipt và đã xác nhận exit 0); Batch 024 đã xác minh 300 MP3, upload thành công và có receipt; Batch 025 đã hoàn thành sau khi phục hồi mục airline UK; kiểm tra đủ 300 MP3/150 lemma, SHA-256 và dung lượng 1.338.156 byte, thời lượng 0,408–1,224 giây; upload thành công 300 file và đối chiếu trực tiếp cả 300 URL, owner và metadata live. Live có URL audio US và UK mỗi loại 2.698/6.854. Audio đề Part 3/4 008–010 vẫn đang tạo (session 96178). Tổng 19 bộ từ, 352 bài, 12.530 liên kết từ/bài. Bộ TOEIC 1500 theo 50 chủ đề đã seed và đối chiếu trực tiếp đủ 50 × 30 tham chiếu từ/POS theo đúng thứ tự (1.108 từ/POS phân biệt do lặp theo chủ đề); không tăng số lemma. Bộ giao tiếp 40 tình huống đã seed 40 × 20 từ/POS, 800 tham chiếu đúng thứ tự, 638 từ/POS phân biệt; dùng slug riêng, giữ 10 chủ đề cũ và bổ sung 30 chủ đề theo tình huống. Các bộ mở rộng đã seed: IELTS Academic 20×40, 3000 từ thông dụng 30×100, TOEIC theo mục tiêu 450/600/750/900 (4×150), 1000 từ/50 ngày (ngày 21–50, 30×20) và VSTEP bậc 3/4/5 (15×40, 200 từ mỗi mức CEFR B1/B2/C1). Bộ 1000 từ có 1.000 tham chiếu từ/POS, 999 lemma phân biệt do một lemma đa POS trong 20 ngày cũ; bộ mới dùng slug riêng để bảo toàn tiến độ học cũ. Phân mức VSTEP dựa trên dữ liệu CEFR hiện có và phục vụ ôn tập; chưa kiểm định tương đương đề thi chính thức. Business English BSL đã seed 20×50, 1.000 lemma thuộc BSL 1.20, ưu tiên chủ đề kinh doanh rồi phân theo CEFR và tần suất tổng quát (282 từ có nhãn chủ đề kinh doanh trong dữ liệu); không tăng số lemma vì dùng tham chiếu. Tiếng Anh CNTT đã mở rộng thành 20 bài × 40 từ, 800 tham chiếu (488 từ/POS phân biệt do giao chủ đề), giữ nguyên 3 bài cũ; truy vấn DB xác nhận đúng thứ tự và đủ từng tham chiếu. Một số thuật ngữ CNTT cốt lõi còn thiếu trong kho từ và cần bổ sung. Bộ THPT lớp 10–12 tự biên soạn đã seed đủ 30 chủ đề (10 mỗi lớp) × 30 từ, 900 tham chiếu, 831 từ/POS phân biệt do giao chủ đề; truy vấn DB xác nhận đủ và đúng thứ tự 900 tham chiếu. Các bộ mục 6.3 còn lại chưa hoàn thành.

Batch nghe 006/007/008: 78 + 80 + 80 MP3 mới đã được xác minh hash, khớp nội dung nguồn, seed và đồng bộ metadata có receipt. Phân bổ 406 bài nghe: 200 song ngữ, 206 giáo trình; đạt tổng tối thiểu 400, còn thiếu 61 bài nghe có nguồn VOA theo plan. Truy vấn live trước Reading004/005 theo source_id và URL VOA xác nhận 33/60 bài đọc chuyển thể VOA; 10 bài mới có 40 câu luyện đọc và 10 nguồn có ghi công, phân bổ A2/B1/B2/C1 = 2/3/3/2. VOA Reading003 đã seed 15 bài, 60 câu luyện đọc và 15 nguồn có ghi công; tiếp theo Reading004/005 seed 27 bài, 108 câu và 27 nguồn, xác minh khớp hash HTML, tác giả và nguồn; truy vấn DB xác nhận tổng 60/60 bài đọc VOA, 552 bài đọc live (A2/B1/B2/C1 = 111/167/164/110), 86 nguồn. Bài nghe VOA Lesson 2 đã seed bằng audio Kokoro mới từ transcript VOA gốc, có ghi công và provenance. Đã xác minh receipt, source_id, URL và media_assets (259.437 byte, 43,17 giây) trên DB; 4 bài nghe VOA Lesson 4–7 đã xác minh transcript, hash, ffprobe, full decode, seed và đồng bộ receipt/metadata live (1.827.588 byte); tiếp theo 4 bài Lesson 8–11 đã kiểm tra hash, transcript, ffprobe/full decode, seed, upload receipt và đối chiếu trực tiếp DB (1.897.716 byte); tổng 9/70, còn 4 bài batch001 chờ audio. Batch002 đã biên soạn 15 bài có nguồn và transcript, đang chờ audio. Cả 44 bài âm IPA có URL audio. Báo cáo DB xác nhận URL; chưa kiểm tra lại toàn bộ media lịch sử. THPT 016–018 và TOEIC Part 3/4 số 008–010 đã seed nháp 357 câu sau blind review, ghi 18 bản ghi QA, chờ admin; 6 đề nghe mới còn cần audio. THPT 019–021 đã qua blind review mới (150/150), seed nháp thành công và ghi 6 bản ghi QA. Đề TOEIC Mini 001 đã có sẵn trên DB và được đồng bộ lại kiểm định độc lập 100/100 cùng hai bản ghi QA, giữ trạng thái xuất bản hiện hữu; admin vẫn pending. Chưa tăng số lượng đề Mini.

Core-028 đã seed 150 lemma có IPA US/UK và 300 ví dụ song ngữ, đạt 6.083 lemma live. Độ phủ NGSL local 2.746/2.801; còn 55 mục cần nguồn hoặc xử lý phiên âm/từ loại. THPT 022–025 đã seed nháp đủ 200 câu sau blind review 200/200 và đồng bộ 8 bản ghi QA, đạt chỉ tiêu số lượng 25 đề THPT; vẫn chờ duyệt admin. Core-029 đã seed 150 lemma mới, 300 ví dụ song ngữ, IPA US/UK có nguồn; live 6.233 lemma. Core-030 đã seed 150 lemma, 300 ví dụ song ngữ, IPA US/UK có provenance; live 6.383 lemma. Core-031 đã seed 150 lemma, 300 ví dụ song ngữ, IPA US/UK có provenance; live 6.533 lemma, Core-032 đã seed 150 lemma mới, 300 ví dụ song ngữ, IPA US/UK có nguồn; 76 thuật ngữ CNTT, 10 mục NGSL còn thiếu, tổng live 6.683 lemma, 59 nguồn; độ phủ NGSL local 2.756/2.801 (còn thiếu 45). Core-033 đang biên soạn. TOEIC Reading002 đã sửa các vấn đề biên tập quan trọng, qua blind review độc lập 100/100 ở revision 93b24d04, strict pass, seed nháp và đồng bộ 2 bản ghi QA; còn hai lưu ý nhỏ về tính song song của lựa chọn Q162/Q190 và chờ admin. Full004 đã ghép đủ 200 câu, strict dry-run pass và blind pack khớp revision d8e79882; đã qua blind review 200/200, nhưng đã sửa 35 câu (gồm Q24/Q121/Q140/Q194), bổ sung 4 câu graphic-linked bằng bảng Markdown, strict pass, revision 54192c66 đã qua blind review độc lập 200/200, seed nháp và đồng bộ 2 bản ghi QA. Full003 đã chỉnh mô tả ảnh, các lựa chọn nhiễu Part 2/6 và cách diễn đạt Part 5/7, strict dry-run pass, tạo blind pack mới a565b622, lưu kết quả cũ; revision a565b622 đạt blind review 200/200, seed nháp và đồng bộ 2 bản ghi QA. Còn ghi chú biên tập nhỏ Q10/Q77/Q133, chờ admin. Listening001 đạt blind review 100/100 nhưng Q69 có hai cách hiểu và một số câu cần chỉnh sửa; đã sửa 45 câu, strict pass, revision 461e0f81 đã qua blind review độc lập 100/100, seed nháp và đồng bộ 2 bản ghi QA. Cả Full004 và Listening001 có 2 bản ghi QA live đúng revision, independent pass và admin warn (pending); tại thời điểm đó 197 đề, 8.380 câu, 2.553 nhóm câu. Media Full003/004/Listening001 chưa xác minh. Mini002 và Mini003 đã được subagent biên soạn đủ 100 câu/đề, parent xác minh cả hai strict dry-run 0 lỗi, đã blind review độc lập 200/200 nhưng còn các vấn đề biên tập cần sửa và duyệt lại đúng revision mới; chưa seed. Reading003/004 đã soạn 200 câu, strict 0 lỗi; sau chỉnh sửa đã qua blind review lần hai 200/200 ở revision a0abc973/80494742, đã sửa hai nhiễu Q145/Q143, strict pass và kiểm định lại 200/200, revision 6ba6dd21/09bdecbef. Đã seed nháp và xác minh trực tiếp mỗi đề 100 câu, 2 bản ghi QA đúng revision (independent pass, admin pending); live tổng 199 đề, 8.580 câu, 2.651 nhóm. Còn lưu ý biên tập Q157 (should/must), Q143 (dạng V-ing có thể diễn giải với trợ động từ dùng chung, đáp án D vẫn tốt nhất) và độ khó một số nhiễu Part 7; chưa xuất bản. Mini002/003 qua blind review lần hai 200/200 (41738df7/c85fbe04), đã sửa theo lưu ý và tạo blind pack mới, giao kiểm định lại; media chưa xác minh, chưa seed.

Storage media kiểm tra gần nhất 5.237 object, 127.946.193 byte, trước khi upload 9 bài VOA và 300 MP3 Core-024; chưa đếm lại toàn bộ storage. Chưa đạt Definition of Done; còn thiếu nhiều đề, audio và bộ từ, chưa tạo PR hoàn thành kế hoạch.


Cập nhật tiếp: VOA Lesson 12 và 14 (2 bài, 1.559.418 byte) đã đối chiếu transcript với input/source, hash và dung lượng MP3, xác minh manifest ffprobe/full decode, strict dry-run, seed và đồng bộ receipt/metadata thành công. Đối chiếu live source_id, URL, owner, thời lượng và dung lượng cho cả hai; tổng 408 bài có audio (200 song ngữ, 208 giáo trình), trong đó 11/70 bài VOA. Batch001 còn 2 bài (Lesson 18 và 19). Mini002/003 qua blind review mới 200/200 (3fc67a5c/e1935af0), strict dry-run 0 lỗi; preflight live chặn seed Mini002 trước mọi write vì fingerprint trùng. Truy vấn toàn bộ fingerprint xác nhận Mini002 Q87,90,91–93 trùng qe-p7-002; Mini003 Q87–93 trùng qe-p7-003. Đã giao subagent thay toàn bộ các nhóm bài đọc bị tái sử dụng bằng nội dung gốc mới và chuẩn bị blind review mới. Core-026 đang tạo audio (session 5796), Part 3/4 008–010 vẫn đang chạy (96178).

Cập nhật live tiếp: Mini002/003 đã thay 4 nhóm Part 7 (16 câu) bằng nội dung gốc mới, rà toàn bộ fingerprint live không trùng, strict 0 lỗi, blind review đúng 200/200 (revision b1328d0d/96a74fed), seed nháp và đồng bộ 4 bản ghi QA. Truy vấn trực tiếp xác nhận mỗi đề 100 câu, independent pass và admin pending đúng revision. Còn lưu ý minor về diễn đạt Mini003 Q87–90 và phân biệt giọng Mini002 Q25/Q34; media chưa xác minh. Core-033 đã seed 150 lemma mới, 300 ví dụ song ngữ, IPA US/UK và nguồn đầy đủ; 300 mục IPA đối chiếu 20 tệp nguồn (hash LF hoặc byte gốc), 5 biến thể US đúng theo nghĩa/POS và có trong nguồn, strict 0 lỗi, xác minh trực tiếp 150/150 bản ghi live. VOA Lesson 18/19 đã seed và đồng bộ media, kiểm tra transcript, hash, ffprobe/full decode, source_id/URL/owner/dung lượng/thời lượng và receipt trực tiếp. Lesson18 1.028.829 byte, 171,406 giây; Lesson19 714.333 byte, 118,977 giây; batch001 không còn bài pending. Live 201 đề, 8.780 câu, 2.773 nhóm, 6.833 lemma, 410 bài nghe (200 song ngữ, 210 giáo trình), 13/70 bài VOA. Audio Core-033 chưa tạo; vẫn còn cổng duyệt admin, audio và các chỉ tiêu thiếu trong plan.

Cập nhật QA live 23:11: điều chỉnh bộ đếm theo §6 của plan, loại 321 bản ghi cụm từ/câu khỏi mẫu số headword và audio sinh sẵn; giữ 6.833 lemma tất cả loại để đối chiếu lịch sử. DB có 6.533 bản ghi headword thuộc 6.512 lemma phân biệt. IPA US đủ 6.533/6.533, UK 6.430/6.533 (thiếu 103); audio US 2.698/6.533 (thiếu 3.835), UK 2.698/5.880 theo ngưỡng 90% (thiếu 3.182). Chỉ số ví dụ và nguồn vẫn tính toàn bộ 6.854 bản ghi, thiếu 1.474 mỗi loại. QA live xác nhận 201 đề, 8.780 câu, fingerprint không thiếu/trùng/sai lệch. Ba test goal-matrix đều pass. Đã giao Zeno soạn hai bộ từ phrasal 40×20 và idiom 25×20, Einstein soạn VSTEP 001/002. Audio Part 3/4 008–010 phiên 96178 kết thúc mã 1 vì python.exe ETIMEDOUT; phục hồi bằng cùng input/config/output và cache đã kiểm tra 18 MP3, phiên mới 4746 đang chạy. Core-026 phiên 5796 vẫn chạy, đã có 225/300 MP3 tại lần đếm gần nhất; chưa upload hai batch.

## Tổng quan

| Hạng mục | Trạng thái | Ghi chú |
|---|---|---|
| Phân tích anhngu24h.com | ✅ | SPA React (Lovable) + Supabase, ~120 route, 22 bảng. Xem `CLONE_PLAN.md` |
| Schema Supabase + RLS | ✅ | `supabase/migrations/0001–0003`, 30 bảng, RLS toàn bộ, bucket `documents`, `recordings` |
| Next.js app + thương hiệu QEnglishIT | ✅ | 64 route, build production thành công |
| Nội dung gốc (subagent) | ✅ | Xem bảng dưới |
| Kiểm tra trên trình duyệt | ✅ | Trang chủ, đề thi, làm bài Part 3, ngữ pháp, từ vựng |
| GitHub + Vercel | 🟡 | Xem README |

## Nội dung đã nạp vào Supabase

| Loại | Số lượng | Nguồn |
|---|---|---|
| Đề thi (tổng) | **79 đề, 3.594 câu hỏi**; 2 TOEIC full đã xuất bản, 77 đề nháp | `content/tests/` |
| Chủ điểm ngữ pháp | **120 chủ điểm, 2.400 câu**; cả 120 đạt ≥ 10 bài tập và ≥ 10 quiz | `content/grammar/` |
| Từ vựng | 2.454 bản ghi, 2.433 lemma khác nhau; 10 bộ, 96 bài, 2.050 liên kết từ/bài | `content/vocab/` |
| Bài đọc song ngữ | **500 bài**; A2/B1/B2/C1 = 100/150/150/100 | `content/reading/` |
| Bài nghe song ngữ / giáo trình | 28 bài, chưa có audio được gắn | `content/listening/` |
| Speaking / Writing | **200 / 150**, đạt mục tiêu | `content/speaking/`, `content/writing/` |
| Blog / Tài liệu / Khóa học | **100 / 60 / 12** (124 bài học) | `content/blog/`, `documents/`, `courses/` |

## Tính năng đã clone

- **Đề thi**: danh sách theo bộ đề, trạng thái làm bài, lượt làm; hộp chọn chế độ Thi thử/Luyện tập, Full test hoặc theo Part, tự đặt thời gian; giao diện làm bài chia đôi màn hình, audio TTS nhiều giọng, phím tắt (Space, R, 1–4, ←→, ↑↓), bảng câu hỏi, đánh dấu câu, bản dịch, tự lưu bài làm dở, tự nộp khi hết giờ; kết quả thang 990, phân tích theo Part, dạng câu yếu, bảng đáp án, xem lại giải thích & transcript; lịch sử + biểu đồ điểm; luyện chuyên sâu Part 1–7; báo lỗi câu hỏi.
- **Ngữ pháp**: lọc theo mức 450/600/700/800 và nhóm, tìm kiếm, bài học 5 tab (Bài giảng — Ví dụ — Mẹo — Bài tập — Quiz), tiến độ, lộ trình ngữ pháp.
- **Nghe**: nghe chép theo Part / theo đề với 4 chế độ (Điền từ, Nghe check, Nghe chép, Nghe full), nghe song ngữ, giáo trình nghe, lưu tiến độ.
- **Đọc**: đọc song ngữ 3 chế độ hiển thị, đọc to từng đoạn, câu hỏi có giải thích, từ vựng then chốt.
- **Nói / Viết**: đếm giờ chuẩn bị & trả lời, ghi âm qua micro (lưu Storage), bài mẫu đọc TTS; viết có đồng hồ, đếm từ, kiểm tra từ khoá, lưu bài.
- **Từ vựng**: 6 nhóm (TOEIC, 1000 từ/50 ngày, 3000 từ, IELTS, VSTEP, Giao tiếp), tra từ, bài học 4 chế độ (Danh sách, Flashcard, Trắc nghiệm, Nghe–viết), SRS (SM-2), giỏ từ ♥, bộ từ cá nhân, ôn tập hôm nay, thống kê.
- **Khóa học & lộ trình**: 4 khóa học, trình học bài với đánh dấu hoàn thành, lộ trình 3 giai đoạn.
- **Tài khoản**: đăng ký/đăng nhập email + Google, quên/đặt lại mật khẩu, dashboard (streak, XP, heatmap 12 tuần, điểm mạnh/yếu theo Part, biểu đồ điểm), hồ sơ + mục tiêu, link giới thiệu `/r/[code]`, hộp thư phản hồi 2 chiều.
- **Khác**: blog, tài liệu (tải .md / in PDF), thang điểm + máy tính điểm, đánh giá học viên (kiểm duyệt), góp ý, bảng xếp hạng, PWA cài đặt app, trang quản trị (thống kê, trả lời phản hồi, duyệt đánh giá).

## Không clone (theo yêu cầu)

`/nang-cap-pro`, `/quan-ly-pro`, `/donate` — thanh toán & gói Pro.

## Khác biệt còn lại so với bản gốc

| Hạng mục | Hiện trạng | Hướng xử lý |
|---|---|---|
| Audio | Giọng đọc TTS của trình duyệt (chất lượng tuỳ máy) | Sinh mp3 bằng TTS neural, lưu Storage, điền `audio_url` |
| Ảnh Part 1 / Speaking | Khung mô tả cảnh bằng chữ | Tạo ảnh minh hoạ, điền `image_url` |
| Số lượng đề | **79/300 đề, 3.594/25.000 câu**; 77 đề nháp | Tiếp tục Test Author, kiểm định độc lập, duyệt admin trước xuất bản |
| Hỏi AI | Chưa có | Route handler gọi Claude API |
| Admin CRUD | Chỉ thống kê / phản hồi / duyệt đánh giá | Trình soạn đề & import Excel |
| Bộ từ 1000/50 ngày | 20/50 ngày | Bổ sung ngày 21–50 |

## Mở rộng dữ liệu theo Plandataenglish — 23–24/11/2026

**Toàn bộ kế hoạch chưa hoàn thành.** Đã triển khai nền tảng S0, một phần S1 và các lô đầu tiên của S7/S8. Chưa đạt điều kiện tạo PR `content: data expansion v1`.

### Kiểm tra live trên Supabase ngày 24/11/2026

Đã chạy kiểm tra database sau khi nạp các lô ngữ pháp, blog, speaking/writing, bài đọc, từ vựng và cụm từ mới. Số liệu lấy trực tiếp từ Supabase, phân biệt câu hỏi đề thi (`questions`) với câu luyện tập ngữ pháp (`grammar_questions`).

| Hạng mục | Đã đạt / mục tiêu | Còn thiếu |
|---|---:|---:|
| Đề thi | **79 / 300** | 221 |
| Câu hỏi đề thi | **3.594 / 25.000** | 21.406 |
| Lemma từ vựng duy nhất | **2.433 / 10.000** | 7.567 |
| Chủ điểm ngữ pháp đủ 10 bài tập và 10 quiz | **120 / 120** | **0** |
| Câu luyện ngữ pháp | **2.400 / 2.400** | **0** |
| Bài đọc | **500 / 500** | **0** |
| Bài nghe có nội dung | **28 / 400** | 372 |
| Speaking / Writing | **200 / 200** và **150 / 150** | **0 / 0** |
| Blog / Tài liệu / Khoá học | **100 / 100**, **60 / 60**, **12 / 12** | **0 / 0 / 0** |
| Phrasal verbs / Idioms | **800 / 800** và **500 / 500** | **0 / 0** |
| Collocations / Expressions | **1.500 / 1.500** và **400 / 400** | **0 / 0** |
| Âm IPA / Cặp tối thiểu / Động từ bất quy tắc | 44 / 44, 624 / 300, 200 / 200 | **0 / 0 / 0** |

**Chất lượng còn thiếu:** 150 bản ghi từ chưa có IPA US, 424 thiếu IPA UK, 2.256 thiếu URL audio US và 2.256 thiếu URL audio UK, 1.474 thiếu ≥ 2 ví dụ song ngữ và nguồn. Hiện có **0/400 bài nghe live** và **0/44 bài âm IPA** được gắn URL audio. Pipeline Kokoro/FFmpeg/Storage đã được chứng minh end-to-end và các batch audio mới đang chạy; chỉ tính audio khi URL thật và file media đã được kiểm tra.

**Đề đã biên soạn:** database có TOEIC full 2 / 400 câu, TOEIC Part 22 / 684 câu, THPT 11 / 550 câu, grammar test 24 / 960 câu và vocab test **20/20** / 1.000 câu. Mới 2 TOEIC full được xuất bản, 77 đề còn ở trạng thái nháp. Trên đĩa hiện có **82 đề / 3.675 câu**; ba đề TOEIC Part vòng 003 mới vẫn chờ blind review trước khi seed. Validator strict toàn thư mục `content/tests/` đã qua **0 lỗi** ở lần kiểm tra gần nhất và fingerprint DB có **0 trùng, 0 thiếu, 0 sai lệch**.

**Trọng tâm tiếp theo:** bổ sung dữ liệu từ vựng hoàn chỉnh và audio có giấy phép rõ ràng, mở rộng kho bài đọc/nghe và ngân hàng đề. Speaking/Writing đã đạt số lượng. Các bộ mới phải qua validator và kiểm định trước seed. Cần kiểm tra lại trạng thái live sau mỗi lượt seed.

### Nhật ký lịch sử của đợt seed đầu (23/11/2026)

| Hạng mục | Hiện tại | Thay đổi trong đợt này |
|---|---:|---|
| Đề thi | 8 | Thêm 1 Part 5 và 5 vocab test; cả 6 đang nháp |
| Đề đã xuất bản | 2 | Giữ hai đề cũ; không tự xuất bản đề chưa được admin duyệt |
| Câu hỏi | 690 | Thêm 290; đã giải độc lập toàn bộ câu mới, sửa các câu mơ hồ rồi giải lại |
| Fingerprint | 690/690 | Không thiếu, không trùng; chạy lại seed giữ nguyên ID nhóm/câu |
| Từ vựng DB | 1.553 bản ghi / 1.534 lemma | Chưa nạp headword thô thành từ hoàn chỉnh |
| Cụm từ | 200 | 50 phrasal verbs, 50 idioms, 100 collocations; hai ví dụ song ngữ/mục |
| Bài âm IPA | 44 | 217 lượt cặp tối thiểu / 154 cặp khác nhau; chưa đạt 300 cặp |
| Động từ bất quy tắc | 100 | Chưa đạt 200 |
| Tài liệu | 26 | Thêm 16 liên kết tài nguyên ngoài, không sao chép nội dung |
| Danh mục nguồn | 11 | Giấy phép và ghi công đã lưu; có trang `/nguon-tai-lieu` |

Migration `0004_content_expansion.sql` và `0005_listening_media.sql` đã áp dụng thực tế.
Migration 0005 bổ sung cột audio cho bài nghe độc lập, còn thiếu trong schema cũ.
RLS chặn người đọc ẩn danh truy cập đề nháp và câu hỏi nháp; nguồn tài liệu vẫn đọc công khai.

### Danh sách từ và media

- `content/vocab/headwords.json`: **10.500 lemma**, chuẩn hóa các cặp chính tả đã có chứng cứ và bổ sung lại sau khi gộp trùng.
- Kho IPA riêng: US **10.383**, UK **10.127**, có cả hai **10.068**; thiếu 117 US và 373 UK. **S1 chưa đạt 100%**.
- CEFR suy từ rank được phân biệt với mức có trong CEFR-J. Từ thiếu POS/rank vẫn được báo, không tự bịa thông tin.
- Đây là danh sách chờ biên soạn; chưa có 10.000 từ hoàn chỉnh với nghĩa, hai ví dụ song ngữ và audio trong DB.
- Pipeline TTS/upload đã có và kiểm tra chế độ lỗi/resume; **chưa sinh hoặc upload audio**. Cần cấu hình engine/voice thực tế và FFmpeg/FFprobe.
- IPA UK của ipa-dict có nguồn **GPL-3.0**, không phải MIT như giả định trong plan; giữ riêng dữ liệu và thông báo giấy phép. Không đổi nhãn thành nội dung gốc.

### Kiểm tra

- `npm run content:test`: **54/54 pass** ở lần chạy gần nhất; Python vocabulary: **5/5 pass** ở lần kiểm tra pipeline gần nhất.
- `npm run typecheck`: pass; ESLint: 0 lỗi, hai cảnh báo điều hướng có sẵn.
- `npm run seed -- --dry-run`: pass, 0 lỗi; **10.580 cảnh báo** về dữ liệu cũ còn thiếu chuẩn mở rộng được giữ nguyên để xử lý, không coi là đã hoàn thiện.
- Các lô mới qua validator strict. Sáu kết quả giải độc lập và sáu mẫu admin đang chờ đã ghi vào `content_qa`.
- `/nguon-tai-lieu`: HTTP 200, đọc được nguồn US/UK và giấy phép GPL. Trình duyệt tích hợp không truy cập được localhost; chưa có xác minh ảnh chụp giao diện.
- `npm run build -- --webpack`: pass. Build mặc định Turbopack lỗi tạo tiến trình xử lý CSS, kể cả chạy ngoài sandbox; chưa sửa lỗi môi trường này.
- Advisors: không phát sinh cảnh báo bảo mật mới. Vẫn có 7 cảnh báo quyền hàm cho anon và 8 cho authenticated từ trước; performance còn một FK cũ thiếu index và thông tin index chưa được dùng. Không báo hệ thống đã sạch toàn bộ advisors.

Báo cáo số liệu thực tế: `content/_reports/expansion-2026-11-23.json`.
Hướng dẫn chạy: `docs/CONTENT_EXPANSION.md`, `scripts/vocab/README.md`, `scripts/audio/README.md`.
Mẫu cần admin kiểm tra: `docs/ADMIN_CONTENT_REVIEW.md` (chưa đánh dấu duyệt).

### Việc tiếp theo

1. Bổ sung IPA còn thiếu và duyệt POS/CEFR; biên soạn 21 lô từ hoàn chỉnh, không dùng danh sách headword thay thế dữ liệu học tập.
2. Thiết lập TTS/FFmpeg, tạo và kiểm tra audio thật trước khi upload; kiểm tra dung lượng Storage trước các lô lớn.
3. Biên soạn đủ đề, audio và ảnh theo S4–S6/S9–S11; snapshot mới nhất có 79/300 đề và 3.594/25.000 câu trên database.
4. Mở rộng phrases, minimal pairs, irregular verbs; thêm grammar/reading/listening/speaking/writing/blog/courses theo mục tiêu.
5. Hoàn thiện UI loại đề/câu hỏi mới và các trang học liệu; admin duyệt mẫu trước khi xuất bản.

Các sai lệch số học của plan đã ghi tại `docs/CONTENT_EXPANSION.md`: 315 đề mới theo tổng từng dòng; cần thêm 372 bài nghe để từ 28 lên 400.
