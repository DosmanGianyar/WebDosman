# Rencana Integrasi Web DOSMAN dengan SIMAK DOSMAN

> Dokumen ini menjadi acuan implementasi sinkronisasi akun ekstrakurikuler, autentikasi terintegrasi, dan alur persetujuan konten.

## Prinsip Utama

- SIMAK DOSMAN adalah sumber utama data pengguna, ekstrakurikuler, ketua, pengelola konten, dan pembina.
- Website DOSMAN menjadi pusat penyimpanan konten, publikasi, sesi login, dan antrean persetujuan.
- Database tidak perlu disamakan:
  - SIMAK dapat tetap menggunakan SQLite.
  - Website DOSMAN tetap menggunakan MariaDB/MySQL.
- Password tidak ditransfer atau disimpan ulang di Website DOSMAN.
- Integrasi dilakukan melalui API HTTPS read-only untuk sinkronisasi serta API verifikasi login SIMAK.
- Semua perubahan hak pengelola tetap diaudit dan dapat ditinjau.

## Fase 1 — Verifikasi Sumber SIMAK

- Konfirmasi database produksi SIMAK yang benar.
- Verifikasi data berikut:
  - pengguna siswa dan pembina;
  - ekstrakurikuler aktif;
  - ketua ekstrakurikuler;
  - pengelola konten;
  - pembina ekstrakurikuler;
  - status keanggotaan dan pencabutan hak.
- Buat pemetaan tabel dan kolom sumber.
- Pastikan identitas unik yang dipakai adalah:
  - siswa: `nisn` sebagai identitas utama, fallback `nis` jika dibutuhkan;
  - pembina/guru: `nip`, lalu `email`.
- Belum ada perubahan kode pada fase ini.

**Output:** laporan pemetaan data dan identitas unik tanpa menampilkan data pribadi.

## Hasil Verifikasi Phase 1 — 9 Desember 2026

Pengecekan awal terhadap server produksi SIMAK telah berhasil dilakukan.

- Server: `webdosman` (`100.73.61.126`).
- Project: `/www/wwwroot/36.93.15.146`.
- Database aktif: SQLite (`database/database.sqlite`).
- Snapshot berhasil disalin ke repository lokal SIMS.
- Lokasi copy lokal: `C:\Users\dosman\Projects\sims\database\database.sqlite`.
- Ukuran snapshot: `468 KB`.
- SHA256 snapshot: `03701115bb3371bdb389833ffdde3c801719be924cd558251a6fc9eb18083885`.
- Jumlah akun: `4`.
- Distribusi role: `admin=1`, `guru=1`, `siswa=1`, `siswa_pengelola=1`.
- Jumlah ekstrakurikuler: `0`.
- Jumlah anggota ekstrakurikuler: `0`.

Struktur sumber yang terdeteksi:

- `users`: memiliki `id`, `name`, `email`, `role`, `nis`, `nisn`, `nip`, `password`, `photo`, dan `class_id`.
- `extracurriculars`: memiliki `id`, `name`, `description`, `logo`, `pembina_id`, `max_members`, dan `is_active`.
- `extracurricular_members`: memiliki `extracurricular_id`, `user_id`, `role`, `status`, `approved_by`, dan `approved_at`.

Kesimpulan Phase 1:

1. Database aktif pada server saat pengecekan adalah SQLite, bukan MariaDB.
2. Repositori lokal dan database production saat ini dapat dipakai untuk pengembangan awal.
3. Belum terdapat data ekstrakurikuler pada snapshot produksi yang berhasil dibaca.
4. Sebelum implementasi sinkronisasi, database produksi yang menjadi sumber akhir dan data ekstra nyata perlu dikonfirmasi ulang.
5. SIMAK masih memakai role `siswa_pengelola`; integrasi nanti perlu memetakan role ini ke hak pengelola konten Web DOSMAN.
6. Belum ada perubahan source code pada Phase 1.

## Keputusan Phase 1 dan Status Lanjutan

- Phase 1 dinyatakan **selesai untuk verifikasi awal**.
- Database production SIMAK teridentifikasi sebagai SQLite; tidak ada bukti pada konfigurasi saat ini bahwa aplikasi SIMAK memakai database MariaDB.
- Data ekstrakurikuler pada snapshot yang diverifikasi masih kosong: 0 ekstrakurikuler dan 0 anggota.
- Karena itu, penambahan ketua ekstra dan pengelola konten belum masuk sebagai implementasi Phase 1.
- Penambahan role/jabatan pengelola konten akan dilakukan pada Phase 2, setelah source of truth dan data produksi aktual dikonfirmasi pengguna.
- Tidak ada perubahan atau penghapusan data pada server production.
- Copy database lokal boleh dibersihkan dari laptop karena hanya dipakai untuk pengembangan/verifikasi ini.

## Fase 2 — Tambahan Peran Pengelola Konten di SIMAK

Tambahkan relasi pengelola yang eksplisit pada SIMAK:

```text
extracurricular_id
user_id
role: ketua | pengelola_konten
can_manage_content
is_active
approved_by
approved_at
```

Relasi pembina tetap berasal dari pembina utama atau tabel pembina/multi-pembina yang sudah ada di SIMAK.

- Ketentuan akun sinkron:
  - Ketua aktif disinkronkan.
  - Pengelola konten aktif disinkronkan.
  - Pembina ekstrakurikuler disinkronkan.
  - Anggota biasa tidak disinkronkan sebagai akun pengelola.
- Hak pencabutan harus mengubah status menjadi nonaktif, bukan menghapus akun atau riwayat konten.

**Output:** struktur kepengurusan dan hak konten yang dapat dibaca API.

## Kemajuan Implementasi Phase 2 — 9 Desember 2026

Status: **dalam pengerjaan**.

Perubahan yang telah dipersiapkan pada aplikasi SIMAK:

- Migrasi baru menambahkan data hak pengelola konten pada:
  - `extracurricular_members`;
  - `extracurricular_students` jika tabel tersebut tersedia.
- Kolom yang ditambahkan:
  - `can_manage_content`;
  - `content_managed_at`;
  - `content_managed_by`.
- Model `ExtracurricularMember` mengenali status pengelola konten aktif.
- Relasi siswa-ekstrakurikuler membawa data role dan hak pengelola konten.
- Panel anggota ekstrakurikuler menyediakan aksi:
  - jadikan/cabut ketua;
  - jadikan/cabut pengelola konten;
  - sinkronisasi status ke pivot `extracurricular_students`.

Ketentuan implementasi:

- Ketua ekstra otomatis mendapat hak pengelola konten saat ditunjuk.
- Cabut jabatan ketua juga mencabut hak pengelola konten.
- Pengelola konten dapat ditambahkan secara terpisah dari jabatan ketua.
- Hak pengelola dicabut tetapi keanggotaan siswa tetap dapat dipertahankan.
- Belum ada sinkronisasi ke Website DOSMAN sampai API pada Phase 3 siap.

## Fase 3 — API Internal SIMAK

Buat endpoint khusus yang dilindungi API key dan batasan IP:

```text
POST /api/v1/auth/verify
GET  /api/v1/content-management/extracurriculars
```

### Endpoint verifikasi login

Memvalidasi username dan password milik SIMAK.

Respons sukses minimal:

```json
{
  "valid": true,
  "external_id": "ID-PENGGUNA-DI-SIMAK",
  "name": "Nama Pengguna",
  "username": "NISN/NIP/EMAIL",
  "role": "siswa|guru|pengelola",
  "extracurriculars": [],
  "is_active": true
}
```

### Endpoint sinkronisasi

Mengirim hanya data yang dibutuhkan:

- ID ekstrakurikuler.
- Nama dan deskripsi ekstrakurikuler.
- Status aktif.
- Daftar ketua/pengelola konten.
- Identitas sumber siswa.
- Nama pembina.
- Status hak pengelola.

Proteksi wajib:

- HTTPS.
- API key rahasia.
- Whitelist IP server Website DOSMAN.
- Rate limiting.
- Audit log.
- Tidak mengembalikan password atau hash password.
- Tidak mengirim data pribadi yang tidak diperlukan sinkronisasi.

**Output:** API autentikasi dan sinkronisasi read-only yang aman.

## Kemajuan Implementasi Phase 3 — 9 Desember 2026

Status: **selesai dan diuji secara lokal**.

Endpoint yang ditambahkan pada SIMAK:

- `POST /api/v1/integration/web-dosman/auth/verify`
- `GET /api/v1/integration/web-dosman/extracurricular-managers`

Proteksi:

- Header wajib: `X-Integration-Key`.
- API key dibaca dari `WEB_DOSMAN_INTEGRATION_API_KEY`.
- IP boleh dibatasi melalui `WEB_DOSMAN_ALLOWED_IPS`.
- Rate limit: 60 permintaan per menit.
- Password tidak dikembalikan atau dicatat oleh response API.

Respons sinkronisasi hanya berisi:

- ID eksternal ekstrakurikuler.
- Nama dan status ekstrakurikuler.
- ID/Nama/NIS/NISN ketua dan pengelola konten.
- ID/Nama/NIP/email pembina.
- Status aktif dan hak pengelola konten.

Pengujian lokal berhasil:

- Endpoint sinkronisasi dapat dipanggil dengan API key valid.
- API key kosong atau salah menghasilkan HTTP `401`.
- Verifikasi credential salah menghasilkan HTTP `401`.
- Sintaks controller, middleware, konfigurasi, dan route lolos pemeriksaan.
- Route terdaftar sebagai `POST` dan `GET` pada prefix `/api/v1/integration/web-dosman`.

Belum diuji dengan data ekstrakurikuler nyata karena database produksi tidak memiliki data ekstra pada snapshot awal. Pengujian data nyata tetap dilakukan setelah data tersedia dan API terpasang pada server produksi.

## Fase 4 — Sinkronisasi ke Website DOSMAN

Tambahkan metadata sumber pada akun Website DOSMAN:

```text
external_source: simak
external_id
nisn / nis / nip / email
name
role
unit/ekstrakurikuler
is_active
last_synced_at
sync_source
```

Tambahkan tombol **Sinkron dari SIMAK** pada panel admin Website.

Ringkasan sinkronisasi harus menampilkan:

- akun baru;
- akun diperbarui;
- akun dinonaktifkan;
- ekstrakurikuler ditambah/diperbarui;
- kegagalan sinkronisasi;
- waktu sinkronisasi terakhir.

Sinkronisasi harus idempoten:

- tidak membuat akun ganda;
- akun dicocokkan berdasarkan `external_id` atau identitas unik;
- pencabutan hak hanya menonaktifkan akun, bukan menghapus riwayat konten;
- sinkronisasi dapat dijalankan berulang tanpa merusak data.

**Output:** status sinkronisasi dan daftar akun pengelola yang dapat diaudit.

## Kemajuan Implementasi Phase 4 — 9 Desember 2026

Status: **implementasi lokal selesai; belum dilakukan sinkronisasi ke database production**.

Perubahan Website DOSMAN:

- Prisma `AdminUser` menambah metadata:
  - `externalSource`;
  - `externalId`;
  - `externalRole`;
  - `lastSyncedAt`.
- Endpoint `POST /api/sync/simak` ditambahkan.
- Tombol **Sinkron dari SIMAK** ditambahkan pada tab akun pengelola untuk Superadmin.
- Sinkronisasi mendukung fallback lokal dan database Prisma/MySQL.
- Akun ketua/pengelola/pembina dibuat atau dicocokkan berdasarkan identitas SIMAK.
- Siswa memakai role Website `kontributor_siswa`.
- Pembina memakai role Website `admin_guru`.
- Akun sinkron yang sudah tidak ada pada hasil API dinonaktifkan, bukan dihapus.
- Password sinkron tidak ditetapkan dari password SIMAK atau ditulis sebagai teks; sinkron membuat hash acak sementara sampai fase login terintegrasi selesai.

Konfigurasi tambahan `.env`:

```dotenv
SIMAK_API_BASE_URL=https://<alamat-simak>
SIMAK_API_KEY=<api-key-integrasi-rahasia>
```

Batas Phase 4:

- Sinkronisasi production belum dijalankan.
- Prisma migration belum diterapkan ke database production.
- Login dengan password SIMAK belum diaktifkan sampai Phase 5.
- Pengujian sinkronisasi dengan data nyata menunggu data ekstrakurikuler tersedia di SIMAK atau data uji lokal dibuat di SIMAK.

## Fase 5 — Login Terintegrasi

### Login siswa

- Username: `NISN` sesuai aturan SIMAK.
- Jika `NISN` tidak tersedia, gunakan `NIS`.
- Password sama dengan password akun SIMAK.
- Password tidak disalin ke Website DOSMAN.

### Login pembina

- Username: `NIP` atau `email`, sesuai kebiasaan autentikasi SIMAK.
- Password sama dengan password akun SIMAK.
- Password tidak disalin ke Website DOSMAN.

### Alur login

1. Pengguna memasukkan identitas dan password di Website DOSMAN.
2. Website memanggil endpoint verifikasi SIMAK.
3. SIMAK memvalidasi identitas, password, status aktif, dan hak ekstrakurikuler.
4. Jika valid, Website membuat session lokal sendiri.
5. Perubahan password di SIMAK langsung berlaku pada login Website.
6. Pencabutan hak di SIMAK menonaktifkan akun Website setelah sinkronisasi.

**Output:** satu sumber autentikasi dengan sesi terpisah untuk setiap aplikasi.

## Kemajuan Implementasi Phase 5 — 9 Desember 2026

Status: **implementasi login terintegrasi selesai pada source code**.

Perubahan login Website DOSMAN:

- Akun manual tetap memverifikasi password melalui `passwordHash` Website.
- Akun dengan `externalSource = simak` memverifikasi login melalui endpoint SIMAK:
  - `POST /api/v1/integration/web-dosman/auth/verify`.
- Password SIMAK tidak disalin atau disimpan sebagai teks di Website DOSMAN.
- Password yang berubah di SIMAK langsung berlaku pada login Website setelah API tersedia.
- Akun dinonaktifkan di SIMAK atau ditolak API tidak dapat membuat session Website.
- Nama dan unit ekstrakurikuler hasil verifikasi diperbarui pada metadata akun Website.
- Timeout koneksi SIMAK: 10 detik.
- Kegagalan koneksi menghasilkan HTTP `503`, bukan fallback password acak sinkronisasi.

Variabel environment yang digunakan:

```dotenv
SIMAK_API_BASE_URL=https://<alamat-simak>
SIMAK_API_KEY=<api-key-integrasi-rahasia>
```

Belum dilakukan pengujian login dengan akun SIMAK nyata hingga API dan credential integrasi tersedia pada server pengujian/production.

## Fase 6 — Pembatasan Hak Konten

### Ketua dan Pengelola Konten Siswa

- hanya mengelola ekstrakurikuler yang ditugaskan;
- membuat berita dan galeri ekstrakurikuler;
- mengedit kiriman milik sendiri yang masih draft/pending;
- tidak dapat mengubah konten ekstrakurikuler lain;
- tidak dapat langsung memublikasikan konten.

### Pembina Ekstrakurikuler

- mengelola konten ekstrakurikuler binaannya;
- melihat kiriman pengelola siswa;
- meminta revisi;
- memberi rekomendasi persetujuan sesuai kebijakan.

### Admin Guru

- mengelola dan menyetujui konten seluruh unit;
- menerima atau menolak kiriman;
- memberi catatan revisi;
- mencabut atau mengaktifkan akun pengelola.

### Superadmin

- seluruh hak admin;
- sinkronisasi SIMAK;
- pengelolaan akun;
- konfigurasi persetujuan;
- audit sinkronisasi.

**Output:** kewenangan konten dibatasi berdasarkan identitas dan unit ekstrakurikuler.

## Kemajuan Implementasi Phase 6 — 9 Desember 2026

Status: **implementasi pembatasan unit konten selesai pada source code**.

Perubahan yang diterapkan:

- Berita dan galeri menyimpan field `unit` ekstrakurikuler.
- Kontributor siswa hanya dapat membuat konten pada unit akun yang bersangkutan.
- Kontributor galeri wajib memakai album yang sama dengan unit akun.
- Edit/hapus berita dan galeri memeriksa pemilik konten dan kesamaan unit.
- Konten yang sudah tayang tetap tidak dapat diedit atau dihapus oleh kontributor siswa.
- Admin/Superadmin dapat mengelola seluruh unit.
- Kiriman kontributor tetap berstatus `pending` dan memerlukan persetujuan admin.

Belum dilakukan pengujian lintas-unit dengan data nyata sampai akun pengelola dan data ekstrakurikuler tersedia pada lingkungan pengujian.

## Fase 7 — Alur Persetujuan Konten

1. Pengelola membuat berita atau galeri.
2. Konten berstatus `pending`.
3. Admin/pembina melihat antrean beserta nama pengirim dan unit.
4. Admin dapat:
   - menyetujui;
   - menolak;
   - meminta revisi;
   - mencatat catatan moderator.
5. Status tersimpan pada `reviewedBy` dan `reviewNote`.
6. Hanya konten berstatus `published` yang tampil ke publik.

**Output:** semua konten ekstrakurikuler melalui alur moderasi yang dapat diaudit.

## Kemajuan Implementasi Phase 7 — 9 Desember 2026

Status: **implementasi dan pengujian alur lokal selesai**.

Perubahan yang diterapkan:

- Berita dan galeri kontributor disimpan sebagai `pending`.
- Admin/Superadmin dapat menyetujui konten menjadi `published`.
- Admin/Superadmin dapat menolak atau meminta revisi menjadi `rejected`.
- Catatan revisi disimpan pada `reviewNote` dan moderator pada `reviewedBy`.
- Konten `pending` dan `rejected` tidak tampil pada respons publik.
- Antrean berita dan galeri tersedia pada dashboard CMS.

Pengujian lokal berhasil:

- Konten berita baru dibuat sebagai `pending`.
- Status `pending` dapat disetujui menjadi `published` dan tampil publik.
- Status `pending` dapat ditolak menjadi `rejected`.
- Catatan revisi tersimpan pada konten.
- Kontributor dengan unit `PMR` ditolak saat mencoba membuat galeri pada album `Pramuka` (HTTP `403`).
- Build Next.js berhasil tanpa error.

## Fase 8 — Pengujian

Uji skenario berikut:

- sinkronisasi awal ketua ekstra;
- sinkronisasi pengelola konten tambahan;
- sinkronisasi pembina;
- sinkronisasi ulang tanpa duplikasi;
- pencabutan hak ketua;
- penonaktifan akun Website setelah pencabutan;
- perubahan password di SIMAK;
- login siswa dengan NISN;
- login pembina dengan NIP/email;
- pengelola mencoba membuka ekstrakurikuler lain;
- pembuatan berita dan galeri;
- alur pending → approved;
- alur pending → rejected;
- revisi konten;
- kegagalan koneksi API;
- API key tidak valid;
- rate limit;
- timeout dan retry sinkronisasi;
- rollback data sinkronisasi yang gagal.

**Output:** laporan pengujian dan daftar temuan yang diperbaiki.

## Kemajuan Implementasi Phase 8 — 9 Desember 2026

Status: **pengujian lokal dan integrasi simulasi selesai; verifikasi production masih tertunda**.

Perbaikan yang dilakukan setelah pengujian:

- Permintaan sinkronisasi memiliki timeout 10 detik dan maksimal tiga percobaan untuk gangguan jaringan, HTTP `429`, atau HTTP `5xx`.
- Perubahan akun pada database MySQL Website dijalankan dalam satu transaksi agar kegagalan tidak meninggalkan sinkronisasi setengah jalan.
- Payload SIMAK divalidasi sebelum perubahan akun; respons tidak valid ditolak tanpa menonaktifkan akun hasil sinkronisasi.
- Endpoint sinkronisasi mengembalikan HTTP `503` setelah SIMAK tetap tidak merespons, dan error penyimpanan database dilaporkan sebagai HTTP `500`.

Pengujian lokal yang berhasil:

- Build Next.js production berhasil.
- Login Superadmin berhasil pada mode fallback lokal.
- Sinkronisasi ditolak dengan pesan konfigurasi SIMAK yang belum tersedia.
- Dengan API SIMAK tiruan dan tiga akun sintetis (ketua, pengelola konten, pembina), sinkronisasi awal membuat tiga akun; sinkronisasi ulang tidak membuat duplikasi.
- Login NISN berhasil dengan password yang sesuai API; password salah menghasilkan HTTP `401`.
- Perubahan password pada API tiruan langsung menolak password lama dan menerima password baru.
- Satu respons HTTP `503` sementara berhasil dipulihkan oleh retry sinkronisasi.
- Timeout upstream dicoba ulang tiga kali dan berakhir sebagai HTTP `503`.
- API key yang tidak cocok ditolak oleh API tiruan; Website mengembalikan HTTP `502`.
- Payload SIMAK yang bentuknya tidak valid menghasilkan HTTP `502` dan akun aktif tetap aktif.
- Penghapusan pengelola dari payload SIMAK menonaktifkan tiga akun hasil sinkronisasi; login berikutnya ditolak dengan HTTP `403`.
- Test Laravel untuk API key wajib, pembatasan IP, dan rate limit SIMAK lulus: 3 test, 65 assertion.
- Akun kontributor lokal dapat dibuat dan login.
- Konten kontributor dibuat sebagai `pending`.
- Konten `pending` dapat disetujui menjadi `published`.
- Konten `published` tampil pada endpoint publik.
- Konten `pending` dapat ditolak menjadi `rejected`.
- Catatan revisi tersimpan dan konten ditolak tidak tampil publik.
- Kontributor lintas-unit ditolak pada HTTP `403`.

Belum dapat dilakukan pada pengujian ini:

- Sinkronisasi awal ketua, pengelola konten, dan pembina dengan data ekstrakurikuler nyata.
- Sinkronisasi ulang idempoten dan pencabutan hak di production.
- Login siswa dengan NISN dan pembina dengan NIP/email terhadap API SIMAK nyata.
- Perubahan password dan pencabutan hak yang berlaku langsung dari SIMAK.
- Pengujian rollback transaksi dengan database MySQL lokal/production; pengujian lokal menggunakan fallback JSON, bukan MySQL.
- Verifikasi rate limit dan allowlist dengan konfigurasi/IP production.

## Fase 9 — Deployment Bertahap

1. Implementasi API dan sinkronisasi pada lingkungan pengujian/lokal.
2. Sinkron satu ekstrakurikuler sebagai uji coba.
3. Aktifkan satu ketua, satu pengelola konten, dan satu pembina.
4. Uji login dan alur persetujuan.
5. Monitor log API, error login, dan sinkronisasi.
6. Sinkron seluruh ekstrakurikuler.
7. Aktifkan sinkronisasi manual berkala atau sinkronisasi terjadwal sesuai kebutuhan.

**Output:** integrasi produksi yang dikawal bertahap.

## Status Deployment Phase 9 — 9 Desember 2026

Status: **aplikasi WebDosman berhasil di-deploy; integrasi SIMAK production belum dimulai**.

Hasil deploy CT 115:

- Commit `0fbfad1` berhasil diambil dengan fast-forward dan production build berhasil.
- PM2 `website-dosman` kembali online setelah reload.
- Smoke test: halaman utama HTTP `200`; halaman editor mengarahkan ke login HTTP `307`; endpoint sinkronisasi tanpa autentikasi menolak dengan HTTP `401`.
- Tidak menjalankan `prisma db push` dan tidak menjalankan sinkronisasi akun production.
- Perubahan lokal `package-lock.json` di server dipertahankan dan tidak dimasukkan ke deployment.

Penghambat sebelum uji coba satu ekstrakurikuler:

- `SIMAK_API_BASE_URL` dan `SIMAK_API_KEY` belum tersedia pada runtime production; atur melalui secret manager/server, bukan repository atau chat.
- Snapshot SIMAK yang terakhir diverifikasi belum memiliki data ekstrakurikuler untuk pilot.
- Allowlist IP dan endpoint HTTPS production perlu dikonfirmasi.
- Rollback transaksi MySQL serta sinkronisasi nyata belum diuji.

Jangan jalankan sinkronisasi production sebelum endpoint HTTPS, API key, allowlist IP, dan data pilot diverifikasi.

## Arsitektur Rekomendasi

```text
SIMAK DOSMAN
- Sumber user
- Password dan autentikasi
- Data ketua/pengelola/pembina ekstra
        |
        | HTTPS + API key + whitelist IP
        v
Website DOSMAN
- Metadata akun hasil sinkronisasi
- Konten berita dan galeri
- Sesi login lokal
- Antrean persetujuan
- Database MariaDB/MySQL
```

## Informasi Infrastruktur dan Akses

Catatan keamanan:

- Jangan menyimpan password SSH, password database, atau API key dalam repository.
- Simpan credential produksi pada environment variable atau secret manager server.
- Jangan mencatat password dalam log, terminal history, issue, atau commit.
- Gunakan user database read-only untuk sinkronisasi bila integrasi langsung ke database diperlukan.
- Putar API key secara berkala.

### SIMAK / Server Lama

- Host Tailscale: `100.73.61.126`
- IP publik: `36.93.15.146`
- Hostname: `webdosman`
- SSH username: `dosman`
- Path aplikasi: `/www/wwwroot/36.93.15.146`
- Host key: `SHA256:D9SSqp9hA50fNvSPW5yZZJQ6oGEjF3OEC/ScLc5HSlU`
- Database aktif saat verifikasi terakhir: SQLite
- File database: `/www/wwwroot/36.93.15.146/database/database.sqlite`
- Copy pengembangan: `database/database.sqlite` pada folder repository SIMS

Environment variable lokal yang disarankan:

```text
DOSMAN_SSH_PW
SIMAK_INTEGRATION_API_KEY
SIMAK_INTEGRATION_API_URL
WEBSITE_SERVER_IP
```

Password SSH/Sudo dan password database **tidak boleh ditulis di file ini atau repository Git**.

### Website DOSMAN / CT 115

- Container ID: `115`
- Hostname: `website-dosman`
- IP LAN: `192.168.50.249/24`
- Tailscale/host management: `100.102.109.39`
- Akses publik: `http://36.93.15.146:8115`
- Admin CMS: `http://36.93.15.146:8115/admin`
- Path aplikasi: `/home/dosman/apps/website-dosman`
- Path upload: `/home/dosman/uploads/website-dosman`
- Database: MariaDB, database `website_dosman`
- Host key: `SHA256:HzYXmk4tiNIlXomfkbKvN117woxNx7bmRUnqTV1rENY`

Environment variable Website DOSMAN:

```text
DATABASE_URL
UPLOAD_DIR
SESSION_SECRET
COOKIE_SECURE
SIMAK_API_BASE_URL
SIMAK_API_KEY
SIMAK_ALLOWED_IP
```

## Keputusan Sebelum Implementasi

1. Database produksi SIMAK harus dikonfirmasi sebagai sumber data akhir.
2. SIMAK perlu menambahkan model relasi pengelola konten yang eksplisit.
3. API read-only lebih direkomendasikan daripada akses database lintas server.
4. Login terintegrasi melalui API verifikasi lebih aman daripada menyalin password/hash.
5. Pembina, ketua, dan pengelola konten boleh disinkronkan sebagai akun pengelola.
6. Anggota ekstrakurikuler biasa tidak disinkronkan sebagai akun pengelola.
7. Konten tetap memerlukan persetujuan admin.
