# Rencana Kerja Pembuatan PPT Presentasi Ekosistem Digital SMAN 1 Gianyar (DOSMAN)

**Ruang Lingkup:** Presentasi terpadu 4 aplikasi utama sekolah (**SIMAK DOSMAN**, **EXAM DOSMAN**, **E-RAB DOSMAN**, dan **Website Resmi DOSMAN** `https://sman1-gianyar.sch.id`)  
**Format Target:** PowerPoint Widescreen (`16:9`, editable `.pptx`) + ekspor `.pdf` + catatan presenter (*speaker notes*)

---

## 1. Tahapan Kerja & Checklist Eksekusi

> **Prinsip urutan:** Penyesuaian Website DOSMAN diselesaikan dan di-deploy terlebih dahulu agar screenshot dan demo web di dalam PPT menggunakan tampilan final terbaru.

- [ ] **Tahap 1 — Penyesuaian Website DOSMAN (Prioritas Pertama)**
  - Mengumpulkan daftar revisi/fitur tambahan Website DOSMAN pada bagian **Catatan Penyesuaian Web** di bawah.
  - Mengimplementasikan perubahan pada kode Next.js, verifikasi build lokal, push ke GitHub (`main`), dan deploy ke server produksi (`CT 115`).
- [ ] **Tahap 2 — Finalisasi Materi & Pengumpulan Aset Visual**
  - Menetapkan audiens utama presentasi (pimpinan/guru sekolah, studi banding, Dinas Pendidikan, atau lomba).
  - Menyiapkan screenshot SIMAK yang sudah ada di folder `persiapan_lomba_2026`.
  - Mengambil screenshot terbaru untuk Website DOSMAN (pasca-penyesuaian), EXAM DOSMAN (dashboard pengawas & mobile lockdown), dan E-RAB DOSMAN (dashboard pagu, form pengajuan, lembar disposisi QR).
- [ ] **Tahap 3 — Penyusunan & Generate File `.pptx`**
  - Membangun slide `16:9` yang rapi dan tetap mudah diedit ulang (bukan gambar statis penuh), dilengkapi diagram arsitektur, tabel ringkas, dan *speaker notes* per slide.
- [ ] **Tahap 4 — Review & Ekspor Final**
  - Meninjau alur narasi, konsistensi visual, dan keterbacaan teks di layar presentasi/proyektor/PID.
  - Menyimpan versi final `.pptx` dan mengekspor versi `.pdf`.

---

## 2. Rancangan Struktur Slide (Target 16 Slide — 16:9 Widescreen)

| No | Bagian | Judul / Fokus Slide | Tujuan & Isi Utama | Rencana Visual / Diagram |
| :-: | :--- | :--- | :--- | :--- |
| **1** | **Pembuka** | **Cover Presentasi** | Judul: *Transformasi & Ekosistem Digital Terpadu SMAN 1 Gianyar (DOSMAN)*, subjudul, identitas penyaji, dan tahun. | Logo SMAN 1 Gianyar, badge 4 aplikasi, layout judul bersih dan kontras tinggi. |
| **2** | **Latar Belakang** | **Tantangan Manajemen Sekolah** | Memetakan masalah sebelum digitalisasi: presensi manual, ujian rawan kecurangan, birokrasi RAB kertas, serta website sewa hosting yang terbatas. | Perbandingan visual 4 pain points vs kebutuhan ekosistem mandiri sekolah. |
| **3** | **Peta Ekosistem** | **4 Pilar Aplikasi DOSMAN** | Menunjukkan bagaimana 4 aplikasi saling melengkapi: **SIMAK** (Manajemen & Master Data), **Website** (Publikasi & Portal Siswa), **EXAM** (Asesmen Aman), dan **E-RAB** (Tata Kelola Anggaran). | Diagram arsitektur terhubung (hub SIMAK ↔ Website + pilar EXAM & E-RAB). |
| **4** | **Aplikasi 1: SIMAK** | **SIMAK DOSMAN — Konsep & Arsitektur** | Platform manajemen sekolah terpadu berbasis Laravel Filament (Web Admin) + aplikasi mobile Flutter (Play Store & App Store) untuk Guru, Siswa, dan Orang Tua. | Diagram arsitektur Web Admin ↔ Mobile App + badge distribusi resmi. |
| **5** | **Aplikasi 1: SIMAK** | **Fitur Unggulan SIMAK & Tangkapan Layar** | Presensi Geolocation, Monitoring Orang Tua 24/7, Import Jadwal Excel aSc Timetables, Poin Disiplin/Prestasi, Bebas Pustaka, dan E-Voting OSIS. | Kolase screenshot Web Admin SIMAK & aplikasi mobile siswa/orang tua/guru. |
| **6** | **Aplikasi 2: EXAM** | **EXAM DOSMAN — Sistem Ujian Anti-Curang** | Ekosistem asesmen aman dengan integrasi plugin Moodle (`local_dosman_ujian`), aplikasi mobile Android lockdown (Flutter), SEB, dan Dashboard Pengawas Web. | Skema 3 komponen utama (Mobile Android / SEB → Moodle Plugin ↔ Dashboard Pengawas). |
| **7** | **Aplikasi 2: EXAM** | **Alur Pengawasan & Keamanan Ujian** | Heartbeat realtime, deteksi keluar aplikasi / *automatic suspend* akun Moodle, kontrol sesi pengawas (`pause/resume/reset/approve_exit`), dan verifikasi password keluar di server. | Flowchart alur sesi ujian + screenshot dashboard pengawas & layar ujian mobile. |
| **8** | **Aplikasi 3: E-RAB** | **E-RAB DOSMAN — Tata Kelola Anggaran Digital** | Aplikasi pengajuan dana *mobile-first* (Node.js + SQLite) dengan *Traffic Light Budget Bar* (🟢 aman, 🟡 waspada, 🔴 kritis), *Over-Budget Guard*, dan pencadangan pagu otomatis (`pagu_tercadangkan`). | Screenshot dashboard pagu anggaran + indikator lampu lalu lintas pagu. |
| **9** | **Aplikasi 3: E-RAB** | **Alur Otorisasi, Pencairan, QR & LPJ** | Otorisasi 2 tingkat (`< Rp 1 Jt` Bendahara, `≥ Rp 1 Jt` Kepala Sekolah), realisasi pencairan (Tunai/Transfer), cetak disposisi A4 ber-**QR Code Verifikasi Publik**, serta LPJ & kalkulasi sisa kas. | Alur status pengajuan + contoh lembar pengesahan A4 ber-QR Code. |
| **10** | **Aplikasi 4: Website** | **Website Resmi `sman1-gianyar.sch.id`** | Migrasi penuh dari WordPress hosting sewa ke Next.js 15 + Prisma + MariaDB di server mandiri sekolah; desain modern dan responsif hingga layar 4K PID. | Screenshot beranda & halaman struktur organisasi/profil *(diambil setelah penyesuaian web selesai)*. |
| **11** | **Aplikasi 4: Website** | **Portal Kontributor Siswa & Moderasi Pembina** | Alur kolaborasi: Siswa OSIS/Ekstra (`/kontributor`) mengirim konten & galeri WebP → disetujui Guru Pembina multi-ekstra → terbit ke publik & galeri tertaut artikel, terurut tanggal kegiatan. | Diagram alur Kontributor Siswa → Pembina Ekstra → Publik + screenshot editor/galeri. |
| **12** | **Aplikasi 4: Website** | **Sinkronisasi SIMAK & Keamanan Siber** | Sinkronisasi data guru/ekstra dari SIMAK, keamanan sesi `iron-session` AEAD + *database session*, pembatasan percobaan login (*rate limiter*), dan HTTPS Let's Encrypt. | Kartu pilar keamanan & alur sinkronisasi data SIMAK ke Website. |
| **13** | **Infrastruktur** | **Arsitektur Server Mandiri Sekolah** | Hosting mandiri di server Proxmox sekolah (isolasi LXC/VM, contoh `CT 115` Website + VM reverse proxy Nginx HTTPS), deployment via GitHub, efisiensi biaya tanpa sewa hosting luar. | Diagram topologi jaringan/server Proxmox → Nginx Reverse Proxy → Domain publik. |
| **14** | **Dampak** | **Dampak Nyata (Before vs After)** | Rangkuman manfaat bagi 4 pemangku kepentingan: **Sekolah/Pimpinan**, **Guru & Pembina**, **Siswa**, dan **Orang Tua/Masyarakat**. | Tabel ringkas Before vs After yang padat dan mudah dipindai. |
| **15** | **Roadmap** | **Keberlanjutan & Rencana Pengembangan** | Penyempurnaan Fase 5 E-RAB (modul LPJ & nota bukti), penguatan integrasi antar-aplikasi, serta potensi replikasi ke sekolah lain. | Roadmap horizontal bertahap (Saat Ini → Jangka Menengah → Replikasi). |
| **16** | **Penutup** | **Kesimpulan & Sesi Demo / Tanya Jawab** | Ringkasan pesan kunci transformasi digital mandiri, tautan/QR ke `https://sman1-gianyar.sch.id`, dan kontak pengembang. | Slide penutup elegan dengan QR Code website sekolah & ajakan demo langsung. |

---

## 3. Daftar Kebutuhan Aset & Lokasi Referensi Lokal

### A. Aset & Dokumen yang Sudah Tersedia
- **SIMAK DOSMAN:**
  - `D:\PROJECT IT\SIMAK DOSMAN\persiapan_lomba_2026\02_makalah_ppt\MAKALAH_SIMAK_DOSMAN_2026.pptx`
  - `D:\PROJECT IT\SIMAK DOSMAN\persiapan_lomba_2026\02_makalah_ppt\NASKAH_SLIDE_PRESENTASI.md`
  - `D:\PROJECT IT\SIMAK DOSMAN\persiapan_lomba_2026\02_makalah_ppt\assets\slide_images\`
- **EXAM DOSMAN:**
  - `D:\PROJECT IT\EXAM DOSMAN\ExamDosman\DOKUMENTASI-PROYEK.md`
- **E-RAB DOSMAN:**
  - `D:\PROJECT IT\RAB\rencana_kinerja_pengembangan_sistem_rab_sekolah.md`
  - `D:\PROJECT IT\RAB\HANDOVER_FASE_5.md`
- **Website DOSMAN:**
  - `D:\PROJECT IT\WEBSITE DOSMAN\catatan.md` (konfigurasi server `CT 115`, domain, dan arsitektur)
  - Aset logo sekolah di folder `D:\PROJECT IT\WEBSITE DOSMAN\public\`

### B. Aset Baru yang Perlu Diambil Setelah Penyesuaian Web
- [ ] Screenshot beranda `https://sman1-gianyar.sch.id` (desktop & tampilan setelah penyesuaian)
- [ ] Screenshot halaman profil / struktur organisasi & berita/galeri terbaru
- [ ] Screenshot Portal Kontributor Siswa (`/kontributor`) & panel moderasi Admin Guru
- [ ] Screenshot Dashboard Pengawas & layar Mobile Lockdown **EXAM DOSMAN** (2–3 gambar)
- [ ] Screenshot Dashboard Pagu, form pengajuan, dan contoh lembar cetak QR **E-RAB DOSMAN** (2–3 gambar)

---

## 4. Catatan Penyesuaian Web (Diisi Sebelum Generate PPT)

Bagian ini digunakan untuk mencatat seluruh penyesuaian pada Website DOSMAN sebelum masuk ke Tahap 2 (pengambilan screenshot) dan Tahap 3 (pembuatan `.pptx`).

- **Audiens Target PPT:** *(belum ditentukan — pimpinan/guru, studi banding, Dinas Pendidikan, atau lomba)*
- **Daftar Penyesuaian Website DOSMAN:**
  1. [x] Penambahan section **Prestasi Siswa** (8 card, 4 kolom × 2 baris di desktop) tepat di bawah Sambutan Kepala Sekolah dan di atas Dosman Ter-Update, terintegrasi dengan kategori `Prestasi`.
  2. [x] Pembatasan hak buat/kelola artikel kategori `Prestasi` khusus **Admin Sekolah** & **OSIS**, serta integrasi sinkronisasi prestasi terverifikasi dari **SIMAK DOSMAN** (menggunakan foto dokumentasi kegiatan & bebas data sensitif).
  3. [x] Perapian navigasi Admin CMS menjadi 2-level terkelompok (`Publikasi`, `Profil & Organisasi`, `Pengguna`, `Pengaturan`) serta pemisahan penuh menu & formulir input **Prestasi Siswa** dari **Berita & Konten**.
  4. [x] Penyesuaian grid **Dosman Ter-Update** di halaman depan menjadi 8 card (4 kolom × 2 baris di desktop) serasi dengan section **Prestasi Siswa**.
  5. [x] Implementasi **Arsip Masa Bakti Kepengurusan Permanen** (Ekstrakurikuler, OSIS, Pembina OSIS, MPK, dan Struktur Organisasi Sekolah) agar kepengurusan lama tetap bisa dilihat selamanya dengan default kepengurusan terakhir.
  6. *(tambahkan penyesuaian berikutnya bila ada)*
