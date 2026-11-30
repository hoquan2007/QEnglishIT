# Gói duyệt mẫu cho admin – 30/11/2026

Trạng thái: **chưa duyệt**. Tài liệu này do agent chuẩn bị; agent không phải admin và **không đặt `admin_review` thành approved ở bất kỳ đâu** (mọi result.json vẫn `admin_review: "pending"`, `publication_ready: false`). Chỉ người duyệt thật mới được đánh dấu.

Quy tắc mẫu (theo `docs/ADMIN_CONTENT_REVIEW.md` và `scripts/qa/review-tests.mjs`): mỗi đề tối thiểu 5% số câu, chọn ổn định theo revision (`admin_sample` trong result.json). Kiểm tra: đáp án chính xác, chỉ một đáp án đúng, giải thích, bản dịch. Nếu sửa đề thì phải tạo lại blind pack, giải độc lập và mẫu mới. Phần A bắt buộc; phần B là mẫu đại diện mỗi loại đề.

Đường dẫn: đề ở `content/tests/...`, kết quả ở `content/_reviews/<slug>.result.json`.

## A. 13 đề còn `fail` + 1 đề mới chạy review

Tất cả 13 đề fail đã được trọng tài đọc lại từng câu lệch: **đáp án tác giả đúng, phần lệch do solver; không sửa nội dung, không ép pass**. Log: `content/_reviews/_history/arbiter-final-20261130/arbiter-decisions.json`. Admin cần xem các câu lệch (cột "Câu lệch") ngoài các câu trong `admin_sample`.

| Slug | Tệp đề | Câu lệch (tác giả / solver) | `admin_sample` | Kết luận trọng tài | Trạng thái review |
|---|---|---|---|---|---|
| qe-full-049 | content/tests/toeic_full/qe-full-049-reading.json (+ -listening.json) | 131 (C / A) | 41,66,74,77,103,118,134,156,167,195 | Tác giả đúng: "state ... precisely enough" cần trạng từ | fail (200 câu) |
| qe-grammar-450-002 | content/tests/grammar_test/qe-grammar-450-002.json | 13 (D/B), 39 (D/B), 40 (D/A) | 1,8 | Tác giả đúng: stem đã có a/an nên chỉ "What" khớp; 12:15 = quarter past | fail |
| qe-grammar-a2-012 | content/tests/grammar_test/qe-grammar-a2-012.json | 34 (C/A) | 2,12 | Tác giả đúng: an underground | fail |
| qe-grammar-b1-011 | content/tests/grammar_test/qe-grammar-b1-011.json | 19 (D/B), 34 (B/C) | 23,32 | Tác giả đúng: pick them up; chairs ourselves | fail |
| qe-grammar-b1-015 | content/tests/grammar_test/qe-grammar-b1-015.json | 28 (C/A) | 12,16 | Tác giả đúng: a university (âm /j/) | fail |
| qe-grammar-c1-013 | content/tests/grammar_test/qe-grammar-c1-013.json | 25 (D/A) | 22,36 | Tác giả đúng: have passed | fail |
| qe-mini-reading-028 | content/tests/toeic_mini/qe-mini-reading-028.json | 85 (D/A) | 24,25,37,65,74 | Tác giả đúng: must be verified | fail |
| qe-p5-013 | content/tests/toeic_part/qe-p5-013.json | 19 (A/D), 28 (D/A), 31 (C/D) | 19,31 | Tác giả đúng cả 3 (neither; charge; apply a deposit against) | fail |
| qe-p5-016 | content/tests/toeic_part/qe-p5-016.json | 16 (D/A) | 13,18 | Tác giả đúng: was reviewing | fail |
| qe-p5-017 | content/tests/toeic_part/qe-p5-017.json | 23 (D/A) | 18,21 | Tác giả đúng: one of whom | fail |
| qe-thpt-014 | content/tests/thpt/qe-thpt-014.json | – (bản `.v3` fail câu 8 đã bị thay thế) | 19,29,42 | Revision hiện tại `0aa0d8b0` **pass**; `.v3` là bản cũ | pass (hiện tại) |
| qe-thpt-016 | content/tests/thpt/qe-thpt-016.json | – (bản `.v1` fail câu 17 đã bị thay thế) | 20,22,44 | Revision hiện tại `072cacd3` **pass** | pass (hiện tại) |
| qe-vocab-c1-001 | content/tests/vocab_test/qe-vocab-c1-001.json | – (bản `.v2` fail câu 7 đã bị thay thế) | 21,40,49 | Revision hiện tại `60fe755f` **pass** | pass (hiện tại) |
| qe-full-004 (phần nghe) | content/tests/toeic_full/qe-full-004-listening.json | – | 14,17,43,68,89 | Review mù lần đầu: 100/100 khớp | **pass** (mới) |

Lưu ý khi duyệt:
- qe-full-049: đây là đề nháp, chưa có audio nghe và ảnh Part 1, chưa xuất bản.
- qe-full-004-listening: kết quả lưu ở `content/_reviews/qe-full-004-listening.result.json` (và `.answers.json`) để không ghi đè `qe-full-004.result.json` của bản gộp. `scripts/qa/sync-reviews.mjs` chỉ đọc `<slug>.answers.json` nên chưa sync được phần này lên `content_qa`; cần tách slug hoặc mở rộng script nếu muốn sync. Cùng lưu ý: ba câu "Look at the graphic" (36, 70, 87, 99) dựa vào bảng trong `passage`; hãy xác nhận khi có hình thật. Phần nghe vẫn chưa có audio (`audio_duration_seconds: null`).
- Ba đề thpt-014 / thpt-016 / vocab-c1-001: các tệp `.v1/.v2/.v3` trong `content/_reviews/` chỉ là lịch sử; đối tượng duyệt là đề hiện tại.

## B. Mẫu đại diện mỗi loại đề (đều đã pass review mù)

| Loại đề | Slug | Tệp đề | Câu cần kiểm (`admin_sample`) |
|---|---|---|---|
| grammar_test | qe-grammar-450-001 | content/tests/grammar_test/qe-grammar-450-001.json | 7, 37 |
| vocab_test | qe-vocab-a1-001 | content/tests/vocab_test/qe-vocab-a1-001.json | 6, 15, 47 |
| toeic_part | qe-p1-001 | content/tests/toeic_part/qe-p1-001.json | 2 |
| toeic_mini | qe-mini-reading-001 | content/tests/toeic_mini/qe-mini-reading-001.json | 5, 20, 37, 76, 81 |
| toeic_reading | qe-reading-001 | content/tests/toeic_reading/qe-reading-001.json | 111, 119, 137, 152, 154 |
| toeic_listening | qe-listening-001 | content/tests/toeic_listening/qe-listening-001.json | 6, 15, 35, 51, 68 |
| toeic_full | qe-full-004 | content/tests/toeic_full/qe-full-004-reading.json (nghe: xem phần A) | theo `qe-full-004.result.json` |
| thpt | qe-thpt-001 | content/tests/thpt/qe-thpt-001.json | 3, 5, 30 |
| vstep | qe-vstep-001 | content/tests/vstep/qe-vstep-001.json | 45, 48, 49, 50 |
| ielts_academic_reading | qe-ielts-ar-001 | content/tests/ielts/qe-ielts-ar-001.json | 9, 21 |
| ielts_listening | qe-ielts-l-001 | content/tests/ielts/qe-ielts-l-001.json | 9, 13 |
| cefr_placement | qe-placement-001 | content/tests/placement/qe-placement-001.json | 2, 32, 44 |

Ngoài ra, mẫu 17 câu của sáu đề đầu tiên trong `docs/ADMIN_CONTENT_REVIEW.md` vẫn chờ duyệt như trước.

## C. Việc admin cần làm

1. Với mỗi đề ở A và B: mở tệp đề và result.json, kiểm các câu trong `admin_sample` (và câu lệch ở A) theo bốn tiêu chí trên.
2. Ghi quyết định vào `content_qa` (check `admin_sample_review`) bằng tay; không dùng script tự đánh dấu.
3. Nếu thấy câu sai/mơ hồ: sửa đề, build lại blind pack (`node scripts/qa/review-tests.mjs prepare <test.json>`), giải độc lập, `grade`, rồi tạo mẫu mới.
