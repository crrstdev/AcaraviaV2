# ACARAVIA.COM — Creative Production & Multimedia Booking Platform

**Tagline:** *Capture Every Moment. Create Every Story.*

Platform marketplace booking jasa produksi multimedia (kameramen, videografer, drone pilot, fotografer, video editor, wedding/prewedding, event, commercial, live streaming, lighting & audio operator, camera assistant, dan penyewaan peralatan produksi).

## Arsitektur Proyek

- `src/` — Frontend React 19 + Tailwind CSS v4 + TypeScript (Marketplace, Booking 12-Langkah, Invoice PDF, Customer/Talent/Admin Dashboards).
- `server/` & `server.ts` — Backend Node.js Express REST API, JWT Auth (`Authorization: Bearer`), `bcryptjs` password hashing, RBAC, rate limiting, validasi webhook Midtrans, dan proteksi upload.
- `server/db.ts` — Database relasional SQLite (20+ tabel dengan foreign keys, indeks, dan transaksi atomik anti double-booking).
- `server/storage.ts` — Abstraksi penyimpanan media (MinIO / S3-compatible atau disk lokal `./uploads` yang aman).

## Menjalankan Secara Lokal

1. Salin konfigurasi environment:
   ```bash
   cp .env.example .env
   ```
2. Instal dependensi:
   ```bash
   npm install
   ```
3. Jalankan unit test logika booking & jadwal:
   ```bash
   npm test
   ```
4. Jalankan server pengembangan (port 3000):
   ```bash
   npm run dev
   ```

## Menjalankan dengan Docker & MinIO

```bash
docker compose up --build -d
```

- Aplikasi web & API tersedia di `http://localhost:3000`
- Konsol MinIO S3-compatible tersedia di `http://localhost:9001`
