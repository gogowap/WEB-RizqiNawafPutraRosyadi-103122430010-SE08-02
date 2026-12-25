domain
https://inventaris-web-rizqinawafputrarosyadi103122430010.vercel.app/

![Tampilan chatbot AI](<Gambar antarmuka AI publik.png>)
<img width="1056" height="221" alt="image" src="https://github.com/user-attachments/assets/417303b3-8951-4a4e-9745-827f3eb6a550" />
frontend
<img width="1917" height="987" alt="image" src="https://github.com/user-attachments/assets/519beb10-cd97-4b8e-a606-7f7dbf692567" />
backend
<img width="1917" height="962" alt="image" src="https://github.com/user-attachments/assets/b6ea7c72-6efa-4c77-a0cc-8e1711b77109" />

domain
https://inventaris-web-rizqinawafputrarosyadi103122430010.vercel.app/

# Panduan Deployment Full-Stack — Inventaris Toko

Dokumentasi ini menjelaskan langkah deployment aplikasi **Inventaris Toko** dari satu repository GitHub (*monorepo*) ke **Vercel** dengan database **Neon PostgreSQL**.

## Arsitektur & Ringkasan Project

| Komponen | Folder (*Root Directory*) | Teknologi | Platform | Environment Variable Utama |
| :--- | :--- | :--- | :--- | :--- |
| **Backend (API)** | `inventaris-web/inventaris-be` | NestJS, Prisma ORM | Vercel (Serverless) | `DATABASE_URL`, `DATABASE_URL_UNPOOLED`, `CORS_ORIGINS`, `GEMINI_API_KEY` |
| **Frontend (Web)** | `inventaris-web/inventaris-fe` | React 19, Vite 8, TypeScript | Vercel (Static SPA) | `VITE_API_URL` |
| **Database** | — | PostgreSQL | Neon (via integrasi Vercel) | Disediakan otomatis oleh integrasi Vercel |

Contoh URL deployment:
- **Backend:** `https://inventariswebpraktikum.vercel.app`
- **Frontend:** `https://frontend-web-rizqinawafputrarosyadi.vercel.app` *(sesuaikan dengan domain akhir yang digunakan)*

---

## Prasyarat

- Akun **GitHub** dan **Vercel**.
- Source code backend dan frontend sudah di-push ke repository GitHub (contoh: `gogowap/WEB-RizqiNawafPutraRosyadi`).
- **Node.js**, **npm**, dan **PowerShell** (Windows) / terminal di komputer lokal untuk menjalankan migrasi database Prisma, uji build, dan verifikasi `curl`.

---

## Tahap 1 — Deploy Backend (NestJS) ke Vercel

### 1.1 Pastikan konfigurasi `vercel.json` di folder backend
Di dalam folder `inventaris-web/inventaris-be`, pastikan file `vercel.json` sudah mengarahkan seluruh request ke *serverless function* `api/index.js` dan menyertakan hasil build serta file Prisma:

```json
{
  "$schema": "[https://openapi.vercel.sh/vercel.json](https://openapi.vercel.sh/vercel.json)",
  "outputDirectory": "public",
  "functions": {
    "api/index.js": {
      "includeFiles": "{dist/**,node_modules/.prisma/**,prisma/schema.prisma}"
    }
  },
  "rewrites": [
    {
      "source": "/(.*)",
      "destination": "/api"
    }
  ]
}
```

### 1.2 Cek konfigurasi CORS di `src/main.ts`
Pastikan backend membaca origin yang diizinkan dari environment variable `CORS_ORIGINS`:

```ts
const corsOrigins = (process.env.CORS_ORIGINS || 'http://localhost:5173')
  // ...di-split jika mendukung lebih dari satu origin
app.enableCors({ origin: corsOrigins });
```

### 1.3 Import & Deploy project backend di Vercel
1. Buka dashboard Vercel, klik **`+ Create New`** → **`Project`**.
2. Import repository GitHub yang berisi project ini.
3. Atur **Project Name** (contoh: `inventaris.web.praktikum`).
4. Pada bagian **Root Directory**, pilih **`inventaris-web/inventaris-be`**.
5. Klik **`Deploy`** dan tunggu hingga statusnya **`Ready`**.
6. Catat URL production backend yang dihasilkan (tanpa tanda `/` di akhir), misalnya:
   ```text
   [https://inventariswebpraktikum.vercel.app](https://inventariswebpraktikum.vercel.app)
   ```

---

## Tahap 2 — Hubungkan Neon PostgreSQL & Migrasi Prisma

### 2.1 Hubungkan database Neon ke project backend
1. Di project backend Vercel (`inventaris.web.praktikum`), hubungkan database **Neon PostgreSQL** melalui integrasi Vercel (**Storage** / **Integrations**).
2. Integrasi ini otomatis menambahkan variabel database ke **Environment Variables** backend (bertipe **`Secret`**), termasuk koneksi *pooled* dan **`DATABASE_URL_UNPOOLED`**.

### 2.2 Jalankan migrasi Prisma lewat PowerShell
Karena perintah migrasi Prisma sebaiknya melewati koneksi **unpooled** (tanpa connection pooling), jalankan migrasi dari komputer lokal menggunakan nilai **`DATABASE_URL_UNPOOLED`**:

```powershell
cd <path-lokal>\inventaris-web\inventaris-be

# Set sementara URL unpooled hanya untuk sesi terminal ini
$env:DATABASE_URL="<isi-DATABASE_URL_UNPOOLED>"

# Terapkan semua migrasi ke database produksi Neon
npx prisma migrate deploy
```

> **Catatan:** Jangan menaruh connection string produksi di file yang di-commit ke Git. Jalankan `Remove-Item Env:DATABASE_URL` setelah selesai jika terminal masih dipakai untuk keperluan lain.

---

## Tahap 3 — Deploy Frontend (React + Vite) ke Vercel

### 3.1 Uji build & cek penggunaan API URL di lokal *(opsional, disarankan)*
Masuk ke folder frontend dan pastikan build TypeScript + Vite berjalan tanpa error:

```powershell
cd <path-lokal>\inventaris-web\inventaris-fe
npm run build
```

Cek juga bahwa aplikasi frontend hanya membaca satu variabel environment, yaitu `VITE_API_URL` (di `src/api.ts`):

```ts
const BASE_URL = (import.meta.env.VITE_API_URL || "http://localhost:3001").replace(
  // ...menghapus trailing slash
);
```

Hasil build berada di folder `dist` (dari script `"build": "tsc -b && vite build"`). Untuk aplikasi Vite + React murni tanpa library routing tambahan, file `vercel.json` di folder frontend tidak diperlukan.

### 3.2 Buat project frontend di Vercel
1. Kembali ke halaman utama dashboard Vercel, klik **`+ Create New`** → **`Project`**.
2. Import **repository GitHub yang sama** dengan backend.
3. Isi konfigurasi berikut:
   - **Project Name:** bebas, misalnya `inventaris-fe`
   - **Root Directory:** klik **`Edit`**, lalu pilih **`inventaris-web/inventaris-fe`**
   - **Application Preset / Framework Preset:** **`Vite`**
   - **Build Command:** `npm run build`
   - **Output Directory:** `dist`

### 3.3 Tambahkan Environment Variable `VITE_API_URL`
Buka bagian **`Environment Variables`** (bisa saat membuat project atau lewat menu **`Environment Variables`** setelah project dibuat):

| Pengaturan | Nilai |
| :--- | :--- |
| **Type** | **`Config`** *(URL backend bersifat publik, bukan rahasia)* |
| **Key** | `VITE_API_URL` *(pastikan lengkap dengan huruf `L`)* |
| **Value** | `https://inventariswebpraktikum.vercel.app` *(tanpa `/` di akhir)* |
| **Environments** | `Production` *(centang `Preview` juga jika ingin mengetes link preview)* |

> **Penting:** Hanya `VITE_API_URL` yang perlu dan boleh diletakkan di project frontend. Jangan pernah memasukkan `DATABASE_URL`, `DATABASE_URL_UNPOOLED`, `GEMINI_API_KEY`, `CORS_ORIGINS`, atau secret lainnya ke frontend karena seluruh variabel `VITE_*` disematkan ke bundle browser publik.

### 3.4 Deploy / Redeploy frontend
1. Klik **`Deploy`**.
2. Jika `VITE_API_URL` baru ditambahkan atau diubah setelah deployment pertama selesai, **wajib lakukan Redeploy**: buka menu **`Deployments`** → klik ikon **`...`** pada deployment paling atas → **`Redeploy`**. *(Vite menyisipkan nilai `VITE_*` pada waktu build, bukan runtime.)*
3. Tunggu hingga deployment terbaru berstatus **`Ready`** (`Latest`) dan memiliki badge biru **`Current`** di environment **`Production`**.
4. Catat domain utama frontend yang muncul di bagian **`Domains`** (tanpa `/` di akhir).

---

## Tahap 4 — Atur Environment Variables & CORS di Backend

Pindah ke project backend **`inventaris.web.praktikum`** → menu **`Environment Variables`** di sidebar kiri, lalu pastikan variabel berikut terpasang di environment **`Production`**:

| Key | Type | Value | Keterangan |
| :--- | :--- | :--- | :--- |
| `CORS_ORIGINS` | **`Config`** | `https://<domain-frontend-kamu>.vercel.app` | Tanpa `/` di akhir. Jika lebih dari satu origin, pisahkan dengan koma (`,`) tanpa spasi. Pastikan tidak ada variabel typo/duplikat (misalnya `CORS_ORIGINSCORS_ORIGINS`). |
| `GEMINI_API_KEY` | **`Secret`** | `<api-key-gemini-kamu>` | Diperlukan agar fitur chatbot aktif. |
| `DATABASE_URL` | **`Secret`** | *(otomatis dari integrasi Neon)* | Koneksi pooled untuk runtime. |
| `DATABASE_URL_UNPOOLED` | **`Secret`** | *(otomatis dari integrasi Neon)* | Koneksi langsung untuk migrasi database. |

*(Jika kode backend memakai variabel autentikasi lain seperti secret JWT, pastikan variabel tersebut juga diset bertipe **`Secret`** di sini.)*

Setelah menekan **`Save`**, **wajib lakukan Redeploy backend**:
1. Buka menu **`Deployments`** di sidebar kiri project backend.
2. Klik ikon **`...`** pada deployment paling atas → **`Redeploy`**.
3. Pastikan opsi **`Use existing Build Cache`** **tidak dicentang**.
4. Tunggu hingga status kembali **`Ready`**.

---

## Tahap 5 — Pengujian & Verifikasi End-to-End

### 5.1 Uji server backend & *preflight* CORS lewat PowerShell
1. Buka `https://inventariswebpraktikum.vercel.app/categories` di browser. Jika backend menyala normal, endpoint terproteksi akan merespons **`401 Unauthorized`** (bukan `500 Internal Server Error`).
2. Uji *preflight request* **`OPTIONS`** menggunakan `curl.exe`:

```powershell
curl.exe -i -X OPTIONS "[https://inventariswebpraktikum.vercel.app/auth/login](https://inventariswebpraktikum.vercel.app/auth/login)" `
  -H "Origin: https://<domain-frontend-kamu>.vercel.app" `
  -H "Access-Control-Request-Method: POST" `
  -H "Access-Control-Request-Headers: content-type"
```

Hasil yang diharapkan:
- Status: **`HTTP/1.1 204 No Content`**
- Header respons memuat:
  - `Access-Control-Allow-Origin: https://<domain-frontend-kamu>.vercel.app`
  - `Access-Control-Allow-Methods: GET,HEAD,PUT,PATCH,POST,DELETE`
  - `Access-Control-Allow-Headers: content-type`

### 5.2 Uji alur lengkap di browser
Buka URL production frontend dan lakukan *hard refresh* (**`Ctrl + Shift + R`**), lalu uji satu per satu:
1. **Daftar Akun (Register)** — memverifikasi operasi tulis ke tabel Neon PostgreSQL.
2. **Masuk (Login)** — memverifikasi pembacaan akun dari Neon dan pembuatan token autentikasi.
3. **CRUD Kategori & Produk** — memverifikasi endpoint yang membutuhkan header `Authorization`.
4. **Chatbot** — memverifikasi `GEMINI_API_KEY` aktif dan merespons normal.

---

## Tahap 6 — Prosedur Mengubah Domain Frontend

Jika suatu saat subdomain frontend diganti atau ditambahkan:
1. Buka project frontend → **`Settings`** → **`Domains`**, lalu tambahkan atau ubah subdomain (subdomain `.vercel.app` bersifat unik secara global, tanpa spasi, gunakan tanda strip `-`).
   - *Catatan:* Mengganti nama project di **`Settings` → `General`** tidak otomatis mengganti domain yang sudah aktif.
   - Jika URL lama sudah dibagikan atau dikumpulkan, jangan hapus domain lama—cukup tambahkan domain baru.
2. Buka project backend → **`Environment Variables`** → edit **`CORS_ORIGINS`**, lalu perbarui dengan domain baru (tanpa `/` di akhir). Untuk mengizinkan domain lama dan baru sekaligus, pisahkan dengan koma tanpa spasi:
   ```text
   https://<domain-lama>.vercel.app,https://<domain-baru>.vercel.app
   ```
3. Klik **`Save`**, lalu **Redeploy backend** tanpa mencentang *Use existing Build Cache*. *(Frontend tidak perlu di-redeploy selama `VITE_API_URL` tidak berubah.)*
4. Buka domain baru dan login ulang (`localStorage` terikat ke masing-masing domain).

---

## Rotasi Secret Database (Jika Kredensial Sempat Terekspos)

Jika connection string Neon tidak sengaja terlihat di screenshot, chat, atau repository publik:
1. Buka project backend → **`Environment Variables`**, cari **`DATABASE_URL_UNPOOLED`**.
2. Klik ikon **`...`** → **`Rotate Integration Secrets`**.
3. Isi **Rotation reason** (misalnya `Security rotation`) dan ketik nama database Neon untuk konfirmasi.
4. Klik tombol konfirmasi rotasi.
5. **Wajib Redeploy backend** tanpa Build Cache karena secret lama langsung kedaluwarsa begitu rotasi selesai.

---

## Troubleshooting Umum

| Gejala / Error | Penyebab Umum | Solusi |
| :--- | :--- | :--- |
| **`Failed to fetch`**, status **`CORS error`** di tab *Network*, pesan `No 'Access-Control-Allow-Origin' header` di *Console* | Bisa karena `CORS_ORIGINS` tidak cocok **atau** backend crash `500` sebelum mengirim header CORS. | Jalankan tes `curl.exe -i -X OPTIONS` (Tahap 5.1) untuk melihat status HTTP asli. |
| Respons `OPTIONS` berupa **`500 Internal server error during app initialization`** | Kredensial Neon sudah dirotasi tetapi backend belum di-redeploy, atau error saat inisialisasi NestJS/Prisma. | Cek menu **`Logs`** di project backend Vercel, lalu **Redeploy** backend tanpa *Use existing Build Cache*. |
| Respons `OPTIONS` berupa `204`/`200` tanpa header `Access-Control-Allow-Origin` | URL di `CORS_ORIGINS` tidak persis sama dengan origin browser, ada spasi / trailing `/`, typo nama variabel, atau belum redeploy. | Cocokkan nilai `CORS_ORIGINS` (tanpa `/`), klik **Save**, lalu **Redeploy** backend tanpa cache. |
| Request mengarah ke **`http://localhost:3001`** (`ERR_CONNECTION_REFUSED`) | Variabel `VITE_API_URL` typo (misalnya `VITE_API_UR`), belum disimpan, atau frontend belum di-redeploy setelah menyimpan variabel. | Perbaiki key menjadi **`VITE_API_URL`** (tipe `Config`), simpan, lalu **Redeploy** frontend. |
| Setelah redeploy, domain utama masih mengarah ke build lama | Proses promosi deployment belum selesai. | Refresh tab **`Deployments`**; jika badge **`Current`** belum pindah, klik **`...`** → **`Promote to Production`**. |
| Label merah **`Dangerous`** di Chrome pada subdomain `.vercel.app` baru | *False positive* Google Safe Browsing yang kerap muncul pada subdomain baru yang panjang/berangka dan langsung menampilkan form login. | Gunakan subdomain yang lebih ringkas (atau ajukan laporan salah deteksi), lalu perbarui **`CORS_ORIGINS`** backend dan **Redeploy**. |

---
domain
https://inventaris-web-rizqinawafputrarosyadi103122430010.vercel.app/
