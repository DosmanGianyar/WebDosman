import React from 'react';
import Link from 'next/link';
import type { Metadata } from 'next';
import {
  ArrowLeft,
  ArrowUpRight,
  BarChart3,
  BookOpen,
  Building2,
  CalendarClock,
  CheckCircle2,
  ClipboardList,
  Compass,
  Layers,
  Megaphone,
  Settings,
  ShieldCheck,
  Smartphone,
  Sparkles,
  Trophy,
  Users,
} from 'lucide-react';
import SiteHeader from '@/components/SiteHeader';
import SiteFooter from '@/components/SiteFooter';
import SimakShowcaseClient from '@/components/SimakShowcaseClient';
import { getMenuTree, getSiteSettings } from '@/lib/data';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'SIMAK DOSMAN — Ekosistem Digital Terpadu SMAN 1 Gianyar',
  description:
    'Sistem Informasi Manajemen Anak Kolektif Dosman (SIMAK DOSMAN): aplikasi web & mobile Flutter terintegrasi untuk presensi GPS, SIPINTER karakter, kurikulum, perpustakaan, sarpras QR, humas, dan E-Voting OSIS.',
};

interface SidebarSubmodule {
  name: string;
  tag: string;
  description: string;
}

interface SidebarGroupDoc {
  number: string;
  id: string;
  groupName: string;
  subtitle: string;
  overview: string;
  Icon: React.ComponentType<{ className?: string }>;
  accentClass: string;
  items: SidebarSubmodule[];
}

const ADMIN_SIDEBAR_MODULES: SidebarGroupDoc[] = [
  {
    number: '00',
    id: 'modul-00',
    groupName: 'Dashboard Eksekutif (Puncak Sidebar)',
    subtitle: 'Ringkasan Analitik Real-Time Sekolah',
    overview:
      'Menu paling atas pada panel Admin Dosman yang menyajikan pusat kendali eksekutif bagi Kepala Sekolah, Wakil Kepala Sekolah, dan Administrator untuk memantau denyut aktivitas harian sekolah dalam satu layar.',
    Icon: BarChart3,
    accentClass: 'bg-brand-blue/10 text-brand-blue-dark border-brand-blue/25',
    items: [
      {
        name: 'Dashboard Utama',
        tag: 'Puncak Sidebar • Analitik Real-Time',
        description:
          'Merangkum Executive Overview Widget, statistik perpustakaan, grafik tren kehadiran siswa 7 hari terakhir (Hadir Tepat Waktu, Terlambat, Lupa Absen, Alpa), grafik distribusi catatan karakter/kedisiplinan bulanan, peringkat 5 ekstrakurikuler terfavorit, serta grafik kunjungan perpustakaan 30 hari terakhir.',
      },
    ],
  },
  {
    number: '01',
    id: 'modul-01',
    groupName: 'Pengguna & Master Data',
    subtitle: 'Basis Data Induk Seluruh Warga Sekolah & RBAC',
    overview:
      'Fondasi identitas digital terpadu yang menyinkronkan akun Siswa, Guru/Pegawai, Orang Tua, serta struktur Rombongan Belajar dengan standar Dapodik dan mekanisme pemulihan kata sandi terverifikasi.',
    Icon: Users,
    accentClass: 'bg-sky-50 text-sky-700 border-sky-200',
    items: [
      {
        name: 'Data Siswa',
        tag: 'Master Peserta Didik',
        description:
          'Manajemen basis data induk ribuan peserta didik lengkap dengan NIS, NISN, foto profil resmi, penempatan rombel, status akademik, tautan akun orang tua, dan token unik kartu pelajar.',
      },
      {
        name: 'Data Guru & Pegawai',
        tag: 'Master PTK & Hak Akses',
        description:
          'Pengelolaan profil pendidik dan tenaga kependidikan meliputi NIP, bidang studi, jabatan struktural, tugas tambahan (Guru Piket, Guru BK, Pembina Ekskul), serta hak akses panel berbasis peran (RBAC).',
      },
      {
        name: 'Data Orang Tua',
        tag: 'Relasi Akun Wali Siswa',
        description:
          'Pengelolaan akun orang tua/wali yang terhubung langsung (relasi anak–wali) agar wali murid dapat memantau presensi harian, catatan karakter, dan prestasi anak secara real-time dari HP.',
      },
      {
        name: 'Data Kelas',
        tag: 'Struktur Rombel',
        description:
          'Pengaturan struktur rombongan belajar (Fase E Kelas X, Kelas XI, Kelas XII), kapasitas ruang belajar, dan penetapan Wali Kelas masing-masing rombel.',
      },
      {
        name: 'Import Data Siswa',
        tag: 'Impor Massal Spreadsheet',
        description:
          'Utilitas impor massal data peserta didik baru maupun pembaruan kenaikan kelas melalui templat spreadsheet tervalidasi dalam hitungan detik.',
      },
      {
        name: 'Sinkronisasi Dapodik',
        tag: 'Integrasi Data Pokok',
        description:
          'Modul penyelarasan data induk sekolah dengan standar Data Pokok Pendidikan (Dapodik) agar data siswa, rombel, dan guru selalu mutakhir serta bebas duplikasi.',
      },
      {
        name: 'Import Guru & Pegawai',
        tag: 'Impor Massal PTK',
        description:
          'Fasilitas unggah massal akun dan atribut kepegawaian tenaga pendidik maupun kependidikan secara otomatis.',
      },
      {
        name: 'Permintaan Reset Password',
        tag: 'Keamanan Akun Mandiri',
        description:
          'Antrean verifikasi keamanan bagi siswa, guru, atau orang tua yang mengajukan pemulihan kata sandi mandiri melalui aplikasi mobile maupun web.',
      },
    ],
  },
  {
    number: '02',
    id: 'modul-02',
    groupName: 'Presensi & Perizinan',
    subtitle: 'Kehadiran Geofencing GPS, Face Cam & Alur Izin Tanpa Kertas',
    overview:
      'Grup modul unggulan yang memangkas waktu presensi dari 15–20 menit manual menjadi 1–2 menit via aplikasi mobile, lengkap dengan validasi radius koordinat sekolah dan swafoto kamera langsung.',
    Icon: CalendarClock,
    accentClass: 'bg-blue-50 text-blue-700 border-blue-200',
    items: [
      {
        name: 'Absensi Harian',
        tag: 'Live Feed Kehadiran',
        description:
          'Pantauan langsung presensi datang dan pulang seluruh kelas per tanggal, dilengkapi ringkasan status (Total Siswa, Hadir, Terlambat, Izin, Sakit, Alpa, Dispensasi), jam presensi presisi hingga detik, serta foto selfie verifikasi kamera langsung.',
      },
      {
        name: 'Rekap & Laporan Presensi',
        tag: 'Ekspor Excel & PDF',
        description:
          'Generator matriks rekapitulasi kehadiran harian, bulanan, dan semester per rombel dengan multi-filter yang siap dicetak maupun diekspor ke Excel dan PDF resmi ber-KOP sekolah.',
      },
      {
        name: 'Izin / Sakit / Dispensasi',
        tag: 'Pengajuan & Persetujuan Daring',
        description:
          'Alur pengajuan ketidakhadiran online langsung dari aplikasi mobile lengkap dengan lampiran foto surat keterangan dokter atau surat tugas dispensasi lomba/kegiatan.',
      },
      {
        name: 'Izin Pulang Awal',
        tag: 'Early Checkout + Barcode Pass',
        description:
          'Sistem persetujuan digital bagi siswa yang harus meninggalkan sekolah sebelum jam KBM berakhir, diverifikasi Guru Piket dan menerbitkan Barcode Gate Pass untuk dipindai petugas keamanan gerbang.',
      },
      {
        name: 'Lupa Presensi',
        tag: 'Koreksi Presensi Berjenjang',
        description:
          'Mekanisme pengajuan koreksi jam datang atau pulang yang terlewat oleh siswa dengan verifikasi Wali Kelas/Admin agar data rekap kehadiran tetap akurat dan akuntabel.',
      },
      {
        name: 'Pengaturan Waktu Presensi',
        tag: 'Aturan Jam & Toleransi',
        description:
          'Konfigurasi jendela waktu absen datang, batas toleransi keterlambatan, jam kepulangan per hari, serta penandaan status alpa otomatis apabila melewati batas jam KBM.',
      },
      {
        name: 'Lokasi Presensi (GPS)',
        tag: 'Geofencing Anti-Mock GPS',
        description:
          'Pengaturan titik koordinat lintang–bujur area kampus SMAN 1 Gianyar beserta radius meter yang diizinkan dan proteksi deteksi lokasi palsu (anti-Fake GPS).',
      },
      {
        name: 'Hari Libur & Sekolah Khusus',
        tag: 'Kalender Hari Efektif',
        description:
          'Manajemen daftar hari raya, cuti bersama, dan hari kegiatan khusus agar mesin presensi otomatis menyesuaikan kewajiban absen harian warga sekolah.',
      },
    ],
  },
  {
    number: '03',
    id: 'modul-03',
    groupName: 'Kesiswaan & Karakter',
    subtitle: 'SIPINTER Karakter, Kartu Pelajar Digital QR & E-Voting OSIS',
    overview:
      'Menggabungkan pembinaan karakter objektif berbasis poin (apresiasi & pelanggaran), digitalisasi Kartu Pelajar berstandar keamanan UUID, absensi acara sekolah, hingga demokrasi pemilihan OSIS/MPK bebas kertas.',
    Icon: ShieldCheck,
    accentClass: 'bg-indigo-50 text-indigo-700 border-indigo-200',
    items: [
      {
        name: 'Catatan Karakter (SIPINTER)',
        tag: 'Pembinaan & Konseling BK',
        description:
          'Sistem Informasi Pembinaan Karakter untuk mencatat poin apresiasi perilaku positif maupun indikasi pelanggaran tata tertib secara objektif, terintegrasi ke Bimbingan Konseling (BK), dan pemicu surat peringatan bertahap (SP1/SP2/SP3).',
      },
      {
        name: 'Tata Tertib Sekolah',
        tag: 'Pedoman Digital Transparan',
        description:
          'Buku pedoman peraturan resmi sekolah dan bobot poin kedisiplinan digital yang dapat diakses secara transparan oleh siswa dan orang tua melalui aplikasi.',
      },
      {
        name: 'Cetak Kartu Pelajar',
        tag: 'Kartu 2 Sisi & QR Token UUID',
        description:
          'Generator Kartu Pelajar Digital 2 sisi (animasi Flip 3D di aplikasi) sekaligus cetak PDF ber-header Aksara Bali, TTD & stempel Kepsek, serta QR Code ber-Token UUID Acak untuk verifikasi keabsahan publik tanpa login.',
      },
      {
        name: 'Absensi QR Kegiatan',
        tag: 'Scanner QR Acara Sekolah',
        description:
          'Sistem presensi kilat berbasis pemindaian QR Kartu Pelajar untuk apel, upacara bendera, persembahyangan, seminar, dan agenda besar sekolah.',
      },
      {
        name: 'Sesi E-Voting OSIS',
        tag: 'Pemilu Digital + Quick Count',
        description:
          'Platform pemilihan Ketua & Pengurus OSIS/MPK tanpa kertas berbasis prinsip 1 pemilih 1 token suara terenkripsi, lengkap dengan grafik Quick Count real-time.',
      },
      {
        name: 'Pengaturan E-Voting',
        tag: 'Kandidat, DPT & Bilik Suara',
        description:
          'Panel konfigurasi profil pasangan calon, visi-misi, Daftar Pemilih Tetap (DPT), serta jadwal buka–tutup bilik pemungutan suara digital.',
      },
      {
        name: 'Kategori Karakter (SIPINTER)',
        tag: 'Master Bobot Poin',
        description:
          'Master klasifikasi jenis perilaku teladan/positif dan jenis pelanggaran beserta bobot poin standar sebagai rujukan pencatatan guru dan piket.',
      },
    ],
  },
  {
    number: '04',
    id: 'modul-04',
    groupName: 'Prestasi & Ekstrakurikuler',
    subtitle: 'Kurasi Kejuaraan Siswa & Manajemen Unit Ekskul',
    overview:
      'Merekam seluruh pencapaian lomba siswa serta aktivitas pengembangan bakat ekstrakurikuler dari pendaftaran anggota, verifikasi piagam oleh Wakasek Kesiswaan, hingga rekap nilai rapor.',
    Icon: Trophy,
    accentClass: 'bg-amber-50 text-amber-800 border-amber-200',
    items: [
      {
        name: 'Verifikasi Prestasi',
        tag: 'Kurasi Piagam & Poin Positif',
        description:
          'Alur kurasi pengajuan prestasi akademik & non-akademik dari siswa (disertai bukti piagam/medali tingkat Kabupaten hingga Internasional) untuk diverifikasi Wakasek Kesiswaan dan otomatis menambah poin positif.',
      },
      {
        name: 'Rekap & Laporan Prestasi',
        tag: 'Portofolio Juara Sekolah',
        description:
          'Buku induk dan rekapitulasi pencapaian juara siswa SMAN 1 Gianyar yang siap diekspor untuk akreditasi sekolah, pelaporan dinas, dan dokumentasi apresiasi.',
      },
      {
        name: 'Kategori Prestasi',
        tag: 'Klasifikasi Lomba & Jenjang',
        description:
          'Pengaturan bidang kejuaraan (Sains/OSN, Olahraga/O2SN, Seni/FLS2N, Riset, Bahasa, Kepemimpinan) beserta jenjang tingkatan dan poin penghargaannya.',
      },
      {
        name: 'Data Ekstrakurikuler',
        tag: 'Unit Bakat & Minat',
        description:
          'Manajemen daftar ekstrakurikuler DOSMAN lengkap dengan penetapan guru pembina/pelatih, jadwal latihan rutin, dan kapasitas anggota.',
      },
      {
        name: 'Persetujuan Anggota Ekskul',
        tag: 'Validasi Pembina Ekskul',
        description:
          'Alur seleksi dan persetujuan pendaftaran ekstrakurikuler yang dipilih siswa langsung melalui akun pembina masing-masing ekskul.',
      },
      {
        name: 'Laporan Ekstrakurikuler',
        tag: 'Evaluasi & Keaktifan',
        description:
          'Rekapitulasi kehadiran latihan, jurnal kegiatan ekstrakurikuler, dan evaluasi keaktifan anggota untuk dukungan penilaian rapor.',
      },
      {
        name: 'Import Anggota Ekskul',
        tag: 'Pemetaan Massal Ekskul',
        description:
          'Utilitas pemetaan keanggotaan ekstrakurikuler siswa dalam jumlah besar secara instan melalui berkas spreadsheet.',
      },
    ],
  },
  {
    number: '05',
    id: 'modul-05',
    groupName: 'Kurikulum & Akademik',
    subtitle: 'Master Jadwal Timetables, Jurnal KBM Paperless, Nilai & Guru Wali',
    overview:
      'Pusat operasional pembelajaran Kurikulum Merdeka yang mengotomasi impor jadwal Excel dari 3–5 hari kerja menjadi kurang dari 5 menit, dilengkapi jurnal mengajar guru dan pendampingan Guru Wali.',
    Icon: BookOpen,
    accentClass: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    items: [
      {
        name: 'Mata Pelajaran',
        tag: 'Struktur Mapel Kurikulum',
        description:
          'Master struktur mata pelajaran Kurikulum Merdeka (Kelompok Umum, Pilihan Fase F, dan Muatan Lokal Bahasa Bali) beserta kode mapel.',
      },
      {
        name: 'Kalender Akademik',
        tag: 'Agenda Semester & Asesmen',
        description:
          'Penjadwalan agenda akademik tahunan (awal tahun ajaran, pekan asesmen sumatif, pembagian rapor, dan libur semester) yang tampil langsung di ponsel siswa dan guru.',
      },
      {
        name: 'Jadwal Pelajaran',
        tag: 'Pemetaan KBM Harian',
        description:
          'Pemetaan jadwal belajar mengajar harian per kelas, alokasi jam pelajaran, ruang belajar, serta guru pengampu secara terpusat.',
      },
      {
        name: 'Jadwal Per Guru',
        tag: 'Matriks Beban Mengajar',
        description:
          'Tampilan khusus distribusi jam mengajar masing-masing pendidik untuk memastikan jadwal terorganisasi tanpa bentrok jam maupun ruang.',
      },
      {
        name: 'Import Jadwal',
        tag: 'Parser Excel < 5 Menit',
        description:
          'Mesin parser otomatis berkas master jadwal Excel (seperti keluaran aSc Timetables) yang memangkas waktu penyusunan jadwal dari 3–5 hari menjadi di bawah 5 menit.',
      },
      {
        name: 'Tujuan Pembelajaran',
        tag: 'Bank TP Kurikulum Merdeka',
        description:
          'Bank rumusan Tujuan Pembelajaran (TP) per mata pelajaran dan fase sebagai acuan terstruktur pengisian jurnal KBM serta penilaian kompetensi.',
      },
      {
        name: 'Jurnal Mengajar',
        tag: 'Jurnal KBM Paperless',
        description:
          'Dokumentasi pembelajaran harian di kelas oleh guru (topik/TP yang diajarkan, catatan kelas, dan presensi siswa per jam pelajaran) yang juga dapat dipantau kehadirannya oleh siswa.',
      },
      {
        name: 'Nilai Siswa',
        tag: 'Formatif & Sumatif',
        description:
          'Pengelolaan nilai formatif, sumatif lingkup materi, dan sumatif akhir semester untuk pemantauan progres belajar peserta didik secara berkala.',
      },
      {
        name: 'Guru Wali',
        tag: 'Mentoring Akademik & Karakter',
        description:
          'Sistem pendampingan personal tempat setiap siswa dipetakan ke Guru Wali untuk sesi bimbingan, konsultasi akademik, dan pengawasan perkembangan holistik.',
      },
    ],
  },
  {
    number: '06',
    id: 'modul-06',
    groupName: 'Perpustakaan',
    subtitle: 'Katalog Koleksi, Sirkulasi QR & Bebas Pustaka Digital',
    overview:
      'Menghilangkan antrean berkas kertas bebas pustaka dengan sirkulasi buku terintegrasi Kartu Pelajar QR serta pelacakan indeks kunjungan literasi siswa per kelas.',
    Icon: ClipboardList,
    accentClass: 'bg-cyan-50 text-cyan-800 border-cyan-200',
    items: [
      {
        name: 'Katalog Buku',
        tag: 'Basis Data Koleksi & ISBN',
        description:
          'Pendataan koleksi buku cetak, fiksi, non-fiksi, dan referensi perpustakaan DOSMAN lengkap dengan kode ISBN, klasifikasi rak, dan stok eksemplar.',
      },
      {
        name: 'Peminjaman Buku',
        tag: 'Sirkulasi & Bebas Pustaka',
        description:
          'Pencatatan peminjaman, perpanjangan, dan pengembalian buku menggunakan Kartu Pelajar Digital serta otomasi verifikasi status Bebas Pustaka bagi siswa kelas akhir.',
      },
      {
        name: 'Kunjungan Perpustakaan',
        tag: 'Buku Tamu Scan QR',
        description:
          'Pencatatan kehadiran pengunjung perpustakaan melalui pemindaian QR Kartu Pelajar untuk merekam trafik literasi harian secara akurat.',
      },
      {
        name: 'Laporan Peminjaman',
        tag: 'Statistik Sirkulasi Buku',
        description:
          'Rekapitulasi buku terfavorit, daftar keterlambatan pengembalian, dan tren peminjaman bulanan perpustakaan.',
      },
      {
        name: 'Laporan Kunjungan',
        tag: 'Indeks Literasi Siswa',
        description:
          'Analitik tingkat kunjungan per rombel dan jenjang sebagai tolok ukur partisipasi budaya literasi warga sekolah.',
      },
    ],
  },
  {
    number: '07',
    id: 'modul-07',
    groupName: 'Sarana & Prasarana',
    subtitle: 'Inventaris Aset Ber-QR, Peminjaman Mandiri & Ticketing Kerusakan',
    overview:
      'Memastikan setiap aset sarana prasarana tercatat rapi hingga tingkat ruangan, dapat dipinjam mandiri via scan QR di aplikasi mobile, serta memiliki alur pelaporan kerusakan bergambar.',
    Icon: Building2,
    accentClass: 'bg-violet-50 text-violet-700 border-violet-200',
    items: [
      {
        name: 'Inventaris Aset',
        tag: 'Label QR Code Per Unit',
        description:
          'Pendataan menyeluruh barang milik sekolah (proyektor, perangkat lab, komputer, audio, perlengkapan olahraga) lengkap dengan label QR Code aset dan status kelayakan.',
      },
      {
        name: 'Ruangan',
        tag: 'Master Ruang & Penanggung Jawab',
        description:
          'Master data ruang kelas, laboratorium, aula, ruang guru, dan fasilitas sekolah beserta penanggung jawab dan inventaris di dalamnya.',
      },
      {
        name: 'Merek Aset',
        tag: 'Standarisasi Perangkat',
        description:
          'Basis data merek/pabrikan peralatan untuk memudahkan pelacakan spesifikasi teknis dan riwayat garansi.',
      },
      {
        name: 'Peminjaman Aset',
        tag: 'Pinjam Mandiri Scan QR',
        description:
          'Layanan peminjaman alat penunjang KBM oleh siswa maupun guru cukup dengan memindai QR Code pada barang melalui aplikasi Flutter HP.',
      },
      {
        name: 'Barang Keluar',
        tag: 'Distribusi Barang Habis Pakai',
        description:
          'Pencatatan keluar-masuk barang habis pakai (ATK, perlengkapan operasional, logistik acara) agar stok gudang sarpras terkendali.',
      },
      {
        name: 'Laporan Kerusakan',
        tag: 'Ticketing Foto Bukti',
        description:
          'Kanal pelaporan cepat dari siswa/guru di aplikasi mobile disertai foto bukti jika ada fasilitas kelas rusak, lengkap dengan status penanganannya.',
      },
      {
        name: 'Log Perawatan',
        tag: 'Riwayat Pemeliharaan',
        description:
          'Catatan pemeliharaan berkala dan perbaikan aset maupun infrastruktur gedung sekolah secara historis.',
      },
    ],
  },
  {
    number: '08',
    id: 'modul-08',
    groupName: 'Humas & Dokumen',
    subtitle: 'Siaran Push Notification, Agenda & Generator KOP Surat Resmi',
    overview:
      'Menghubungkan informasi kehumasan sekolah seketika ke layar ponsel warga sekolah serta menyediakan generator KOP Naskah Dinas berstandar Pergub Bali No. 80 Tahun 2018.',
    Icon: Megaphone,
    accentClass: 'bg-rose-50 text-rose-700 border-rose-200',
    items: [
      {
        name: 'Pengumuman',
        tag: 'Siaran Push Notification FCM',
        description:
          'Publikasi pengumuman resmi sekolah yang otomatis mengirim notifikasi push real-time ke aplikasi ponsel siswa, guru, dan orang tua sesuai sasaran penerima.',
      },
      {
        name: 'Agenda Sekolah',
        tag: 'Jadwal Kegiatan Kehumasan',
        description:
          'Informasi agenda kegiatan sekolah, rapat komite/orang tua, perayaan hari besar, dan event tahunan DOSMAN.',
      },
      {
        name: 'Galeri & Kegiatan',
        tag: 'Dokumentasi Visual',
        description:
          'Kurasi foto dokumentasi aktivitas sekolah yang tersinkronisasi langsung dengan tampilan aplikasi.',
      },
      {
        name: 'Download KOP Surat',
        tag: 'Standar Aksara Bali Vimala',
        description:
          'Pusat unduhan dan pratinjau KOP Naskah Dinas Resmi SMAN 1 Gianyar (A4 Portrait & Landscape ber-Aksara Bali Vimala) untuk keseragaman seluruh dokumen dan laporan PDF.',
      },
    ],
  },
  {
    number: '09',
    id: 'modul-09',
    groupName: 'Pengaturan & Sistem',
    subtitle: 'Kontrol Rilis Aplikasi, Keamanan Data & Audit Trail Menyeluruh',
    overview:
      'Lapisan tata kelola teknis paling bawah pada sidebar yang menjaga stabilitas rilis aplikasi Android/iOS, mengunci integritas biodata siswa, dan mencatat jejak audit seluruh aktivitas sistem.',
    Icon: Settings,
    accentClass: 'bg-slate-100 text-slate-800 border-slate-300',
    items: [
      {
        name: 'Force Update Aplikasi',
        tag: 'Kontrol Versi Android & iOS',
        description:
          'Kontrol versi minimum aplikasi mobile dari jarak jauh untuk memastikan seluruh siswa, guru, dan orang tua selalu menjalankan rilis terbaru yang aman.',
      },
      {
        name: 'Kunci Profil Siswa',
        tag: 'Profile Lock Biodata',
        description:
          'Saklar pengaman data induk untuk membuka jendela pembaruan biodata mandiri di awal semester dan menguncinya kembali setelah diverifikasi.',
      },
      {
        name: 'Pembersihan Storage',
        tag: 'Optimasi Ruang Server',
        description:
          'Utilitas pemeliharaan ruang penyimpanan server secara terukur terhadap berkas sementara demi menjaga performa sistem tetap responsif.',
      },
      {
        name: 'Audit Log Aktivitas',
        tag: 'Jejak Audit Keamanan',
        description:
          'Rekam jejak menyeluruh yang mencatat setiap perubahan data penting (siapa melakukan apa, kapan, dan dari perangkat mana) demi akuntabilitas penuh.',
      },
    ],
  },
];

const BEFORE_AFTER = [
  {
    metric: 'Waktu Presensi KBM',
    before: 'Terbuang 15–20 menit per kelas di awal jam',
    after: '1–2 menit via Mobile Geolocation & Face Cam',
  },
  {
    metric: 'Pemantauan Orang Tua',
    before: 'Pasif & baru tahu saat pemanggilan/rapor',
    after: 'Realtime 24/7 (Absen, SIPINTER, & Prestasi)',
  },
  {
    metric: 'Penyusunan Master Jadwal',
    before: '3–5 hari kerja penyusunan manual',
    after: '< 5 menit via Auto-Import Excel Timetables',
  },
  {
    metric: 'Izin & Bebas Pustaka',
    before: 'Antre panjang & berkas kertas berlapis',
    after: '100% Digital, QR Gate Pass & Paperless',
  },
];

export default async function SimakDosmanShowcasePage() {
  const [settings, menus] = await Promise.all([
    getSiteSettings(),
    Promise.resolve(getMenuTree()),
  ]);

  const totalSubmodules = ADMIN_SIDEBAR_MODULES.reduce(
    (sum, grp) => sum + grp.items.length,
    0
  );

  return (
    <div className="min-h-screen flex flex-col bg-white">
      <SiteHeader settings={settings} menus={menus} />

      <main className="flex-1">
        {/* A. Hero Halaman Aplikasi — Tema Light Megah Selaras Website */}
        <section className="relative isolate overflow-hidden bg-white border-b border-slate-200/80 py-12 sm:py-16 lg:py-20">
          <div
            aria-hidden="true"
            className="absolute inset-0 -z-10 pointer-events-none bg-[radial-gradient(ellipse_at_top,#EBF7FF_0%,#F8FBFF_55%,#FFFFFF_100%)]"
          />
          <div
            aria-hidden="true"
            className="absolute inset-0 -z-10 pointer-events-none bg-patra-light opacity-75"
            style={{
              maskImage: 'radial-gradient(ellipse at center, black 25%, transparent 80%)',
              WebkitMaskImage: 'radial-gradient(ellipse at center, black 25%, transparent 80%)',
            }}
          />

          <div className="max-w-7xl mx-auto px-4">
            {/* Breadcrumb */}
            <div className="flex flex-wrap items-center justify-between gap-4 mb-8">
              <nav aria-label="Breadcrumb" className="flex items-center gap-2 text-xs sm:text-sm text-slate-500">
                <Link href="/" className="hover:text-brand-blue font-medium transition-colors">
                  Beranda
                </Link>
                <span>/</span>
                <span className="text-slate-400">Aplikasi Pendukung</span>
                <span>/</span>
                <span className="font-semibold text-brand-blue-dark">SIMAK DOSMAN</span>
              </nav>

              <Link
                href="/#konten"
                className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-semibold text-brand-blue-dark hover:text-brand-blue transition-colors"
              >
                <ArrowLeft className="w-4 h-4" />
                <span>Kembali ke Beranda</span>
              </Link>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
              {/* Kolom Kiri: Identitas & Deskripsi Eksekutif */}
              <div className="lg:col-span-7 space-y-6">
                <div className="flex items-center gap-4">
                  <img
                    src="/images/simak/app-icon.webp?v=2"
                    alt="Logo Aplikasi SIMAK DOSMAN"
                    width={84}
                    height={84}
                    className="w-16 h-16 sm:w-20 sm:h-20 rounded-2xl bg-white border border-slate-200/80 p-1 shadow-[0_12px_30px_rgba(6,26,46,0.14)] ring-2 ring-brand-gold/40 shrink-0 object-contain"
                  />
                  <div>
                    <p
                      lang="ban"
                      className="font-bali text-brand-night text-xl sm:text-2xl leading-tight"
                    >
                      {'\u1B5E\u1B0F\u1B32\u1B44 \u1B0F\u1B2B\u1B44 \u1B05\u1B5E \u1B26\u1B42\u1B15\u1B42\u1B2D\u1B36 \u1B5E\u1B51\u1B5E \u1B15\u1B44\u1B2C\u1B1C\u1B03'}
                    </p>
                    <p className="text-xs font-bold uppercase tracking-[0.2em] text-brand-gold-dark mt-0.5">
                      SMA Negeri 1 Gianyar • Ekosistem Digital Terpadu
                    </p>
                  </div>
                </div>

                <div className="space-y-3">
                  <h1 className="font-display font-extrabold text-3xl sm:text-5xl lg:text-[3.25rem] leading-[1.08] text-royal-gradient tracking-tight">
                    SIMAK DOSMAN
                  </h1>
                  <p className="font-display text-base sm:text-lg font-semibold text-brand-blue-dark">
                    Sistem Informasi Manajemen Anak Kolektif Dosman
                  </p>
                  <p className="text-sm sm:text-base text-slate-600 leading-relaxed max-w-2xl">
                    Platform manajemen sekolah modern berbasis <strong>Web Admin &amp; PWA</strong> serta <strong>Aplikasi Mobile Native Flutter</strong> (tersedia resmi di Google Play Store &amp; Apple App Store). Dirancang untuk menyatukan 4 portal pengguna—<strong>Admin, Guru, Siswa, dan Orang Tua</strong>—dalam satu alur kerja presensi GPS, pembinaan karakter, kurikulum, perpustakaan, sarpras QR, hingga demokrasi sekolah yang 100% paperless.
                  </p>
                </div>

                <div className="flex flex-wrap gap-2">
                  {[
                    'Web & Native Flutter (Android / iOS)',
                    '4 Portal Multi-Role Terpadu',
                    'Geofencing GPS & Face Cam',
                    'QR Token UUID Unguessable',
                    'Push Notifikasi Real-Time (FCM)',
                  ].map((chip) => (
                    <span
                      key={chip}
                      className="inline-flex items-center gap-1.5 rounded-full bg-white border border-brand-blue/20 px-3.5 py-1.5 text-xs font-semibold text-brand-night shadow-sm"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5 text-brand-blue" />
                      <span>{chip}</span>
                    </span>
                  ))}
                </div>

                <div className="flex flex-wrap items-center gap-3 pt-1">
                  <a
                    href="https://sims.sman1-gianyar.sch.id/"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 rounded-full bg-gradient-to-r from-brand-blue-dark via-brand-blue to-brand-blue-light text-white font-bold px-6 py-3 text-sm shadow-[0_10px_25px_rgba(1,146,220,0.30)] hover:shadow-[0_14px_30px_rgba(1,146,220,0.42)] hover:-translate-y-0.5 transition-all"
                  >
                    <span>Buka Portal Web SIMAK DOSMAN</span>
                    <ArrowUpRight className="w-4 h-4" />
                  </a>
                  <a
                    href="#tampilan-mobile"
                    className="glass-light rounded-full px-5 py-3 text-sm font-bold text-brand-night hover:border-brand-blue/40 hover:bg-brand-blue/5 transition-colors"
                  >
                    Tampilan Mobile Flutter
                  </a>
                  <a
                    href="#modul-admin"
                    className="glass-light rounded-full px-5 py-3 text-sm font-bold text-brand-blue-dark hover:border-brand-gold-dark hover:bg-brand-gold/10 transition-colors"
                  >
                    Bedah {totalSubmodules} Modul Admin
                  </a>
                </div>
              </div>

              {/* Kolom Kanan: Dual Smartphone Mockup Hero */}
              <div className="lg:col-span-5 flex flex-col items-center">
                <div className="relative flex items-center justify-center py-4 w-full">
                  <div
                    aria-hidden="true"
                    className="absolute w-72 h-72 rounded-full bg-brand-blue/15 blur-3xl -z-10"
                  />
                  {/* Ponsel Belakang: Login */}
                  <div className="w-[165px] sm:w-[190px] rounded-[30px] border-[7px] border-brand-night bg-brand-night shadow-xl overflow-hidden -rotate-6 -translate-x-5 translate-y-4">
                    <div aria-hidden="true" className="mx-auto my-1 h-1 w-10 rounded-full bg-slate-700" />
                    <img
                      src="/images/simak/mobile-login.webp"
                      alt="Layar Login SIMAK DOSMAN"
                      className="w-full h-auto block rounded-[22px]"
                    />
                  </div>
                  {/* Ponsel Depan: Beranda Siswa */}
                  <div className="w-[185px] sm:w-[215px] rounded-[34px] border-[8px] border-brand-night bg-brand-night shadow-[0_28px_60px_rgba(6,26,46,0.28)] overflow-hidden rotate-2 translate-x-4 z-10 ring-1 ring-brand-gold/40">
                    <div aria-hidden="true" className="mx-auto my-1 h-1.5 w-12 rounded-full bg-slate-700" />
                    <img
                      src="/images/simak/mobile-beranda.webp"
                      alt="Layar Beranda Siswa SIMAK DOSMAN"
                      className="w-full h-auto block rounded-[24px]"
                    />
                  </div>
                </div>

                {/* Lencana Distribusi Resmi Store */}
                <div className="mt-3 flex flex-wrap justify-center gap-2.5 text-xs">
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-brand-night text-white px-4 py-1.5 font-semibold shadow-sm">
                    <Smartphone className="w-3.5 h-3.5 text-brand-gold" />
                    <span>Google Play Store • Rating 4.5★</span>
                  </span>
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-slate-100 border border-slate-200 text-brand-night px-4 py-1.5 font-semibold">
                    <Sparkles className="w-3.5 h-3.5 text-brand-blue" />
                    <span>Apple App Store • Education</span>
                  </span>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* B. Showcase Interaktif Tampilan Mobile Flutter HP */}
        <SimakShowcaseClient />

        {/* C. Dampak Nyata (Before vs After Transformasi Digital) */}
        <section className="py-16 bg-gradient-to-b from-[#F4FAFF] to-white border-b border-slate-200/80">
          <div className="max-w-7xl mx-auto px-4">
            <div className="text-center max-w-2xl mx-auto mb-10 space-y-2.5">
              <span className="inline-block text-xs font-bold uppercase tracking-widest text-brand-gold-dark bg-brand-gold/15 border border-brand-gold/30 px-3.5 py-1 rounded-full">
                Dampak Implementasi
              </span>
              <h2 className="font-display text-2xl sm:text-3xl font-bold text-brand-night">
                Transformasi Operasional SMAN 1 Gianyar
              </h2>
              <p className="text-sm text-slate-600">
                Perbandingan nyata efisiensi tata kelola sekolah sebelum dan sesudah penerapan ekosistem SIMAK DOSMAN.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
              {BEFORE_AFTER.map((row) => (
                <div
                  key={row.metric}
                  className="bg-white rounded-2xl border border-slate-200/90 p-5 shadow-sm flex flex-col justify-between gap-4"
                >
                  <h3 className="font-bold text-brand-night text-base border-b border-slate-100 pb-2.5">
                    {row.metric}
                  </h3>
                  <div className="space-y-3 text-xs">
                    <div className="rounded-xl bg-rose-50/70 border border-rose-100 p-3">
                      <div className="font-bold text-rose-700 uppercase tracking-wider text-[10px] mb-1">
                        Sebelum Digitalisasi
                      </div>
                      <p className="text-slate-700 leading-relaxed">{row.before}</p>
                    </div>
                    <div className="rounded-xl bg-emerald-50/80 border border-emerald-200/80 p-3">
                      <div className="font-bold text-emerald-700 uppercase tracking-wider text-[10px] mb-1">
                        Sesudah SIMAK DOSMAN
                      </div>
                      <p className="text-brand-night font-semibold leading-relaxed">{row.after}</p>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* D. Penjelasan Runut Lengkap Sidebar Admin (Dari Paling Atas ke Paling Bawah) */}
        <section id="modul-admin" className="py-16 sm:py-20 bg-[#F8FBFF] scroll-mt-28">
          <div className="max-w-7xl mx-auto px-4">
            <div className="text-center max-w-3xl mx-auto mb-12 space-y-3">
              <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-widest text-brand-blue-dark bg-brand-blue/10 border border-brand-blue/20 px-3.5 py-1.5 rounded-full">
                <Layers className="w-3.5 h-3.5 text-brand-blue" />
                <span>Dokumentasi Arsitektur Panel Admin</span>
              </span>
              <h2 className="font-display text-2xl sm:text-4xl font-bold text-brand-night">
                Penjelasan Lengkap Modul Aplikasi
              </h2>
              <p className="text-sm sm:text-base text-slate-600">
                Disusun runut mulai dari menu paling atas hingga paling bawah pada Sidebar Panel <strong>Admin Dosman</strong>—mencakup <strong>Dashboard Eksekutif</strong> dan <strong>9 Grup Navigasi ({totalSubmodules} modul &amp; fitur)</strong>.
              </p>
              <div className="ornament-divider-light justify-center pt-1">
                <span />
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
              {/* Daftar Navigasi Sidebar Sticky (Kiri) */}
              <aside className="lg:col-span-4 lg:sticky lg:top-28 bg-white rounded-3xl border border-slate-200/90 p-5 shadow-sm space-y-3">
                <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                  <div>
                    <div className="text-xs font-bold uppercase tracking-wider text-brand-blue-dark">
                      Urutan Sidebar Admin
                    </div>
                    <div className="text-xs text-slate-500">
                      Atas ke Bawah • {totalSubmodules} Fitur Terdaftar
                    </div>
                  </div>
                  <Compass className="w-5 h-5 text-brand-gold-dark" />
                </div>

                <nav aria-label="Daftar Modul Admin SIMAK DOSMAN" className="space-y-1.5">
                  {ADMIN_SIDEBAR_MODULES.map((grp) => (
                    <a
                      key={grp.id}
                      href={`#${grp.id}`}
                      className="group flex items-center justify-between gap-2 rounded-xl px-3 py-2 text-xs sm:text-sm font-medium text-slate-700 hover:bg-brand-blue/[0.07] hover:text-brand-blue-dark transition-colors"
                    >
                      <span className="flex items-center gap-2.5 min-w-0">
                        <span className="font-mono text-[11px] font-bold px-2 py-0.5 rounded-md bg-slate-100 text-brand-night group-hover:bg-brand-blue group-hover:text-white transition-colors shrink-0">
                          {grp.number}
                        </span>
                        <span className="truncate font-semibold">{grp.groupName}</span>
                      </span>
                      <span className="text-[11px] font-semibold text-slate-400 group-hover:text-brand-blue shrink-0">
                        {grp.items.length}
                      </span>
                    </a>
                  ))}
                </nav>
              </aside>

              {/* Konten Penjelasan Runut 00 -> 09 (Kanan) */}
              <div className="lg:col-span-8 space-y-6">
                {ADMIN_SIDEBAR_MODULES.map((grp) => {
                  const GroupIcon = grp.Icon;
                  return (
                    <article
                      key={grp.id}
                      id={grp.id}
                      className="bg-white rounded-3xl border border-slate-200/90 p-6 sm:p-8 shadow-sm scroll-mt-28 space-y-5"
                    >
                      <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 border-b border-slate-100 pb-5">
                        <div className="flex items-start gap-4">
                          <div
                            className={`w-12 h-12 rounded-2xl border flex items-center justify-center shrink-0 ${grp.accentClass}`}
                          >
                            <GroupIcon className="w-6 h-6" />
                          </div>
                          <div className="space-y-1">
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="font-mono text-xs font-bold px-2.5 py-0.5 rounded-full bg-brand-night text-brand-gold-light">
                                Bagian {grp.number}
                              </span>
                              <span className="text-xs font-semibold text-slate-500">
                                {grp.subtitle}
                              </span>
                            </div>
                            <h3 className="font-display text-xl sm:text-2xl font-bold text-brand-night">
                              {grp.groupName}
                            </h3>
                          </div>
                        </div>

                        <span className="self-start text-xs font-bold px-3 py-1 rounded-full bg-slate-100 text-slate-700 shrink-0">
                          {grp.items.length} Submenu
                        </span>
                      </div>

                      <p className="text-sm text-slate-600 leading-relaxed">
                        {grp.overview}
                      </p>

                      <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                        {grp.items.map((item, idx) => (
                          <div
                            key={item.name}
                            className="rounded-2xl border border-slate-200/80 bg-[#FBFDFF] p-4 hover:border-brand-blue/40 hover:bg-white hover:shadow-sm transition-all space-y-2"
                          >
                            <div className="flex items-start justify-between gap-2">
                              <div className="flex items-center gap-2 min-w-0">
                                <span className="w-6 h-6 rounded-lg bg-brand-blue/10 text-brand-blue-dark font-bold text-xs flex items-center justify-center shrink-0">
                                  {idx + 1}
                                </span>
                                <h4 className="font-bold text-sm text-brand-night leading-snug">
                                  {item.name}
                                </h4>
                              </div>
                            </div>
                            <div className="text-[10.5px] font-bold uppercase tracking-wider text-brand-blue">
                              {item.tag}
                            </div>
                            <p className="text-xs text-slate-600 leading-relaxed">
                              {item.description}
                            </p>
                          </div>
                        ))}
                      </div>
                    </article>
                  );
                })}

                {/* Catatan Menu Profil Eksekutif */}
                <div className="rounded-3xl bg-gradient-to-r from-brand-night to-brand-deep text-white p-6 sm:p-8 shadow-lg flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6">
                  <div className="space-y-1.5">
                    <div className="text-xs font-bold uppercase tracking-widest text-brand-gold-light">
                      Menu Profil Administrator
                    </div>
                    <h3 className="font-display text-lg sm:text-xl font-bold">
                      Panduan Presentasi Fitur &amp; Portal Web Resmi
                    </h3>
                    <p className="text-xs sm:text-sm text-slate-300 max-w-xl">
                      Di menu profil pojok kanan atas Admin Dosman juga tersedia halaman khusus <em>Panduan Presentasi Fitur</em> sebagai ringkasan eksekutif saat pemaparan kepada Kepala Sekolah, Dinas Pendidikan, maupun orang tua siswa.
                    </p>
                  </div>
                  <a
                    href="https://sims.sman1-gianyar.sch.id/"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 rounded-full bg-gradient-to-r from-brand-gold to-brand-gold-light text-brand-ink font-bold px-5 py-3 text-sm shrink-0 shadow-lg hover:scale-105 transition-transform"
                  >
                    <span>Kunjungi SIMAK DOSMAN</span>
                    <ArrowUpRight className="w-4 h-4" />
                  </a>
                </div>
              </div>
            </div>
          </div>
        </section>
      </main>

      <SiteFooter settings={settings} />
    </div>
  );
}
