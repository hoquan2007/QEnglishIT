# English City và Đời sống hằng ngày

## Trang

| Đường dẫn | Nội dung | Mã nguồn |
|---|---|---|
| `/thanh-pho-tieng-anh` | Game 3D nhập vai | `src/components/game/`, dữ liệu ở `src/lib/game/` |
| `/doi-song-hang-ngay` | 12 câu chuyện, 10 nhân vật | `src/components/daily/`, dữ liệu ở `src/lib/daily/stories.ts` |
| `POST /api/npc-chat` | Trò chuyện tự do với NPC bằng AI | `src/app/api/npc-chat/route.ts` |

## Game

- 6 nhân vật để chọn, 14 nhiệm vụ, 13 NPC có tên, người đi đường, xe cộ, ngày và đêm.
- Mỗi NPC có kịch bản nhánh trong `src/lib/game/npcs.ts`. Người chơi bấm, gõ hoặc nói câu trả lời; câu gõ và nói được so với các lựa chọn (`closest` trong `src/lib/speech.ts`).
- "Nói tự do (AI)" cần `ANTHROPIC_API_KEY` trên máy chủ và người chơi đã đăng nhập. Không có thì game vẫn chơi đủ bằng kịch bản. Máy chủ tự kiểm tra món hàng, giá và nhiệm vụ mà AI đề xuất.
- Tiến độ lưu trong `localStorage` (`qe:city:v1`). Người đã đăng nhập còn được cộng XP khi xong nhiệm vụ.
- Nhận giọng nói dùng Web Speech API: Chrome, Edge, Safari.

## Thêm hoặc sửa lời thoại

1. Sửa `npcs.ts`, `data.ts` hoặc `stories.ts`.
2. `npm run game:test` kiểm tra kịch bản không có nhánh cụt, sai món hay sai nhiệm vụ.
3. `npm run speech` tạo giọng cho câu mới và nghe kiểm; thêm `-- --execute` để tải lên. Tên file sinh từ giọng và nội dung câu, nên câu chưa đổi giữ nguyên audio. Câu chưa có audio sẽ dùng giọng của trình duyệt.

## Dựng lại tài nguyên 3D

Nguồn và giấy phép: `public/game/CREDITS.md`. Thứ tự: `scripts/game/convert-avatars.py` và `convert-animations.py` (Blender `bpy` 4.5), rồi `node scripts/game/build-assets.mjs <thư mục>`; chân dung bằng `render-portraits.py`.
