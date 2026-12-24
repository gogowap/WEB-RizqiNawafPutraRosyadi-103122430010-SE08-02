# Laporan Integrasi Layanan AI Berbasis API

## Ringkasan

Chatbot berbasis Google Gemini telah ditambahkan ke aplikasi Inventaris Toko.
Chatbot dapat menjelaskan penggunaan aplikasi dan menjawab pertanyaan inventaris
berdasarkan data terkini di database, misalnya jumlah produk, total unit stok,
produk tertentu, harga, kategori, stok menipis, dan stok habis. Chatbot
**hanya-baca** dan tidak dapat mengubah data inventaris.

## Alur integrasi

1. Pengguna yang sudah login mengirim pesan dari panel Asisten AI di frontend.
2. Frontend mengirim pesan dan riwayat percakapan terbatas ke `POST /chat`.
3. Backend memvalidasi percakapan, membaca ringkasan dan produk relevan dari
   PostgreSQL melalui Prisma, serta mengambil daftar stok menipis/habis jika
   pertanyaan memerlukannya.
4. Backend mengirim data inventaris yang relevan beserta pertanyaan ke Gemini
   API, lalu mengembalikan jawaban ke panel chatbot.

API key hanya dibaca backend dari `GEMINI_API_KEY`; kunci tidak dimasukkan ke
bundle frontend maupun riwayat percakapan. Data inventaris yang relevan
dikirim ke Google Gemini untuk menghasilkan jawaban. Endpoint hanya tersedia
bagi pengguna yang sudah login. Aplikasi saat ini memakai inventaris bersama,
tidak memisahkan data per pengguna.

## Perubahan utama

- Menambahkan endpoint chatbot NestJS dengan autentikasi JWT.
- Menambahkan validasi maksimal 12 pesan dan 1.000 karakter per pesan.
- Menghubungkan chatbot ke PostgreSQL dalam mode baca-saja, membatasi hasil
  produk/kategori yang dikirim, serta membedakan stok menipis dan stok habis.
- Menambahkan integrasi Gemini API dengan batas waktu dan penanganan kegagalan.
- Menambahkan panel percakapan yang responsif pada aplikasi React.
- Menambahkan instruksi konfigurasi API key pada panduan instalasi.

## Langkah untuk mengaktifkan chatbot

1. Buat API key melalui [Google AI Studio](https://aistudio.google.com/app/apikey).
2. Pada file `inventaris-be/.env`, isi:

   ```dotenv
   GEMINI_API_KEY="API_KEY_ANDA"
   GEMINI_MODEL="gemini-2.5-flash"
   ```

3. Pastikan `JWT_SECRET` juga sudah diisi dengan secret acak yang kuat.
4. Jalankan ulang backend dengan `npm run start:dev`, lalu login ke aplikasi
   dan kirim pertanyaan pada panel Asisten AI.

Jangan membagikan API key, menaruhnya di frontend, atau melakukan commit file
`.env`. Sampai API key terpasang, chatbot akan menampilkan pesan konfigurasi
yang perlu diperbaiki; fitur inventaris lainnya tetap dapat digunakan. Data
produk/stok yang relevan akan dikirim ke layanan Google Gemini ketika chatbot
menjawab pertanyaan tentang inventaris.

## Verifikasi

- Tes unit chatbot: **4 tes lulus**, termasuk pembacaan snapshot inventaris dan
  data produk stok menipis.
- Build backend NestJS: **lulus**.
- Build frontend React: **lulus**.
- Lint file backend chatbot: **lulus**.
- Panggilan langsung ke Gemini belum diuji karena API key tidak disediakan di
  workspace. Verifikasi langsung dapat dilakukan setelah API key diisi.

## Batasan dan tindak lanjut

- Jawaban inventaris dibatasi ke data yang dipilih backend; daftar produk dan
  kategori panjang dibatasi agar tidak seluruh database dikirim.
- Chatbot tidak menjalankan perintah SQL dari AI dan tidak memiliki akses
  mutasi database.
- Respons bergantung pada ketersediaan, kuota, dan konfigurasi Gemini API.
- Jika chatbot kelak perlu melakukan perubahan inventaris, perlu desain
  otorisasi, konfirmasi pengguna, dan audit tersendiri; kemampuan itu belum
  termasuk integrasi ini.
