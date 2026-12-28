# Modul 12: Testing & Optimasi

Folder ini memuat seluruh implementasi **Modul 12 (Testing & Optimasi)** untuk proyek **Inventaris Toko** yang terintegrasi dengan proyek utama di [`../inventaris-web/`](../inventaris-web/).

## Struktur Folder `modul12/`
```text
modul12/
├─ README.md
├─ testing/
│  ├─ unit/
│  │  ├─ auth.service.spec.ts          # Uji bcrypt hash, register 409, login 200/401
│  │  ├─ categories.service.spec.ts    # Uji CRUD kategori, 404, 409 saat dipakai produk
│  │  ├─ categories.controller.spec.ts # Uji delegasi CategoriesController
│  │  ├─ products.service.spec.ts      # Uji filter lowStock, selective select, 404
│  │  ├─ products.controller.spec.ts   # Uji delegasi ProductsController
│  │  ├─ ai.service.spec.ts            # Uji validasi GROQ_API_KEY & mock Groq API
│  │  └─ health.controller.spec.ts     # Uji health check DB connected / 503
│  └─ e2e/
│     └─ app.e2e-spec.ts               # Uji HTTP end-to-end (Supertest)
└─ optimasi/
   ├─ backend/
   │  ├─ 20261228045500_add_product_indexes.sql  # B-tree index categoryId, stock, createdAt
   │  ├─ timing.interceptor.ts                   # Header X-Response-Time & log slow request >= 500ms
   │  ├─ products.service.ts                     # Selective field category: { select: { id, name } }
   │  ├─ app.module.ts                           # Tuning rate limit global 100 req/menit
   │  └─ auth.controller.ts                      # Rate limit ketat 10 req/menit khusus /auth/*
   └─ frontend/
      ├─ useDebounce.ts                # Custom hook debounce 300ms untuk pencarian
      └─ App.tsx                       # Debounce search, cancel stale request, useMemo lowStockCount
```

## Cara Menjalankan Testing (di `inventaris-web/inventaris-be`)
```powershell
cd inventaris-web\inventaris-be

# 1. Unit Test (Vitest)
npm test

# 2. E2E Test (Vitest + Supertest)
npm run test:e2e

# 3. Build & Lint
npm run build
npm run lint
```

## Hasil Pengujian Terbaru
- **Unit Test (`npm test`)**: **7/7 test file lulus, 21/21 test passed**.
- **E2E Test (`npm run test:e2e`)**: **1/1 test file lulus, 4/4 test passed** (`GET /health` + `X-Response-Time`, `401` tanpa JWT, `400` validasi DTO, register -> akses `/products` dengan JWT valid `200` & token diubah `401`).
- **Lint (`oxlint --type-aware`)**: **0 warnings, 0 errors**.
- **Frontend (`inventaris-fe`)**: `npm run lint` & `npm run build` **lolos**.
