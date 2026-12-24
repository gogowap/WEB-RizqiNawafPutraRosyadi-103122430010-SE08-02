# Laporan Modul 12 — Testing dan Optimisasi Performa

## 1. Identitas

- Nama : Rizqi Nawaf Putra Rosyadi
- NIM : 103122430010
- Nama project: Inventaris Toko
- Modul: Modul 12 — Testing + Optimisasi Performa
- Backend: NestJS, Prisma, PostgreSQL
- Unit test: Vitest
- E2E test: Vitest + Supertest
- Linter: oxlint
- Tanggal implementasi: 24 Desember 2026

## 2. Ringkasan Hasil

| Pekerjaan | Status | Bukti |
|---|---|---|
| Unit test service | Berhasil | 16 test lulus |
| AuthService dengan bcrypt asli | Berhasil | Register/login dan validasi password diuji |
| E2E HTTP | Berhasil | 4 test lulus |
| Coverage | Berhasil | Statements 69.3%, lines 69.3% |
| Build | Berhasil | `npm run build` lulus |
| Lint | Berhasil | `npm run lint` lulus |
| Pagination produk | Berhasil | Parameter `page` dan `limit` ditambahkan |
| Low-stock query | Berhasil | Filter stok dilakukan melalui SQL database |
| Migration index | Berhasil | 3 migration ditemukan dan index baru diterapkan |
| EXPLAIN ANALYZE | Berhasil | Query memakai `products_categoryId_idx` |
| Prisma query logging | Berhasil | Aktif melalui `PRISMA_QUERY_LOG=true` |

## 3. Testing

### 3.1 Unit test

Unit test dijalankan dengan:

```powershell
npm test
```

Hasil:

```text
Test Files  5 passed (5)
Tests       16 passed (16)
```

Unit test mencakup:

- Daftar kategori, pencarian kategori, create, update, dan hapus kategori.
- Proteksi penghapusan kategori yang masih dipakai produk.
- Pemetaan error Prisma seperti `P2002`.
- Filter, pagination, create, update, dan hapus produk.
- Low-stock query yang harus diproses di database.
- Registrasi email ganda.
- Login dengan bcrypt asli.
- Penolakan kredensial login yang salah.

File utama:

- `src/categories/categories.service.spec.ts`
- `src/products/products.service.spec.ts`
- `src/auth/auth.service.spec.ts`

### 3.2 E2E test

E2E dijalankan dengan:

```powershell
npm run test:e2e
```

Hasil:

```text
Test Files  1 passed (1)
Tests       4 passed (4)
```

E2E mencakup endpoint register, login, proteksi JWT, dan akses kategori menggunakan JWT.

File: `test/app.e2e-spec.ts`

### 3.3 Coverage

Coverage dijalankan dengan:

```powershell
npm run test:cov
```

Hasil akhir:

```text
Statements : 69.3%
Branches   : 53.84%
Functions  : 54.28%
Lines      : 69.3%
```

Hasil ini naik dari kondisi awal 22.38% statement coverage.

## 4. Optimisasi Performa

### 4.1 Pagination

`QueryProductDto` sekarang menerima parameter:

- `page`, default `1`
- `limit`, default `20`, maksimum `100`

Service menerjemahkan parameter tersebut menjadi:

```text
skip = (page - 1) * limit
take = limit
```

Contoh:

```text
GET /products?page=2&limit=10
```

### 4.2 Filter low-stock di database

Jika `lowStock=true`, filter:

```sql
WHERE stock <= minStock
```

dievaluasi pada PostgreSQL, bukan setelah semua produk diambil ke aplikasi. Query juga memasukkan filter kategori dan pencarian nama, serta pagination dan pengurutan.

Untuk normal query:

- Prisma menggunakan `where`
- Pagination menggunakan `skip` dan `take`
- Relasi kategori diambil dalam satu query melalui `include`
- Urutan menggunakan `createdAt DESC`

Hal ini menghindari pola N+1 untuk kategori pada query daftar produk.

### 4.3 Index database

Migration ditambahkan pada:

```text
prisma/migrations/20261224210000_add_product_performance_indexes/migration.sql
```

Index yang dibuat:

```sql
CREATE INDEX "products_categoryId_idx" ON "products"("categoryId");
CREATE INDEX "products_createdAt_idx" ON "products"("createdAt");
CREATE INDEX "products_name_idx" ON "products"("name");
```

Migrasi berhasil diterapkan dengan `npx prisma migrate deploy`. Migration lama dan migration baru telah terdeteksi dan diterapkan.

## 5. Bukti EXPLAIN ANALYZE

Query representatif diuji terhadap PostgreSQL:

```sql
SELECT *
FROM "products"
WHERE "categoryId" = '550e8400-e29b-41d4-a716-446655440000'
ORDER BY "createdAt" DESC
LIMIT 20 OFFSET 0;
```

Hasil ringkas:

```text
Bitmap Heap Scan on products
Bitmap Index Scan on "products_categoryId_idx"
Index Cond: ("categoryId" = '550e8400-e29b-41d4-a716-446655440000')
Planning Time: 15.248 ms
Execution Time: 1.873 ms
```

Hasil membuktikan query menggunakan index kategori, bukan scan seluruh tabel.

## 6. Query Logging Prisma

Logging query Prisma dapat diaktifkan melalui `.env`:

```text
PRISMA_QUERY_LOG=true
```

Implementasi pada `src/prisma/prisma.service.ts` mengaktifkan `query`, `info`, `warn`, dan `error`. Secara default logging hanya menggunakan `warn` dan `error`.

## 7. Validasi Build dan Lint

Perintah yang dijalankan:

```powershell
npm run lint
npm run build
npx prisma validate
npx prisma generate
npx prisma migrate status
npx prisma migrate deploy
```

Hasil:

- oxlint lulus tanpa temuan.
- Build NestJS lulus.
- Prisma schema valid.
- Prisma Client berhasil digenerasi.
- Semua migration berhasil diterapkan.

## 8. Catatan Penggunaan

Untuk menjalankan seluruh verifikasi:

```powershell
npm test
npm run test:e2e
npm run test:cov
npm run lint
npm run build
npx prisma migrate status
```

Untuk melihat log SQL Prisma saat development:

```powershell
$env:PRISMA_QUERY_LOG="true"
npm run start:dev
```

Untuk menjalankan instance production:

```powershell
npx prisma migrate deploy
npm run start:prod
```
