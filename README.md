# Giáo viên 4.0 (HT-Tech4.0)

Nền tảng trợ lý số / AI hỗ trợ giáo viên trong công tác soạn giảng, tạo học liệu, quản lý lịch làm việc và hỏi đáp chuyên môn.

## Kiến trúc công nghệ (V1.0)

- **Framework:** Next.js 15 (App Router, TypeScript, Tailwind CSS v4)
- **ORM & CSDL:** Prisma ORM + MySQL (Aiven.io)
- **Xác thực:** JWT (HttpOnly Cookie) + `bcryptjs`
- **Triển khai:** Vercel

## Cài đặt & chạy local

1. Sao chép file biến môi trường:
   ```bash
   cp .env.example .env
   ```
   Cập nhật `DATABASE_URL` và `JWT_SECRET` trong `.env`.

2. Cài đặt thư viện:
   ```bash
   npm install
   ```

3. Đồng bộ schema lên MySQL và seed dữ liệu nền:
   ```bash
   npx prisma generate
   npx prisma db push
   npm run db:seed
   ```

4. Chạy môi trường phát triển:
   ```bash
   npm run dev
   ```

## API v1 hiện có (Milestone S1 & S2)

- `GET /api/v1/health` — Kiểm tra kết nối máy chủ & MySQL
- `POST /api/v1/auth/register` — Đăng ký tài khoản giáo viên
- `POST /api/v1/auth/login` — Đăng nhập (HttpOnly session cookie)
- `POST /api/v1/auth/logout` — Đăng xuất
- `GET /api/v1/me` — Thông tin tài khoản đang đăng nhập
- `GET /api/v1/modules` — Danh sách 6 trợ lý nền tảng

## Triển khai lên Vercel

1. Kết nối repository GitHub với Vercel.
2. Thêm biến môi trường `DATABASE_URL` và `JWT_SECRET` trong Project Settings → Environment Variables trên Vercel.
3. Build command mặc định: `npx prisma generate && next build`.
