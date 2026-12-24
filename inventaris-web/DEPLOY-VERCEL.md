# Menjalankan dan Deploy Inventaris Toko

## Menjalankan di Windows

Pastikan PostgreSQL sedang berjalan dan database lokal yang dipakai oleh
`inventaris-be/.env` sudah dibuat.

### 1. Jalankan backend

Buka terminal PowerShell:

```powershell
cd C:\KAMPUS\S5\ppwebrepo2\inventaris-web\inventaris-be
npm ci
npx prisma migrate dev
npm run start:dev
```

Jangan tutup terminal ini. Backend berjalan di `http://localhost:3001`.
File `.env` backend harus memiliki `DATABASE_URL`, `JWT_SECRET`, dan
`GEMINI_API_KEY` jika chatbot AI ingin digunakan. Jangan membagikan atau
melakukan commit file `.env`.

### 2. Jalankan frontend

Buka terminal PowerShell kedua:

```powershell
cd C:\KAMPUS\S5\ppwebrepo2\inventaris-web\inventaris-fe
npm ci
Copy-Item .env.example .env.local
npm run dev
```

Buka URL yang ditampilkan Vite, biasanya `http://localhost:5173`. Nilai
`VITE_API_URL` lokal pada `.env.local` mengarah ke backend di port 3001.

## Deploy frontend dan backend ke Vercel

Frontend Vite dan backend NestJS dideploy sebagai **dua Vercel project** dari
repo Git yang sama. Vercel menjalankan NestJS sebagai Function; database
PostgreSQL tetap harus berada di layanan yang dapat dijangkau internet.
Untuk tetap mengelola koneksi dari Vercel, buat database PostgreSQL melalui
[Vercel Marketplace, misalnya Neon](https://vercel.com/marketplace/neon).
Jangan memakai `localhost` sebagai database production karena `localhost` di
Function Vercel bukan komputer Anda.

Sebelum mulai, pastikan perubahan kode sudah di-push ke branch GitHub yang
akan dihubungkan ke Vercel.

### 1. Siapkan PostgreSQL production

1. Di Vercel, tambahkan integrasi PostgreSQL melalui Marketplace.
2. Buat database production. Pastikan URL database dapat digunakan dari
   internet dan salin pooled/runtime URL serta direct URL jika provider
   menyediakannya.

### 2. Buat project backend di Vercel

1. Pilih **Add New → Project**, import repository GitHub ini.
2. Atur **Root Directory** menjadi `inventaris-web/inventaris-be`.
3. Biarkan Framework Preset terdeteksi sebagai **NestJS** dan gunakan pengaturan
   build default. Jika Vercel meminta Build Command, gunakan `npm run build`.
4. Pilih Node.js **22.x** di pengaturan project.
5. Tambahkan Environment Variables berikut untuk Production, Preview, dan
   Development sesuai kebutuhan:

   | Nama | Nilai |
   |---|---|
   | `DATABASE_URL` | URL PostgreSQL production dari Marketplace; gunakan URL pooled untuk runtime jika disediakan |
   | `DIRECT_URL` | URL direct PostgreSQL untuk menjalankan migrasi; bila provider hanya memberi satu URL, boleh kosongkan |
   | `JWT_SECRET` | secret acak kuat yang berbeda dari secret lokal |
   | `GEMINI_API_KEY` | API key Gemini (jangan gunakan prefix `VITE_`) |
   | `GEMINI_MODEL` | `gemini-2.5-flash` |
   | `CORS_ORIGINS` | URL frontend Vercel, contoh `https://nama-frontend.vercel.app` |

   Untuk membuat secret acak lokal, jalankan:

   ```powershell
   node -e "console.log(require('node:crypto').randomBytes(48).toString('base64url'))"
   ```

6. Sebelum deploy pertama, jalankan migrasi pada database production. Dari
   folder backend, tautkan Vercel CLI ke **backend project** lalu gunakan
   environment Production milik project itu:

   ```powershell
   cd C:\KAMPUS\S5\ppwebrepo2\inventaris-web\inventaris-be
   npx vercel@latest link
   npx vercel@latest env run -e production -- npx prisma migrate deploy
   ```

   Pilih URL direct untuk `DIRECT_URL` jika provider menyediakannya. Jangan
   memakai URL PostgreSQL lokal. Migrasi membuat tabel `users`, `categories`,
   dan `products`.
7. Deploy backend. Catat URL production-nya, misalnya
   `https://nama-backend.vercel.app`.

### 3. Buat project frontend di Vercel

1. Pilih **Add New → Project** dan import repository yang sama lagi.
2. Atur **Root Directory** menjadi `inventaris-web/inventaris-fe`.
3. Pilih Framework Preset **Vite**, Build Command `npm run build`, dan Output
   Directory `dist`.
4. Pilih Node.js **22.x** untuk build.
5. Tambahkan Environment Variable:

   | Nama | Nilai |
   |---|---|
   | `VITE_API_URL` | URL backend production, contoh `https://nama-backend.vercel.app` |

   `VITE_API_URL` bukan rahasia dan akan dimasukkan ke bundle browser. Jangan
   pernah menyimpan `GEMINI_API_KEY`, `JWT_SECRET`, atau `DATABASE_URL` di
   project frontend atau variabel berawalan `VITE_`.
6. Deploy frontend. Setelah deployment pertama berhasil, masukkan URL
   frontend production tersebut ke `CORS_ORIGINS` di project backend, lalu
   redeploy backend.

### 4. Periksa deployment

1. Buka URL frontend production, daftarkan akun, lalu login.
2. Coba daftar/tambah kategori dan produk.
3. Tanyakan stok produk atau jumlah stok menipis melalui chatbot. Pastikan
   `GEMINI_API_KEY` terpasang.
4. Jika browser menunjukkan error CORS, pastikan `CORS_ORIGINS` sama persis
   dengan origin frontend (tanpa path) lalu redeploy backend.
5. Untuk preview deployment dengan domain berbeda, tambahkan origin preview
   frontend itu ke `CORS_ORIGINS` backend dan deploy ulang backend.

Setiap database migration baru harus dijalankan terhadap production database
sebelum versi aplikasi yang memerlukannya dipakai. Hindari menjalankan
`prisma migrate dev` pada production.

Jangan arahkan environment Preview ke database production kecuali memang
diinginkan; sebaiknya siapkan database terpisah untuk uji coba.
