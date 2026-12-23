# Plan: mini game vừa chơi vừa học

Lập ngày 23/12/2026. Trạng thái: **bước 1 đã xong mã nguồn** (Nối từ, Bắn thiên thạch, Câu cá), bước 2 và 3 chưa làm.

## Mục tiêu

- Một trang `/mini-game` gồm 8 game ngắn, mỗi ván 1–3 phút, chơi được trên điện thoại và máy tính.
- Mỗi game luyện một kỹ năng riêng, dùng từ vựng và audio có sẵn của web.
- Từ trả lời sai được đưa vào lịch ôn tập, để chơi game cũng là ôn bài.
- Khách chưa đăng nhập vẫn chơi được. Đăng nhập thì có thêm XP, streak và lịch ôn.

## Danh sách game

| # | Game | Cách chơi | Kỹ năng | Dữ liệu |
|---|---|---|---|---|
| 1 | **Nối từ thần tốc** | Nối từ Anh với nghĩa Việt trong 60 giây, nối liên tiếp được nhân điểm | Nhớ nghĩa | `vocab_words` |
| 2 | **Bắn thiên thạch** | Thiên thạch mang nghĩa Việt rơi xuống, gõ đúng từ Anh để bắn | Chính tả | `vocab_words` |
| 3 | **Câu cá nghe từ** | Nghe một từ, bấm con cá mang đúng từ đó trước khi nó bơi mất | Nghe từ | `vocab_words`, audio Mỹ và Anh |
| 4 | **Tai thính** | Nghe một từ trong cặp dễ nhầm (ship/sheep), chọn con vật cầm đúng từ | Phân biệt âm | Cặp tối thiểu |
| 5 | **Xếp gạch thành câu** | Xem nghĩa Việt, xếp các viên gạch thành câu Anh đúng | Trật tự từ, ngữ pháp | `example_en`, `example_vi` |
| 6 | **Đua động từ** | Chọn đúng V2/V3 để xe tăng tốc, sai thì xe chậm lại | Động từ bất quy tắc | `irregular_verbs` |
| 7 | **Từ bí ẩn mỗi ngày** | Đoán một từ trong 6 lượt, cả web chung một từ mỗi ngày | Chính tả, vốn từ | `vocab_words` dài 5 chữ |
| 8 | **Đọc phá khối** | Đọc to từ trên khối để phá trước khi khối chạm đáy | Phát âm | `vocab_words`, `src/lib/speech.ts` |

Game 8 cần micro và trình duyệt có Web Speech API (Chrome, Edge, Safari). Trình duyệt khác chuyển sang chế độ nghe rồi gõ.

## Dữ liệu có sẵn

Theo `docs/PROGRESS.md`: 12.244 mục từ và cụm từ có đủ giọng Mỹ và Anh, 625 cặp tối thiểu, 200 động từ bất quy tắc. Không cần soạn thêm nội dung cho 8 game này.

Trước khi làm từng game cần kiểm tra trên dữ liệu thật:

- Game 4: hai từ trong cặp đều có audio riêng; cặp thiếu audio thì bỏ qua.
- Game 5: chỉ lấy câu 4–10 từ. Câu có nhiều cách xếp đúng phải được chấp nhận hoặc loại.
- Game 1–3: không để hai từ cùng nghĩa Việt trong một lượt, vì sẽ có hai đáp án đúng.

## Phần dùng chung

- **Chọn bộ từ:** từ đến hạn ôn (cần đăng nhập), bài từ vựng bất kỳ, hoặc cấp độ A1–C1. Cấp độ lấy ngẫu nhiên một bài trong "3000 từ thông dụng – 30 bài". Mở thẳng một bài: `/mini-game/noi-tu?bai=<bộ>/<bài>`.
- **Khung ván chơi:** hướng dẫn ngắn, đếm ngược, tạm dừng, điểm, chuỗi đúng, âm thanh bật/tắt, màn kết quả.
- **Màn kết quả:** liệt kê từ sai kèm nghĩa, nút nghe lại và nút "Chơi lại với từ sai".
- **Ôn tập (`nextReview` trong `src/lib/srs.ts`):** từ sai tính là "Quên". Từ đúng chỉ tính là "Được" khi đã đến hạn, để chơi lại nhiều lần không đẩy lịch ôn đi quá xa.
- **XP và streak:** ghi qua `record_study`, tên hoạt động `mini_game`. Mỗi từ khác nhau trả lời đúng được 1 XP, tối đa 20 XP một ván.
- **Kỷ lục:** `localStorage` cho khách, bảng `user_progress` có sẵn cho người đăng nhập. Dự kiến không cần đổi cấu trúc database.
- **Dễ tiếp cận:** chơi được bằng bàn phím, không chỉ dựa vào màu, có chế độ giảm chuyển động.

## Công nghệ

- React và CSS. Các game chuyển động (2, 3, 6, 8) dùng một vòng lặp game nhỏ dùng chung (`useFrame`) để di chuyển phần tử HTML.
- Plan ban đầu định dùng Canvas. Đổi sang HTML vì mỗi màn chỉ có vài vật thể, chữ nét hơn, và bấm được bằng bàn phím hay trình đọc màn hình.
- Không thêm Phaser hay PixiJS: các game này không cần vật lý hay hàng nghìn vật thể, và trang sẽ tải nhẹ hơn trên điện thoại.
- Mỗi game nạp mã và hình riêng khi mở. Mục tiêu: dưới 500 KB hình và âm thanh mỗi game.

## Tài nguyên

Tất cả của Kenney. Trang OpenGameArt của từng gói ghi giấy phép CC0 (kiểm tra ngày 23/12/2026): dùng tự do, kể cả thương mại, không bắt buộc ghi công. Bước 1 dùng Fish Pack, Space Shooter Redux, Particle Pack và ba gói âm thanh. UI Pack đã tải nhưng không dùng, vì nút bấm theo giao diện sẵn có của web.

| Gói | Dùng cho |
|---|---|
| [UI Pack](https://opengameart.org/content/ui-pack) | Nút, khung, thanh tiến độ |
| [Puzzle Pack 2](https://opengameart.org/content/puzzle-pack-2-795-assets) | Gạch và khối ở game 1, 5, 8 |
| [Space Shooter Redux](https://opengameart.org/content/space-shooter-redux) | Phi thuyền, thiên thạch ở game 2 |
| [Fish Pack](https://opengameart.org/content/fish-pack-0) | Cá và nền biển ở game 3 |
| [Animal Pack Redux](https://opengameart.org/content/animal-pack-redux) | Con vật ở game 4 |
| [Background Elements Redux](https://opengameart.org/content/background-elements-redux) | Phong cảnh ở game 6 |
| [Particle Pack](https://opengameart.org/content/particle-pack-80-sprites) | Hiệu ứng nổ, lấp lánh |
| [51 UI sound effects](https://opengameart.org/content/51-ui-sound-effects-buttons-switches-and-clicks) | Tiếng bấm, đúng, sai |
| [63 Digital sound effects](https://opengameart.org/content/63-digital-sound-effects-lasers-phasers-space-etc) | Tiếng bắn, phá khối |
| [85 Short music jingles](https://opengameart.org/content/85-short-music-jingles) | Nhạc thắng ván, lập kỷ lục |

Xe ở game 6 vẽ bằng mã. Khi tải, đọc tệp giấy phép trong từng gói, rồi chạy `node scripts/game/build-mini.mjs <thư mục đã giải nén>`. Script chỉ lấy hình cần dùng, đổi sang WebP và `.m4a`, đặt ở `public/game/mini/`. Ghi nguồn vào `public/game/CREDITS.md`.

## Các bước

1. **Khung chung và 3 game đầu (1, 2, 3).** Trang `/mini-game`, chọn bộ từ, khung ván chơi, ôn tập, XP, mục trong menu Game. Ba game này thử đủ cả React, Canvas và audio.
2. **Âm và câu (4, 5, 6).**
3. **Thói quen và nói (7, 8).** Thêm thử thách mỗi ngày.

Mỗi bước là một bản chạy được và đưa lên web riêng.

## Mã nguồn

```
src/app/(app)/mini-game/page.tsx           trang danh sách
src/app/(app)/mini-game/[game]/page.tsx    trang chơi
src/components/minigame/                   khung chung và từng game
src/lib/minigame/                          luật chơi, chọn từ, tính điểm (không phụ thuộc giao diện)
scripts/game/minigame.test.mts             kiểm thử luật chơi, chạy bằng npm run game:test
```

## Coi là xong khi

- `npm run game:test`, `npm run typecheck` và `npm run lint` đều qua.
- Chơi hết một ván ở cỡ 375 px và máy tính, cả giao diện sáng và tối, không lỗi console.
- Từ sai có trong lịch ôn của tài khoản thử; khách chơi được mà không gặp lỗi.
- Không có câu hỏi nào có hai đáp án đúng trong bộ từ được kiểm tra.
