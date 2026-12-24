# Hạ tầng Cloudflare

Web chạy tại <https://english.hnwuan.io.vn> trên một Worker tên `qenglishit`. Vercel và Supabase không còn được dùng.

| Phần | Dịch vụ | Mã nguồn |
|---|---|---|
| Next.js | Workers, build bằng [vinext](https://vinext.dev) | `vite.config.ts`, `cloudflare.config.ts` |
| Dữ liệu | D1 `qenglishit` | `d1/migrations/`, `src/lib/db/` |
| Audio, ảnh | R2 `qenglishit-media`, phục vụ tại `/media/<path>` | `src/app/media/` |
| Bản ghi âm riêng tư | R2 `qenglishit-recordings` | `src/app/api/recordings/` |
| Cache trang (ISR) | R2 `qenglishit-response-store-cache-bodies` + Durable Object | `cloudflare.config.ts` |
| Đăng nhập | Tự viết: Google OAuth và email/mật khẩu | `src/lib/auth/`, `src/app/api/auth/`, `src/app/auth/` |
| Gửi email | Email Sending, từ `no-reply@hnwuan.io.vn` | `src/lib/auth/email.ts` |

## Lệnh

```powershell
npm run dev        # chạy khi phát triển
npm run build
npm start          # chạy bản đã build bằng workerd
npm run deploy     # build và đưa lên production
```

Dữ liệu cục bộ nằm trong `.cloudflare/state` và tách biệt với production.

## Quy tắc truy cập dữ liệu

Component trong trình duyệt gọi `dbBrowser()`, đi qua `POST /api/db`. `src/lib/db/policy.ts` quyết định ai được đọc và sửa gì, thay cho RLS của Postgres; bảng không có luật thì không truy cập được. Khi thêm cột hoặc bảng:

1. tạo file mới trong `d1/migrations/`;
2. cập nhật `src/lib/db/schema.ts` (test sẽ báo nếu lệch);
3. thêm luật vào `policy.ts` và test vào `scripts/qa/d1.test.mjs`.

```powershell
npx cf d1 migrations apply <database-id> --dir d1/migrations
```

## Bí mật của Worker

`ANTHROPIC_API_KEY`, `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`. Script nội dung cần thêm `CLOUDFLARE_API_TOKEN` trong `.env.local`.

## Quyền admin

Thêm dòng `(user_id, 'admin')` vào bảng `user_roles`.

## Audio từng từ và từng câu

Bấm vào một từ tiếng Anh gọi `/say/<từ>`, câu thì gọi `/media/speech/<giọng>/<mã>.mp3`; mã tính từ giọng và nội dung (`src/lib/voice-clip.ts`). Hàng chục nghìn clip ngắn được nối thành vài tệp lớn `packs/*.bin` trong R2, bảng `media_clips` ghi vị trí từng clip. Câu chưa có clip được trình duyệt đọc.

```powershell
node --no-warnings scripts/audio/lesson-lines.mts jobs.json      # liệt kê mọi từ, câu
python scripts/audio/synth-clips.py clips jobs.json              # tạo clip còn thiếu (môi trường Python có torch, kokoro)
node scripts/audio/pack-clips.mjs clips packs jobs.json --execute # đưa lên web, dùng cf CLI đã đăng nhập
```
