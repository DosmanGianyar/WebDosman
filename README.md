# WebDosman

Website Resmi **SMA Negeri 1 Gianyar (DOSMAN) — Widya Wahana Bhakti**.

## Stack Teknologi
- **Framework:** Next.js 15 (App Router, TypeScript, Tailwind CSS)
- **Database & ORM:** Prisma 6 + MariaDB (`website_dosman`)
- **Admin CMS (`/admin`):** Manajemen Berita/Pengumuman, Galeri Kegiatan, Pengaturan Beranda & Popup, Upload Media, dan Newsletter
- **Infrastruktur Server:** Proxmox LXC `CT 115` (`website-dosman`), Ubuntu 24.04 LTS, Node.js 22 LTS, PM2, Nginx

## Menjalankan Secara Lokal
```powershell
npm install
npx prisma generate
npm run dev
```
> Jika `DATABASE_URL` belum dikonfigurasi di lokal, aplikasi otomatis menggunakan data fallback dari `src/data/wp-seed.json`. Untuk menggunakan MariaDB penuh, salin `.env.example` menjadi `.env`, sesuaikan kredensial, lalu jalankan `npx prisma db push` dan `node prisma/seed.mjs`.

## Catatan Media (`/uploads/`)
Folder `public/uploads/` tidak disertakan ke repositori Git karena berukuran besar (~384 MB). Di server production (`CT 115`), aset media disimpan terpisah di `/home/dosman/uploads/website-dosman` dan disajikan langsung oleh Nginx pada path `/uploads/`.
