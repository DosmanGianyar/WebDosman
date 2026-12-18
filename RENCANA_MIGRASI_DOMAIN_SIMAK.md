# Rencana Migrasi Subdomain SIMAK DOSMAN (`sims` -> `simak`) & Audit Sinkronisasi

Dokumen ini menjadi panduan eksekusi migrasi subdomain SIMAK DOSMAN dari `https://sims.sman1-gianyar.sch.id` ke `https://simak.sman1-gianyar.sch.id` tanpa downtime bagi pengguna web, aplikasi HP (Android/iOS), maupun proses sinkronisasi data ke Website DOSMAN.

---

## 1. Ringkasan Eksekutif & Strategi Transisi Aman

| Komponen | Kondisi Saat Ini | Target Baru | Catatan Transisi |
| :--- | :--- | :--- | :--- |
| Domain Utama SIMAK | `sims.sman1-gianyar.sch.id` | `simak.sman1-gianyar.sch.id` | IP Publik `36.93.15.146` (VM 100 / `192.168.50.253`) |
| Domain Lama (`sims`) | Aktif penuh | Tetap aktif paralel (Dual-Domain) | **Jangan dimatikan dulu** sebelum semua HP update |
| Nginx Vhost VM 100 | `/www/server/panel/vhost/nginx/36.93.15.146.conf` | Layani `sims` + `simak` dengan SSL valid | Saat ini tertulis typo `simak.sman1gianyar.sch.id` (tanpa tanda `-`) |
| Laravel `APP_URL` | `https://sims.sman1-gianyar.sch.id` | `https://simak.sman1-gianyar.sch.id` | `SESSION_DOMAIN=null`, PWA `manifest.json` sudah path relatif |
| Website DOSMAN `.env` | `SIMAK_API_BASE_URL=https://sims.sman1-gianyar.sch.id/api` | `SIMAK_API_BASE_URL=https://simak.sman1-gianyar.sch.id/api` | Wajib didahului update `/etc/hosts` CT 115 |
| Aplikasi HP Flutter | Hardcoded `sims.sman1-gianyar.sch.id` di 2 file Dart | Update ke `simak.sman1-gianyar.sch.id` | Ikut rilis Play Store / App Store berikutnya |

### Prinsip Utama: Dual-Domain (Zero Downtime)
Aplikasi Flutter (Android & iOS) yang sudah ter-install di HP siswa, guru, dan orang tua saat ini masih memanggil API ke `https://sims.sman1-gianyar.sch.id/api/v1`. Selain itu, QR Kartu Pelajar yang sudah dicetak/tersimpan sebelum migrasi juga mengarah ke URL `sims`.
Oleh karena itu, selama masa transisi:
1. **`simak.sman1-gianyar.sch.id`** diaktifkan sebagai domain resmi utama baru.
2. **`sims.sman1-gianyar.sch.id` tetap dibiarkan hidup berdampingan** untuk melayani `/api/*`, `/storage/*`, dan `/verifikasi/kartu-pelajar/*` (tidak boleh me-redirect endpoint `/api/*` agar request `POST`/`PUT` dari aplikasi HP versi lama tidak gagal).

---

## 2. Hasil Audit Proses Sinkronisasi (SIMAK <-> Website DOSMAN)

Berdasarkan pemeriksaan langsung pada kode sumber kedua proyek dan konfigurasi server VM 100 serta CT 115:

### 2.1 Temuan Krusial: `/etc/hosts` CT 115 & IP Whitelist VM 100
- Di **CT 115** (`192.168.50.249`, Website DOSMAN), file `/etc/hosts` saat ini hanya berisi:
  `192.168.50.253 sims.sman1-gianyar.sch.id`
- Di **VM 100** (`192.168.50.253`, SIMAK), file `/www/wwwroot/36.93.15.146/.env` membatasi pemanggil integrasi melalui:
  `WEB_DOSMAN_ALLOWED_IPS=192.168.50.249,127.0.0.1`
- **Risiko jika langsung mengganti domain tanpa update `/etc/hosts`:**
  Jika `simak.sman1-gianyar.sch.id` tidak dipetakan ke `192.168.50.253` di `/etc/hosts` CT 115, maka CT 115 akan me-resolve `simak.sman1-gianyar.sch.id` ke IP publik (`36.93.15.146`). Request keluar ke router MikroTik/IP publik dapat gagal (NAT hairpin) atau terbaca dari IP non-LAN sehingga **ditolak oleh filter `WEB_DOSMAN_ALLOWED_IPS`**.
- **Tindakan wajib:** Tambahkan `192.168.50.253 simak.sman1-gianyar.sch.id` di `/etc/hosts` CT 115 **sebelum** mengubah `SIMAK_API_BASE_URL` dan `APP_URL`.

### 2.2 Alur Arah 1: Website DOSMAN (CT 115) -> SIMAK (VM 100)
Seluruh modul integrasi di Website DOSMAN membaca **satu variabel lingkungan** `SIMAK_API_BASE_URL` via helper `buildSimakApiUrl()` di `src/lib/simak.ts`:
- Login akun SIMAK di portal Web (`/api/auth/login`)
- Sinkronisasi akun pengelola & siswa (`/api/sync/simak`)
- Sinkronisasi prestasi siswa (`/api/sync/simak-achievements`)
- Sinkronisasi profil guru & pegawai (`/api/sync/simak-staff`)
- Sinkronisasi daftar ekstrakurikuler (`/api/sync/simak-extracurriculars`)
- Sinkronisasi pengurus & pembina OSIS/MPK (`/api/sync/simak-student-org`)

**Cron Otomatis di CT 115:**
- `/home/dosman/sync-simak-cron.sh` (setiap 6 jam) -> memanggil `http://127.0.0.1:3000/api/sync/simak` dengan header `X-Sync-Secret`.
- `/home/dosman/scripts/sync-prestasi-hourly.sh` (setiap 1 jam) -> memanggil `http://127.0.0.1:3000/api/sync/simak-achievements` dengan header `X-Sync-Secret`.
- Kedua script cron memanggil `127.0.0.1:3000` (lokal CT 115) menggunakan nilai `SIMAK_API_KEY` / `WEB_DOSMAN_SYNC_SECRET` di `.env`, sehingga **tidak perlu diubah**.

**Unduhan Foto Otomatis (Prestasi, Staff, OSIS/MPK, Siswa):**
- Saat sinkronisasi berjalan, SIMAK mengirimkan URL `photo_url` menggunakan `APP_URL` Laravel (misalnya `https://simak.sman1-gianyar.sch.id/storage/...`).
- Website DOSMAN kemudian menjalankan `fetch(photo_url)` di server CT 115 (`downloadAndSaveAchievementPhoto`, `downloadAndSaveSimakStudentPhoto`, dll.) dan menyimpannya ke folder lokal `/uploads/...`.
- Karena `fetch` dilakukan Node.js lewat HTTPS, **sertifikat SSL untuk `simak.sman1-gianyar.sch.id` dan entri `/etc/hosts` CT 115 harus sudah valid terlebih dahulu** sebelum `APP_URL` di SIMAK diubah.

### 2.3 Alur Arah 2: SIMAK (VM 100) -> Website DOSMAN (CT 115)
- `App\Services\WebDosmanSyncNotifier` memicu sinkronisasi otomatis via `WEB_DOSMAN_SYNC_WEBHOOK_URL=https://sman1-gianyar.sch.id/api/sync/simak` menggunakan `WEB_DOSMAN_SYNC_WEBHOOK_SECRET` (fallback `WEB_DOSMAN_INTEGRATION_API_KEY`).
- Webhook ini mengarah ke domain Website DOSMAN (`sman1-gianyar.sch.id`), sehingga **tidak terdampak oleh pergantian subdomain SIMAK**.

### 2.4 Audit Database Website DOSMAN (CT 115)
Hasil pengecekan langsung di MariaDB Website DOSMAN terhadap 7 model utama (`Post`, `Page`, `GalleryItem`, `AppShortcut`, `StaffProfile`, `ExtracurricularItem`, dan `SiteSetting`):
- **Total URL `sims.sman1-gianyar.sch.id` tersimpan di database: `0`** (semua foto hasil sinkron telah tersimpan secara lokal di `/uploads/...`).
- Tidak diperlukan migrasi atau find-replace isi database Website DOSMAN.

---

## 3. Checklist Langkah Eksekusi (Berurutan)

### Fase 1 — DNS (Zone Editor cPanel `sman1-gianyar.sch.id`)
- [ ] Tambahkan **A-Record baru**:
  - **Name:** `simak.sman1-gianyar.sch.id.`
  - **Type:** `A`
  - **Record / IP:** `36.93.15.146`
  - **TTL:** `14400` (atau default)
- [ ] **Jangan hapus** A-Record `sims.sman1-gianyar.sch.id` selama masa transisi.
- [ ] Pastikan propagasi DNS publik untuk `simak.sman1-gianyar.sch.id` sudah mengarah ke `36.93.15.146`.

### Fase 2 — Web Server Nginx & SSL Multi-Domain di VM 100 (`100.73.61.126`)
- [ ] Backup konfigurasi Nginx aktif: `/www/server/panel/vhost/nginx/36.93.15.146.conf`.
- [ ] Pastikan `server_name` mencakup **keduanya**: `sims.sman1-gianyar.sch.id` dan `simak.sman1-gianyar.sch.id` (perbaiki/gantikan typo lama `simak.sman1gianyar.sch.id` jika tidak dipakai, atau biarkan keduanya selama migrasi).
- [ ] Terbitkan sertifikat SSL Let's Encrypt yang valid untuk `simak.sman1-gianyar.sch.id` dan `sims.sman1-gianyar.sch.id` (bisa dalam satu SAN certificate multi-domain atau dua server block/vhost terpisah menuju root `/www/wwwroot/36.93.15.146/public`).
- [ ] *(Opsional jika ingin mengarahkan pengguna browser lama)*: Jika memasang redirect HTTP 301/302 dari `sims` -> `simak`, **kecualikan** path `/api/`, `/storage/`, `/sanctum/`, dan `/verifikasi/kartu-pelajar/` agar aplikasi HP versi lama dan kartu pelajar lama tidak gagal.
- [ ] Jalankan `nginx -t && nginx -s reload` dan pastikan `https://simak.sman1-gianyar.sch.id/login` merespons HTTPS valid (`200`).

### Fase 3 — Konfigurasi Jaringan Internal & `.env` (Ikuti Urutan Ini!)
1. **CT 115 (`/etc/hosts`):**
   - [ ] Tambahkan baris `192.168.50.253 simak.sman1-gianyar.sch.id` (tetap pertahankan `192.168.50.253 sims.sman1-gianyar.sch.id`).
   - [ ] Uji koneksi dari dalam CT 115:
     `curl -I https://simak.sman1-gianyar.sch.id/login` -> harus berhasil tanpa error sertifikat SSL dan menghasilkan `HTTP/2 200` atau `HTTP/1.1 200`.
2. **VM 100 (`/www/wwwroot/36.93.15.146/.env`):**
   - [ ] Ubah `APP_URL=https://simak.sman1-gianyar.sch.id`.
   - [ ] Pastikan `SESSION_DOMAIN=null` (supaya sesi browser di `sims` maupun `simak` tidak bentrok) dan `WEB_DOSMAN_ALLOWED_IPS` tetap memuat `192.168.50.249,127.0.0.1`.
   - [ ] Jalankan `sudo -u www php artisan optimize:clear` di `/www/wwwroot/36.93.15.146`.
3. **CT 115 (`/home/dosman/apps/website-dosman/.env`):**
   - [ ] Ubah `SIMAK_API_BASE_URL=https://simak.sman1-gianyar.sch.id/api`.
   - [ ] Restart aplikasi web: `pm2 restart website-dosman --update-env`.

### Fase 4 — Update Kode Tautan di Website DOSMAN & Aplikasi Mobile

**A. Website DOSMAN (langsung di-deploy bersamaan):**
- [ ] `src/components/SiteFooter.tsx` (baris 155): ubah `https://sims.sman1-gianyar.sch.id/` -> `https://simak.sman1-gianyar.sch.id/`.
- [ ] `src/components/StudentContentSopBanner.tsx` (baris 47 & 52): ubah link dan teks `sims.sman1-gianyar.sch.id` -> `simak.sman1-gianyar.sch.id`.
- [ ] Build lokal (`npm.cmd run build`), commit, push ke `main`, pull & rebuild di CT 115.

**B. Aplikasi Mobile SIMAK Flutter (di-update saat rilis Play Store / App Store berikutnya):**
- [ ] `mobile/lib/config/app_config.dart` (baris 3): ubah `baseUrl` menjadi `'https://simak.sman1-gianyar.sch.id/api/v1'`.
- [ ] `mobile/lib/models/user.dart` (`_normalizeUrl`, baris 407–413): pertahankan konversi IP/localhost menjadi `https://simak.sman1-gianyar.sch.id` (dan bila perlu normalisasi `sims.sman1-gianyar.sch.id` -> `simak.sman1-gianyar.sch.id` saat aplikasi baru mengambil foto).
- [ ] Naikkan versi aplikasi di `mobile/pubspec.yaml` dan sinkronkan `latest_mobile_version` sesuai `AGENTS.md` SIMAK DOSMAN saat hendak merilis AAB / iOS build.

---

## 4. Checklist Verifikasi Pasca-Migrasi

| No | Pengujian | Target Hasil |
| :--- | :--- | :--- |
| 1 | Akses `https://simak.sman1-gianyar.sch.id/login` via browser | SSL valid (gembok aman) & halaman login SIMAK tampil |
| 2 | Akses `https://sims.sman1-gianyar.sch.id/api/v1/app/version` | Tetap mengembalikan JSON `200` (aplikasi HP lama tetap jalan) |
| 3 | Login akun SIMAK di `https://sman1-gianyar.sch.id/login` | Berhasil masuk ke portal admin/pembina/siswa Website DOSMAN |
| 4 | Jalankan `/home/dosman/sync-simak-cron.sh` di CT 115 | `HTTP:200`, tidak ada error SSL atau `403 IP blocked` |
| 5 | Jalankan `/home/dosman/scripts/sync-prestasi-hourly.sh` di CT 115 | Log berhasil menarik data & mengunduh foto dari `simak.sman1-gianyar.sch.id` |
| 6 | Uji tombol **Sinkron SIMAK** di dashboard Admin Website DOSMAN | Sinkron akun, prestasi, staff, ekstra, dan OSIS/MPK sukses |
| 7 | Uji ubah password/identitas di SIMAK (webhook -> Website DOSMAN) | Log SIMAK tidak mencatat warning gagal menghubungi webhook |
| 8 | Klik tautan SIMAK di Footer & SOP Siswa Website DOSMAN | Mengarah ke `https://simak.sman1-gianyar.sch.id/` |

---

## 5. Kapan Domain Lama (`sims`) Boleh Dimatikan & Rencana Rollback

### Kriteria Pensiun Domain `sims.sman1-gianyar.sch.id`
- Domain `sims` baru aman dialihkan penuh (301 redirect seluruhnya atau dihapus dari Nginx/DNS) setelah **aplikasi mobile versi baru dirilis ke Play Store & App Store** DAN fitur `force_update` sudah memastikan hampir seluruh siswa/guru memakai versi terbaru (minimal 2–4 minggu setelah rilis atau setelah cek log akses Nginx `/api/` pada vhost `sims` mendekati nol).

### Rencana Rollback Cepat (< 2 Menit)
Jika terjadi gangguan sinkronisasi atau HTTPS segera setelah Fase 3:
1. Di **CT 115**: kembalikan `SIMAK_API_BASE_URL=https://sims.sman1-gianyar.sch.id/api` di `.env`, lalu `pm2 restart website-dosman --update-env`.
2. Di **VM 100**: kembalikan `APP_URL=https://sims.sman1-gianyar.sch.id` di `.env`, lalu `sudo -u www php artisan optimize:clear`.
3. Karena domain `sims.sman1-gianyar.sch.id` tetap aktif dan kode backend tidak dirombak, seluruh sistem langsung pulih seketika tanpa perlu restore database.
