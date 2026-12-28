# PPW11-14_103122400046_Naura_Felicia

Praktikum PPW Week 11 - 14 — **Project Inventaris Toko** (NestJS 12, Prisma 6.19.3, PostgreSQL, React + Vite).

Seluruh fitur Modul 11, Modul 12, Modul 13, dan Modul 14 terintegrasi di folder [`inventaris-web/`](./inventaris-web/), dan seluruh file khusus **Modul 12 (Testing & Optimasi)** juga tersedia di folder utama [`modul12/`](./modul12/).

## Ringkasan Fitur per Modul
- **Modul 11 — JWT Auth & Keamanan Dasar**
  - Registrasi & Login (`POST /auth/register`, `POST /auth/login`) dengan hashing `bcrypt` dan JWT (`@nestjs/jwt`, `passport-jwt`).
  - Proteksi endpoint `/categories` dan `/products` dengan `JwtAuthGuard` + verifikasi user di database (`JwtStrategy.validate()`).
  - `LoggerMiddleware`, security headers (`helmet`), CORS allowlist, rate limiting (`@nestjs/throttler`), validasi fail-fast `JWT_SECRET` & `DATABASE_URL`.
  - Halaman Login/Register, penyimpanan token di `localStorage`, tombol Logout, dan auto-logout saat respons `401`.
- **Modul 12 — Testing & Optimasi**
  - **Unit Test (Vitest)**: cakupan `AuthService`, `CategoriesService`, `CategoriesController`, `ProductsService`, `ProductsController`, `AiService`, dan `HealthController` (`npm test`).
  - **E2E Test (Supertest)**: pengujian HTTP penuh untuk `/health`, validasi DTO, register/login JWT, proteksi guard `401`, dan header `X-Response-Time` (`npm run test:e2e`).
  - **Optimasi Backend**: B-tree database index pada `products` (`categoryId`, `stock`, `createdAt`), query selective `category: { select: { id, name } }`, `TimingInterceptor` (`X-Response-Time` + peringatan slow query >= 500ms), serta tuning rate limit (100 req/menit global, 10 req/menit ketat khusus `/auth/*`).
  - **Optimasi Frontend**: custom hook `useDebounce` (300ms) pada pencarian produk, pembatalan efek stale request, dan `useMemo` untuk ringkasan stok menipis.
- **Modul 13 — Integrasi API AI (Groq API)**
  - `POST /ai/generate-description` — membuat deskripsi produk otomatis via tombol **Buat Deskripsi AI** di form produk.
  - `POST /ai/analyze-inventory` — asisten AI yang membaca kategori & stok produk dari PostgreSQL untuk analisis restock & tanya jawab.
  - Seluruh endpoint `/ai/*` dilindungi `JwtAuthGuard` dan `GROQ_API_KEY` disimpan aman di backend.
- **Modul 14 — Deployment Production (Vercel + Render / Railway + Docker)**
  - Endpoint `GET /health` (`@SkipThrottle()`) untuk mengecek konektivitas database.
  - Dynamic `PORT` (`0.0.0.0`), multi-origin `CORS_ORIGIN`, `trust proxy`, dan graceful shutdown.
  - Konfigurasi deploy: `render.yaml` (Render Blueprint), `inventaris-be/railway.json`, `inventaris-be/Dockerfile`, `inventaris-fe/vercel.json`, `inventaris-fe/Dockerfile`, serta `VITE_API_URL`.

## Menjalankan Secara Lokal
1. Pastikan service PostgreSQL aktif (`localhost:5432`).
2. Atur environment backend di `inventaris-web/inventaris-be/.env` (lihat `.env.example`), termasuk `GROQ_API_KEY` dari <https://console.groq.com/keys>.
3. Jalankan migrasi & server backend:
   ```powershell
   cd inventaris-web\inventaris-be
   npx prisma migrate deploy
   npm run start:dev
   ```
4. Jalankan frontend di terminal terpisah:
   ```powershell
   cd inventaris-web\inventaris-fe
   npm run dev
   ```

## Panduan Deploy Production
### Backend + PostgreSQL (Render)
1. Push repository ke GitHub.
2. Di dashboard **Render** -> **New** -> **Blueprint** -> pilih repo ini (`render.yaml` di root akan terdeteksi otomatis).
3. Isi `GROQ_API_KEY` dan `CORS_ORIGIN` (URL Vercel frontend setelah selesai deploy).
4. Uji `https://<service-kamu>.onrender.com/health`.

### Alternatif Backend (Railway)
1. Tambahkan service **PostgreSQL** di Railway.
2. Tambahkan service dari repo ini dengan **Root Directory** = `inventaris-web/inventaris-be` (`railway.json` & `Dockerfile` otomatis terdeteksi).
3. Isi variables: `DATABASE_URL` (`${{Postgres.DATABASE_URL}}`), `JWT_SECRET`, `JWT_EXPIRES_IN=1d`, `CORS_ORIGIN`, `GROQ_API_KEY`, `GROQ_MODEL=llama-3.3-70b-versatile`.

### Frontend (Vercel)
1. Di **Vercel** -> **Add New Project** -> pilih repo ini.
2. Atur **Root Directory** = `inventaris-web/inventaris-fe` (preset Vite otomatis terdeteksi).
3. Tambahkan Environment Variable `VITE_API_URL` = URL backend Render/Railway (tanpa `/` di akhir), lalu **Deploy**.
4. Perbarui `CORS_ORIGIN` di backend ke URL Vercel hasil deploy dan redeploy backend.
