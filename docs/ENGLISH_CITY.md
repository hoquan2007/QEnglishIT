# English City và Đời sống hằng ngày

## Trang

| Đường dẫn | Nội dung | Mã nguồn |
|---|---|---|
| `/thanh-pho-tieng-anh` | Game 3D nhập vai | `src/components/game/`, dữ liệu ở `src/lib/game/` |
| `/doi-song-hang-ngay` | 12 câu chuyện, 10 nhân vật | `src/components/daily/`, dữ liệu ở `src/lib/daily/stories.ts` |
| `POST /api/npc-chat` | Trò chuyện tự do với NPC bằng AI | `src/app/api/npc-chat/route.ts` |

## Game

- 6 nhân vật để chọn, 32 nhiệm vụ, 31 NPC có tên, người đi đường, động vật, xe cộ, ngày và đêm.
- 5 khu, 26 địa điểm. Mỗi khu có một trạm xe buýt (vé $1) để đi nhanh giữa các khu.

| Khu | Địa điểm | Điểm nhấn |
|---|---|---|
| Trung tâm | cà phê, nhà hàng, quần áo, siêu thị, khách sạn, thư viện, phòng khám, cảnh sát, NovaTech, nhà ga, công viên, bến taxi | đài phun nước có vịt |
| Phố cổ (bắc) | chợ, bảo tàng, ngân hàng, bưu điện, tiệm bánh, tiệm điện tử | quảng trường lát đá, đèn dây, tượng ngựa |
| Khu trường học (tây) | trường học, câu lạc bộ thể thao, trạm cứu hỏa | sân bóng rổ, xe cứu hỏa |
| Khu sân bay (đông) | sân bay, rạp phim, công trường | máy bay cất cánh, cần cẩu |
| Bãi biển (nam) | bãi biển, cầu cảng | vòng quay lớn đi được, tàu buồm, hải đăng |

- Mỗi NPC có kịch bản nhánh trong `src/lib/game/npcs.ts` (trung tâm) và `npcs-districts.ts` (các khu ngoài). Người chơi bấm, gõ hoặc nói câu trả lời; câu gõ và nói được so với các lựa chọn (`closest` trong `src/lib/speech.ts`).
- "Nói tự do (AI)" cần `ANTHROPIC_API_KEY` trên máy chủ và người chơi đã đăng nhập. Không có thì game vẫn chơi đủ bằng kịch bản. Máy chủ tự kiểm tra món hàng, giá và nhiệm vụ mà AI đề xuất.
- Tiến độ lưu trong `localStorage` (`qe:city:v1`). Người đã đăng nhập còn được cộng XP khi xong nhiệm vụ.
- Nhận giọng nói dùng Web Speech API: Chrome, Edge, Safari.

## Mã nguồn bản đồ (`src/components/game/engine/`)

| Tệp | Việc |
|---|---|
| `layout.ts` | Mặt bằng: khối phố, cửa hàng, chỗ đứng của NPC, trạm xe buýt, bờ biển, cầu cảng |
| `city.ts` | Đường, khu trung tâm, cửa hàng thường, cây |
| `districts.ts` | Phố cổ, trường học, sân bay, rạp phim, trạm cứu hỏa, công trường |
| `sea.ts` | Biển, bãi cát, cầu cảng, vòng quay, thuyền, hải âu |
| `props.ts` | Đặt các mẫu trong `public/game/props` (mỗi mẫu một lần vẽ cho mỗi ô bản đồ) |
| `animals.ts` | Chó, vịt, ngỗng, chim sẻ; bước đi được tính bằng mã |
| `game.ts` | Vòng lặp game, camera, tải dần người và đồ vật khi người chơi tới gần (`stream`) |

Thêm một địa điểm: khai báo `PlaceId` trong `types.ts`, `PLACES` trong `data.ts`, vị trí trong `layout.ts` (`SHOPS` hoặc `OUTDOOR`), rồi dựng nhà. `npm run game:test` báo khi nhà chồng nhau, NPC đứng sai chỗ hoặc khu thiếu trạm xe buýt.

## Thêm hoặc sửa lời thoại

1. Sửa `npcs.ts`, `npcs-districts.ts`, `data.ts` hoặc `stories.ts`.
2. `npm run game:test` kiểm tra kịch bản không có nhánh cụt, sai món hay sai nhiệm vụ.
3. `npm run speech` tạo giọng cho câu mới và nghe kiểm; thêm `-- --execute` để tải lên. Tên file sinh từ giọng và nội dung câu, nên câu chưa đổi giữ nguyên audio. Câu chưa có audio sẽ dùng giọng của trình duyệt.

## Dựng lại tài nguyên 3D

Nguồn và giấy phép: `public/game/CREDITS.md`. Thứ tự: `scripts/game/convert-avatars.py` và `convert-animations.py` (Blender `bpy` 4.5), rồi `node scripts/game/build-assets.mjs <thư mục>`; chân dung bằng `render-portraits.py`.

- Nhân vật và động vật: `convert-avatars.py` (có xử lý mũ), `convert-animals.py`, rồi `build-assets.mjs`. Nhân vật đã có trong `public/game/people` được giữ nguyên.
- Đồ vật Poly Haven: tải glTF 1k vào `<thư mục>/<Tên>/<Tên>.gltf`, chạy `decimate-props.py` cho `boulder_01=2600 gaming_console=2000`, rồi `node scripts/game/build-props.mjs <thư mục>`.
- Vật liệu nền và sóng biển: `python scripts/game/build-textures.py <thư mục ảnh>`.
