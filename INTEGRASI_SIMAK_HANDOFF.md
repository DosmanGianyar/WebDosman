# HANDOFF INTEGRASI OTOMATIS: SIMAK DOSMAN ↔ WEBSITE DOSMAN

> **Tujuan Dokumen:** Menjadi panduan tunggal (*self-contained handoff*) bagi AI Agent maupun Tim IT SMAN 1 Gianyar untuk menyelesaikan integrasi penuh antara **SIMAK DOSMAN** (`sims`) dan **Website DOSMAN** (`WEB DOSMAN`), termasuk dukungan **Ketua OSIS**, **Pengelola Kegiatan OSIS**, **Ketua & Pengelola Ekstrakurikuler**, serta **Guru Pembina**, tanpa kehilangan konteks dan tanpa merusak sistem produksi yang sedang berjalan.

---

## 1. Ringkasan Kondisi Saat Ini (Hasil Audit 9 Desember 2026)

1. **Website DOSMAN (`CT 115`) sudah live** melayani publik di `http://36.93.15.146:8115`, dengan CMS admin, editor visual TipTap, moderasi guru–siswa (`pending` → `published` / `rejected`), struktur organisasi dinamis, dan UI tombol **Sinkron dari SIMAK** (`0fbfad1` di GitHub).
2. **Integrasi SIMAK ↔ Website DOSMAN di server produksi BELUM terhubung** karena:
   - Kode API integrasi di repositori `sims` baru ada di laptop lokal (`aa169ce`, `6c36852`, `c46b727`) dan **belum di-push/deploy ke server SIMAK** (server SIMAK masih di `50d562a`).
   - Terdapat **1 bug kritis di `sims`** (penghapusan tak sengaja middleware `force.password.change` pada commit `6c36852`) serta **beberapa bug multi-ekskul/multi-unit** pada kode sinkronisasi dan login di `WEB DOSMAN`.
   - Unit **OSIS** (Ketua OSIS & Pengelola Kegiatan OSIS) **belum ada** di data `extracurriculars` SIMAK maupun alur sinkronisasinya.
   - Server `CT 115` masih di `f5a6fc1` (tertinggal dari `0fbfad1` di GitHub), belum menjalankan `npx prisma db push`, belum memiliki `SIMAK_API_BASE_URL` / `SIMAK_API_KEY` di `.env`, dan belum diarahkan ke IP LAN internal server SIMAK.

---

## 2. Peta Infrastruktur, Akses Server & Alat Kerja

> [!CAUTION]
> **Aturan Keamanan Ketat:**
> - **JANGAN PERNAH** menuliskan password SSH, sudo, database, API key, token, atau data pribadi (NISN/NIP/No. HP/Email pribadi) di dalam file Git/Markdown maupun output chat.
> - Kredensial server hanya dibaca dari environment variable lokal (mis. `$env:DOSMAN_SSH_PW`), file `.env` / `.env.db` di server, atau panduan internal lokal (`catatan.md` & `C:\Users\dosman\Projects\sims\CLAUDE.md`).

### A. Peta Node & Repository

| Komponen | Lokasi Lokal (Windows) | Lokasi Server Production | Akses / Jaringan |
| :--- | :--- | :--- | :--- |
| **Website DOSMAN** (Next.js 15 + Prisma + MariaDB) | `C:\Users\dosman\Projects\WEB DOSMAN` | **CT 115 (`website-dosman`)**: `/home/dosman/apps/website-dosman` | SSH LAN/Subnet: `dosman@192.168.50.249` port `22` (**key `~/.ssh/id_ed25519` sudah terpasang, passwordless**). Publik: `http://36.93.15.146:8115` |
| **Upload Media Web DOSMAN** | `public/uploads` (gitignored) | `/home/dosman/uploads/website-dosman` (terpisah dari build) | Dilayani Nginx CT 115 pada `/uploads/` |
| **Database Website DOSMAN** | Fallback `.local-cms-store.json` (jika `.env` tanpa `DATABASE_URL`) | MariaDB localhost CT 115, DB `website_dosman` | Kredensial di `/home/dosman/apps/website-dosman/.env` & `/home/dosman/.env.db` |
| **SIMAK DOSMAN** (Laravel 12 + Filament + MySQL) | `C:\Users\dosman\Projects\sims` | **VM 100 (`webdosman`)**: `/www/wwwroot/36.93.15.146` (owner `www:www`) | Tailscale: `dosman@100.73.61.126` (`plink` hostkey `SHA256:D9SSqp9hA50fNvSPW5yZZJQ6oGEjF3OEC/ScLc5HSlU`). LAN: `192.168.50.253` |
| **Database SIMAK Asli** | — (catatan: `database/database.sqlite` hanya file lama/uji!) | MySQL localhost VM 100 (`127.0.0.1:3306`), DB **`sims_db`** | Kredensial di `/www/wwwroot/36.93.15.146/.env` (hanya terbaca oleh user `www` / `root` via `sudo`) |
| **Host Proxmox VE** | — | Host fisik semua VM/CT | Tailscale: `root@100.102.109.39` (`plink` hostkey `SHA256:kPS2jMSf03prCr465f77J2cRjNq/1Fbyaz24ULf+vN4`) |

### B. Alat Kerja & Catatan Penting PowerShell Windows

- **Shell Windows:** PowerShell 5.1 (`;` alih-alih `&&`, gunakan `npm.cmd` / `npx.cmd` karena ExecutionPolicy memblokir `.ps1`).
- **Akses CT 115 langsung (dari PC ini):**
  ```powershell
  ssh dosman@192.168.50.249 "<perintah_linux>"
  ```
- **Akses CT 115 lewat Proxmox (jika butuh akses `root` / `pct push`):**
  ```powershell
  plink -batch -hostkey "SHA256:kPS2jMSf03prCr465f77J2cRjNq/1Fbyaz24ULf+vN4" -pw $env:DOSMAN_SSH_PW root@100.102.109.39 "pct exec 115 -- <perintah>"
  ```
- **Akses VM 100 (SIMAK):**
  ```powershell
  plink -batch -hostkey "SHA256:D9SSqp9hA50fNvSPW5yZZJQ6oGEjF3OEC/ScLc5HSlU" -pw $env:DOSMAN_SSH_PW dosman@100.73.61.126 "<perintah>"
  ```
- **Peringatan Piping PowerShell ke `plink`:** PowerShell mengirim **UTF-8 BOM** saat memakai `@' ... '@ | plink ...`, yang merusak baris pertama script bash (`bash: line 1: \ufeff...: command not found`). **Selalu encode script menjadi Base64 ASCII/UTF8 tanpa BOM terlebih dahulu** atau kirim file lewat `pscp` lalu jalankan di remote.
- **Catatan Tailscale CT 115 (Opsional untuk PC luar LAN):** `tailscaled` di CT 115 masih berstatus `NeedsLogin`. Untuk mengaktifkan IP Tailscale dedicated di CT 115, buka tautan autentikasi dari `pct exec 115 -- tailscale up` di browser.
- **GitHub Push:** Jika agen berjalan non-interaktif dan `git-credential-manager` butuh dialog browser, jalankan `git push origin main` langsung di terminal interaktif pengguna. Di CT 115 tetap sinkron via `/home/dosman/deploy.sh` atau `git bundle`.

---

## 3. Data Aktual Database SIMAK (`sims_db` di VM 100)

Verifikasi langsung dengan `sudo php` terhadap MySQL `sims_db` pada 9 Desember 2026 menunjukkan data nyata sebagai berikut (catatan: pengecekan awal pada `rencana_integrasi_web_dosman.md` keliru membaca `database.sqlite` berisi 4 user karena `php` tanpa `sudo` gagal membaca `/www/wwwroot/36.93.15.146/.env`):

- **`users`:** `1.694` akun (`siswa=1219`, `guru=72`, `orangtua=365`, `pegawai=29`, `piket=1`, `admin=1`, ditambah 7 akun admin spesialis: `admin_humas`, `admin_kesiswaan`, `admin_kurikulum`, `admin_perpustakaan`, `admin_prestasi`, `admin_reset_password`, `admin_sarpras`).
- **`extracurriculars`:** `47` ekstrakurikuler aktif (antara lain `Teater Genta Malini`, `Sispala Bhuana Malini`, `Journalist Malini Dosman`, `Paskibra Dosman`, `DREAM (Dosman Photographer Team)`, `Pramuka DOSMAN`, `Palang Merah Remaja (PMR) Wira`, dll.). **Belum ada entri `OSIS`.**
- **`extracurricular_teachers`:** `74` relasi guru pembina.
- **`extracurricular_members`:** `1.180` baris (`active=1110`, `inactive=67`, `pending_join=2`, `pending_leave=1`), **semuanya saat ini `role='member'`**.
- **`extracurricular_students`:** `1.009` baris pivot pengurus & anggota, sudah berisi **`ketua=36`**, **`wakil_ketua=7`**, dan `anggota=966`.
- **`school_classes`:** `NO` (nama tabel kelas tidak memakai `school_classes` di `sims_db`; cek nama tabel sebenarnya di Model `SchoolClass.php` jika diperlukan).
- **Konektivitas jaringan CT 115 → VM 100:**
  - `https://sims.sman1-gianyar.sch.id` dari dalam CT 115 gagal (`000`) karena hairpin/NAT.
  - `https://192.168.50.253/` dengan header `Host: sims.sman1-gianyar.sch.id` merespons **`302 OK`** lewat kabel LAN virtual Proxmox (`192.168.50.249` → `192.168.50.253`). Port MySQL `3306` di VM 100 **tertutup** dari luar (`MYSQL_CLOSED`).

---

## 4. Daftar Lengkap Masalah & Bug yang Ditemukan

### A. Temuan pada Sisi SIMAK (`C:\Users\dosman\Projects\sims`)

1. **[KRITIS — WAJIB DIPERBAIKI SEBELUM DEPLOY] Hilangnya alias middleware `force.password.change`**
   - File: `bootstrap/app.php` (commit lokal `6c36852`).
   - Saat menambahkan `'integration.key' => \App\Http\Middleware\IntegrationApiKey::class,`, baris `'force.password.change' => \App\Http\Middleware\ForcePasswordChange::class,` terhapus.
   - Dampak jika di-deploy tanpa perbaikan: semua route SIMAK yang memakai middleware `force.password.change` akan *error* (`BindingResolutionException`).

2. **Kode integrasi SIMAK belum di-push & belum terpasang di server VM 100**
   - Server `/www/wwwroot/36.93.15.146` masih berada di commit `50d562a`, sedangkan kode integrasi berada di laptop pada commit `aa169ce`, `6c36852`, dan `c46b727`.
   - File penting yang belum ada di server: `WebDosmanIntegrationController.php`, `IntegrationApiKey.php`, `config/integrations.php`, migrasi `can_manage_content`, dan pembaharuan `MembersRelationManager.php`.

3. **Ketidaksinkronan dua tabel pengurus (`extracurricular_students` vs `extracurricular_members`)**
   - Di produksi `sims_db`, seluruh `36 ketua` dan `7 wakil_ketua` tersimpan di **`extracurricular_students`**, sedangkan `extracurricular_members` berisi `role='member'`.
   - Saat ini:
     - `MembersRelationManager.php` hanya mengelola `extracurricular_members` (dan tidak menampilkan/mengelola baris yang hanya ada di `extracurricular_students`).
     - Di `WebDosmanIntegrationController::extracurricularManagers()`:
       - Jika seorang siswa ada di **kedua tabel** (`extracurricular_members` sebagai `'member'`, dan `extracurricular_students` sebagai `'ketua'`), query `extracurricular_members` tidak akan mengambilnya (jika `can_manage_content` masih false), lalu loop `extracurricular_students` mengambilnya jika `role === 'ketua'`. Namun jika siswa diangkat sebagai `pengelola_konten` hanya di salah satu tabel, bisa terjadi ketidaksinkronan.
       - Jabatan **`wakil_ketua`** (ada 7 siswa di `sims_db`) belum otomatis dianggap `pengelola_konten` kecuali dicentang manual.
       - Method `managedExtracurriculars(User $user)` (baris 194–235, dipakai oleh `verifyLogin`) **hanya membaca `extracurricular_members` dan TIDAK membaca `extracurricular_students` sama sekali**! Akibatnya **36 ketua ekskul yang hanya tercatat di `extracurricular_students` akan mendapat `extracurriculars: []` saat login!**

4. **Belum ada entitas OSIS (Ketua OSIS & Pengelola Kegiatan OSIS) di SIMAK**
   - Di antara 47 ekskul aktif di `sims_db`, belum ada `OSIS` / `OSIS DOSMAN`.
   - Diperlukan entri organisasi `OSIS` resmi di SIMAK (disarankan ditandai kategori/kolom `type = 'organisasi' | 'ekstrakurikuler'` atau entri resmi bernama **`OSIS`**) agar Admin SIMAK / Kesiswaan bisa memilih **Ketua OSIS**, **Pengelola Kegiatan OSIS**, dan **Pembina OSIS** dari antarmuka SIMAK yang familiar.

5. **Role admin/pembina & login `verifyLogin` terlalu sempit**
   - Di `WebDosmanIntegrationController::verifyLogin`:
     - Baris 36 hanya mengizinkan `['siswa', 'pengelola', 'guru', 'pegawai']`. Admin Kesiswaan / Admin Humas SIMAK (`admin_kesiswaan`, `admin_humas`, dll.) yang ingin ditugaskan sebagai pembina/moderator tidak akan lolos, dan guru/pegawai yang **tidak** membina ekstra apa pun tetapi mencoba login sebagai `externalSource=simak` tetap dapat `valid: true` dengan `extracurriculars: []`.
     - Baris 27 pencocokan `nip` harus menoleransi format NIP dengan atau tanpa spasi (`User::setNipAttribute` menghapus spasi di `sims`, sedangkan input pengguna kadang memakai spasi).
   - Selain itu, tidak ada mekanisme *auto-push / webhook* opsional saat admin SIMAK mengubah ketua/pengelola konten (lihat bagian Otomatisasi).

---

### B. Temuan pada Sisi Website DOSMAN (`C:\Users\dosman\Projects\WEB DOSMAN`)

1. **Bug Multi-Unit pada `src/lib/auth.ts`, `api/posts/route.ts`, dan `api/gallery/route.ts`**
   - Saat login (`src/app/api/auth/login/route.ts` baris 115), Web DOSMAN menggabungkan semua unit milik pengguna dengan koma: `extras.map((e) => e.name).filter(Boolean).join(', ')` (mis. `"OSIS, Pramuka DOSMAN"`).
   - **Tetapi** `canManageUnit()` di `src/lib/auth.ts` (baris 91–97) dan `POST /api/gallery/route.ts` (baris 54) membandingkan string **persis sama (`===`)**, bukan memecah berdasarkan koma!
   - **Dampak:** Jika seorang siswa menjadi Ketua OSIS sekaligus Pengelola/Ketua salah satu ekskul (atau Pembina membina >1 unit), ia **selalu ditolak `HTTP 403`** saat mencoba upload galeri atau mengedit kiriman unitnya sendiri.
   - Juga pada `POST /api/posts/route.ts` baris 75, `unit` diisi langsung `admin.unit` utuh, bukan unit spesifik yang dipilih siswa dari daftar unit miliknya.

2. **Bug Overwrite Unit pada `src/app/api/sync/simak/route.ts`**
   - Di `POST /api/sync/simak` (baris 147–154 & 238–279): jika 1 guru membina 2 ekskul (di `sims_db` ada 74 pembina untuk 47 ekskul, artinya banyak guru membina >1 ekstra) atau 1 siswa mengelola OSIS + 1 ekstra, `managers` Map dan loop Prisma **menimpa `user.unit`** berkali-kali dengan unit terakhir alih-alih menggabungkannya dengan rapi (`"Unit A, Unit B"`), serta menghitung `updated++` lebih dari sekali untuk 1 orang.

3. **Login pembina menggunakan email / auto-provisioning langsung dari SIMAK**
   - Di `api/sync/simak/route.ts`, `username` guru diisi `nip || email`. Jika guru punya NIP dan disinkronkan sebagai `NIP`, lalu mencoba login di Web DOSMAN memakai **email SIMAK-nya** (atau jika ada ketua/pengelola baru di SIMAK yang belum sempat disinkron manual oleh Superadmin), query awal di `api/auth/login/route.ts` baris 34 (`findUnique({ where: { username } })`) langsung gagal **`401`** sebelum sempat bertanya ke SIMAK!

4. **Dropdown Album di `AdminDashboardClient.tsx` masih hardcoded (tidak sinkron dengan 47 nama ekstra SIMAK)**
   - Di `src/components/AdminDashboardClient.tsx` baris 62 (`DEFAULT_EKSKUL_OPTIONS`) dan baris 1157 (`<select value={galAlbum}>`), pilihannya hanya 8 nama statis (`OSIS`, `Jurnalistik`, `TGM`, `SISPALA`, `Paskibra`, `PRISMA`, `Kegiatan Sekolah`, `Prestasi`), padahal di SIMAK namanya adalah `Teater Genta Malini`, `Sispala Bhuana Malini`, `Journalist Malini Dosman`, `Paskibra Dosman`, dll.
   - Untuk akun `kontributor_siswa`, dropdown Ekskul/Album pada tab **Galeri Dokumentasi** dan pilihan Unit pada tab **Berita & Artikel** harus otomatis menampilkan unit milik siswa yang sedang login agar tidak memicu penolakan `403`.

5. **Normalisasi `SIMAK_API_BASE_URL`**
   - `sync/simak/route.ts` (baris 85) dan `auth/login/route.ts` (baris 74) memanggil `${baseUrl}/v1/integration/web-dosman/...`. Artinya `SIMAK_API_BASE_URL` **wajib** berakhiran `/api` (`https://sims.sman1-gianyar.sch.id/api`). Sebaiknya buat helper normalisasi di Web DOSMAN agar baik `https://sims.sman1-gianyar.sch.id` maupun `https://sims.sman1-gianyar.sch.id/api` otomatis membentuk `/api/v1/integration/web-dosman/...`.

6. **Sinkronisasi CT 115 & Lingkungan Production**
   - CT 115 saat ini di `f5a6fc1` (behind `0fbfad1`), `M package-lock.json` ada di working tree, `npx prisma db push` belum dijalankan untuk tabel `SyncLog` & kolom `AdminUser.externalSource` / `Post.unit` / `GalleryItem.unit`, `/etc/hosts` CT 115 belum memetakan `192.168.50.253 sims.sman1-gianyar.sch.id`, dan `.env` CT 115 belum memiliki `SIMAK_API_BASE_URL` & `SIMAK_API_KEY`.

---

## 5. Rencana Pengerjaan Bertahap & Checklist Verifikasi

> Kerjakan **berurutan dari Tahap 1 hingga Tahap 5**. Jangan melewati verifikasi di setiap tahap.

### Tahap 1 — Perbaikan & Penambahan Fitur di Sisi SIMAK (`C:\Users\dosman\Projects\sims`) **[SELESAI — Terverifikasi PHPUnit]**

1. **Pulihkan Middleware di `bootstrap/app.php`:** `[SELESAI]`
   - `'force.password.change' => \App\Http\Middleware\ForcePasswordChange::class,` sudah dipulihkan berdampingan dengan `'integration.key'`.
2. **Dukung OSIS (Ketua OSIS & Pengelola Kegiatan OSIS):** `[SELESAI]`
   - Migrasi idempoten `2026_12_09_000002_ensure_osis_extracurricular_exists.php` menambahkan `unit_type` (`ekstrakurikuler` / `organisasi`) dan memastikan entri **`OSIS`** aktif.
   - `ExtracurricularResource.php` & `MembersRelationManager.php` mendukung jenis unit `Organisasi (OSIS)` serta tombol **`Tambah Anggota / Pengurus`** langsung dari admin SIMAK (sinkron ke `extracurricular_members` & `extracurricular_students`).
3. **Perbaiki `WebDosmanIntegrationController.php`:** `[SELESAI]`
   - `extracurricularManagers()` dan `managedExtracurriculars()` membaca gabungan `extracurricular_members`, `extracurricular_students`, dan `teachers`/`pembina_id`, mengirim `unit_type`, serta menghapus N+1 query.
   - `verifyLogin()` menormalisasi spasi NIP/NISN, menoleransi email case-insensitive, mengizinkan `admin_kesiswaan`/`admin_humas`, dan menolak `HTTP 403` jika akun tidak mengelola unit aktif apa pun.
4. **Uji Unit SIMAK:** `[SELESAI]` — `WebDosmanIntegrationSecurityTest` lulus `5 tests, 83 assertions`.
*(Catatan: Webhook realtime opsional ditunda untuk tahap penyempurnaan berikutnya setelah sinkron manual & login otomatis berjalan di produksi.)*

---

### Tahap 2 — Perbaikan Integrasi di Sisi Website DOSMAN (`C:\Users\dosman\Projects\WEB DOSMAN`) **[SELESAI — Terverifikasi `tsc` & `next build`]**

1. **Helper URL SIMAK & Multi-Unit (`src/lib/simak.ts` + `src/lib/auth.ts`):** `[SELESAI]`
   - `buildSimakApiUrl()` menormalkan `SIMAK_API_BASE_URL` (dengan atau tanpa `/api`).
   - `parseUnits()`, `formatUnits()`, dan `canManageUnit()` mendukung akun pemegang >1 unit (mis. `"OSIS, Pramuka DOSMAN"`).
2. **Perbaiki `POST /api/sync/simak` (`src/app/api/sync/simak/route.ts`):** `[SELESAI]`
   - Menggabungkan unit per `external_id` unik, menjaga prioritas role tertinggi (`pembina` → `admin_guru`), serta mendukung `X-Sync-Secret` opsional untuk cron/internal sync.
3. **Perbaiki Login Otomatis SIMAK (`src/app/api/auth/login/route.ts`):** `[SELESAI]`
   - Mendukung *auto-provisioning* saat login pertama maupun login pembina via email/NIP sebelum tombol sinkron ditekan, serta menonaktifkan akun SIMAK lokal otomatis jika hak dicabut (`403`).
4. **Perbaiki Form & API Konten Kontributor (`AdminDashboardClient.tsx`, `api/posts/*`, `api/gallery/route.ts`):** `[SELESAI]`
   - Kontributor siswa dapat memilih unit saat membuat berita bila mengelola >1 unit, dropdown Galeri siswa memakai unit SIMAK miliknya, dan `GalleryEditModal` memakai daftar unit dinamis.
5. **Verifikasi Build Lokal:** `[SELESAI]` — `npx.cmd tsc --noEmit` & `npm.cmd run build` (`14/14` halaman statis) lulus tanpa error.

---

### Tahap 3 — Backup & Deployment ke Dua Server Produksi (VM 100 & CT 115)

1. **Backup Database Sebelum Migrasi (WAJIB):**
   - **Di VM 100 (`100.73.61.126`):** `mysqldump` `sims_db` ke `/tmp/backup_sims_db_<tanggal>.sql.gz` (atau backup via `sudo` sebelum `php artisan migrate`).
   - **Di CT 115 (`192.168.50.249`):** `mysqldump` `website_dosman` ke `/home/dosman/backup_website_dosman_<tanggal>.sql.gz` sebelum `npx prisma db push`.
2. **Deploy SIMAK ke VM 100 (`100.73.61.126`):**
   - Push repositori `sims` ke GitHub lalu `git pull` di `/www/wwwroot/36.93.15.146`.
   - Tambahkan ke `/www/wwwroot/36.93.15.146/.env` (generate secret acak 64 hex karakter untuk `WEB_DOSMAN_INTEGRATION_API_KEY`):
     ```dotenv
     WEB_DOSMAN_INTEGRATION_API_KEY=<generate-random-hex-64>
     WEB_DOSMAN_ALLOWED_IPS=192.168.50.249,127.0.0.1
     ```
   - Jalankan `php artisan migrate --force`, buat/pastikan unit `OSIS` ada di `extracurriculars`, dan jalankan `php artisan optimize:clear`.
3. **Konfigurasi Jaringan Internal & Deploy CT 115 (`192.168.50.249`):**
   - Tambahkan pemetaan DNS internal di `/etc/hosts` CT 115 (melalui Proxmox `pct exec 115`):
     ```text
     192.168.50.253 sims.sman1-gianyar.sch.id
     ```
     Lalu verifikasi dari dalam CT 115: `curl -I https://sims.sman1-gianyar.sch.id/api/v1/integration/web-dosman/extracurricular-managers` mengembalikan HTTP `401` (bukan `000`, membuktikan SSL + routing LAN CT 115 → VM 100 bekerja).
   - Rapikan working tree CT 115 (`/home/dosman/apps/website-dosman`: reset jika hanya `package-lock.json` yang kotor atau sesuaikan dengan commit terbaru), `git pull --ff-only origin main`.
   - Tambahkan ke `/home/dosman/apps/website-dosman/.env` dengan nilai key yang sama persis:
     ```dotenv
     SIMAK_API_BASE_URL=https://sims.sman1-gianyar.sch.id/api
     SIMAK_API_KEY=<key-yang-sama-dengan-SIMAK>
     ```
   - Jalankan `npm install`, `npx prisma generate`, `npx prisma db push`, `npm run build`, `pm2 reload website-dosman`, dan `pm2 save`.
4. **Aktifkan Auto-Sync Berkala di CT 115 (Opsional / Pengaman Tambahan):**
   - Tambahkan cron job di user `dosman` pada CT 115 (mis. setiap 6 jam atau pukul `05:00` WITA) memanggil helper sync internal (atau script Node yang langsung memanggil `SIMAK_API_BASE_URL` dan mengupdate `website_dosman`), sehingga walaupun ada perubahan kepengurusan tanpa ada yang mengklik tombol admin atau login, data akun tetap sinkron setiap hari.

---

### Tahap 4 — Pengujian End-to-End dengan Data Nyata (Pilot → Semua Ekstra & OSIS)

Lakukan uji berikut secara berurutan pada server produksi setelah deployment:

1. **Test Penunjukan di SIMAK:**
   - Masuk panel admin SIMAK, buka data **OSIS** dan 1 ekstrakurikuler (mis. **Journalist Malini Dosman** atau **Teater Genta Malini**).
   - Tetapkan 1 siswa sebagai **Ketua**, 1 siswa lain sebagai **Pengelola Konten**, dan pastikan 1 guru terpasang sebagai **Pembina**.
2. **Test Sinkronisasi di Admin Web DOSMAN (`http://36.93.15.146:8115/admin`):**
   - Login sebagai Superadmin (`admin`).
   - Buka tab **Akun Pengelola & Siswa**, klik **Sinkron dari SIMAK**.
   - Pastikan ringkasan menampilkan jumlah `created` / `updated`, tabel `SyncLog` tercatat sukses, dan akun **Ketua OSIS**, **Pengelola OSIS**, **Ketua/Pengelola Ekstra**, serta **Pembina** muncul beserta badge unit dan label sumber `SIMAK`.
3. **Test Login Terintegrasi & Isolasi Hak:**
   - Login **Ketua OSIS** / **Pengelola Ekstra** memakai **NISN + password SIMAK**:
     - Verifikasi hanya bisa mengajukan berita/foto berstatus **`Menunggu Guru`** pada unit miliknya sendiri (dan bisa memilih unit jika memegang >1 unit).
     - Verifikasi penolakan (`403`) jika mencoba mengirim ke unit lain.
   - Ubah password salah satu akun di SIMAK (atau uji dengan password salah): verifikasi login baru langsung memakai password SIMAK terbaru.
   - Uji **Admin Guru / Pembina** login menggunakan **NIP atau Email SIMAK + password SIMAK**, lalu menyetujui/menolak kiriman siswa di tab **Antrean Persetujuan** dan memastikan berita/foto yang disetujui muncul di beranda/galeri publik.
4. **Test Pencabutan Hak:**
   - Cabut status ketua/pengelola pada siswa uji di SIMAK, jalankan **Sinkron dari SIMAK** (atau coba login langsung), verifikasi akun dinonaktifkan (`isActive = false`), login ditolak (`403`), **tetapi arsip berita/foto yang pernah tayang tetap utuh**.

---

## 6. Referensi File Kunci di Kedua Repository

- **Website DOSMAN (`C:\Users\dosman\Projects\WEB DOSMAN`):**
  - Rencana & histori fase sebelumnya: `rencana_integrasi_web_dosman.md`
  - Panduan server CT 115: `catatan.md`
  - Skema Prisma MariaDB: `prisma/schema.prisma`
  - Auth & cek unit: `src/lib/auth.ts`, `src/app/api/auth/login/route.ts`
  - Endpoint sinkronisasi SIMAK: `src/app/api/sync/simak/route.ts`
  - Endpoint konten & moderasi: `src/app/api/posts/route.ts`, `src/app/api/posts/[id]/route.ts`, `src/app/api/gallery/route.ts`, `src/app/api/gallery/[id]/route.ts`
  - Dashboard admin & UI sinkron: `src/components/AdminDashboardClient.tsx`, `src/app/admin/page.tsx`

- **SIMAK DOSMAN (`C:\Users\dosman\Projects\sims`):**
  - Panduan server VM 100 & aturan proyek: `CLAUDE.md`
  - Controller & middleware integrasi: `app/Http/Controllers/Api/WebDosmanIntegrationController.php`, `app/Http/Middleware/IntegrationApiKey.php`, `config/integrations.php`, `bootstrap/app.php`, `routes/api.php`
  - Model & Filament Ekstrakurikuler: `app/Models/Extracurricular.php`, `app/Models/ExtracurricularMember.php`, `app/Models/User.php`, `app/Filament/Resources/ExtracurricularResource.php`, `app/Filament/Resources/ExtracurricularResource/RelationManagers/MembersRelationManager.php`
  - Test integrasi: `tests/Feature/WebDosmanIntegrationSecurityTest.php`
