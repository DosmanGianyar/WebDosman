import React from 'react';
import Link from 'next/link';
import type { Metadata } from 'next';
import {
  ArrowLeft,
  ArrowUpRight,
  CheckCircle2,
  Compass,
  FileText,
  KeyRound,
  Layers,
  MonitorCheck,
  QrCode,
  ShieldAlert,
  Smartphone,
  Sparkles,
  Wifi,
} from 'lucide-react';
import SiteHeader from '@/components/SiteHeader';
import SiteFooter from '@/components/SiteFooter';
import ExamShowcaseClient from '@/components/ExamShowcaseClient';
import { getMenuTree, getSiteSettings } from '@/lib/data';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'EXAM DOSMAN — Sistem Ujian & Proctoring Anti-Curang SMAN 1 Gianyar',
  description:
    'EXAM DOSMAN: aplikasi ujian smartphone semi-offline (Android & iOS), live monitoring pengawas real-time, integrasi Moodle LMS, kode kirim darurat proktor, dan jaringan khusus ujian VLAN 250.',
};

interface ExamSubmodule {
  name: string;
  tag: string;
  description: string;
}

interface ExamModuleGroup {
  number: string;
  id: string;
  title: string;
  subtitle: string;
  overview: string;
  Icon: React.ComponentType<{ className?: string }>;
  accentClass: string;
  items: ExamSubmodule[];
}

const EXAM_MODULE_GROUPS: ExamModuleGroup[] = [
  {
    number: '01',
    id: 'exam-01',
    title: 'Aplikasi Mobile Ujian Siswa (Flutter Android & iOS)',
    subtitle: 'Mesin Ujian Semi-Offline, Lockdown & KaTeX Lokal',
    overview:
      'Aplikasi native yang dijalankan di perangkat Android maupun iPhone siswa untuk mengunduh paket soal terenkripsi, mengunci fokus layar selama asesmen berlangsung, dan mengamankan jawaban secara lokal sebelum dikirim ke server Moodle.',
    Icon: Smartphone,
    accentClass: 'bg-sky-50 text-brand-blue-dark border-sky-200',
    items: [
      {
        name: 'Login QR Kartu Peserta & Akun Moodle',
        tag: 'Autentikasi Cepat & Tervalidasi',
        description:
          'Siswa cukup memindai barcode pada Kartu Peserta Ujian atau masuk menggunakan akun Moodle resmi untuk mengambil daftar mata pelajaran ujian sesuai jadwal kelasnya.',
      },
      {
        name: 'Mesin Kuis Semi-Offline Terenkripsi',
        tag: 'Zero-Lag • Penyimpanan Lokal Aman',
        description:
          'Paket soal pilihan ganda beserta cache gambar diunduh sekaligus saat tombol Mulai Ujian ditekan dan disimpan terenkripsi di sqflite lokal—perpindahan soal berlangsung 0 ms tanpa terganggu fluktuasi sinyal Wi-Fi.',
      },
      {
        name: 'Renderer Rumus KaTeX Offline',
        tag: 'Matematika, Fisika & Kimia Presisi',
        description:
          'Bundel penampil notasi ilmiah dan rumus matematika KaTeX tertanam langsung di dalam aplikasi agar integral, limit, matriks, serta tabel akuntansi tetap tajam tanpa ketergantungan internet.',
      },
      {
        name: 'Penguncian Layar Penuh & Failsafe Auto-Unlock',
        tag: 'LockTask Android & Assessment Mode iOS',
        description:
          'Mengunci layar ujian selama durasi kuis berjalan dengan perlindungan timer otomatis (durasi kuis Moodle + 2 menit cadangan) sehingga siswa tidak pernah terjebak layar terkunci usai selesai ujian.',
      },
      {
        name: 'Deteksi Pelanggaran Berlapis',
        tag: 'Anti-Screenshot, Split-Screen & Floating App',
        description:
          'Secara aktif memblokir tangkapan/rekam layar, menolak mode layar terpisah maupun jendela mengambang, mendeteksi perangkat audio nirkabel (Bluetooth), serta mencatat perpindahan aplikasi di luar toleransi.',
      },
      {
        name: 'Resi Bukti Ujian Terkirim & Auto-Retry Submit',
        tag: 'Tanda Terima WITA & Anti-Gagal Kirim',
        description:
          'Apabila sinyal putus tepat saat menekan tombol selesai, jawaban tidak hilang melainkan otomatis dicoba kirim ulang setiap 5 detik dan menerbitkan resi bukti digital ber-ID tiket WITA permanen di HP.',
      },
    ],
  },
  {
    number: '02',
    id: 'exam-02',
    title: 'Dashboard Pengawas: Live Monitor Ujian (Tab 1)',
    subtitle: 'Pemantauan Real-Time Seluruh Ruang & Tingkat Kelas',
    overview:
      'Panel kendali web bagi guru pengawas dan proktor untuk memantau aktivitas seluruh peserta ujian secara langsung, melihat metrik kesiapan ruang, serta melakukan tindakan korektif terhadap sesi siswa dalam hitungan detik.',
    Icon: MonitorCheck,
    accentClass: 'bg-blue-50 text-blue-700 border-blue-200',
    items: [
      {
        name: '4 Kartu Metrik KPI Real-Time',
        tag: 'Siswa Terhubung • Mengerjakan • Standby • Dijeda',
        description:
          'Ringkasan visual jumlah siswa aktif di aplikasi, siswa yang sedang berada di dalam soal kuis, peserta standby di beranda, serta perangkat yang sedang terblokir/dijeda pengawas.',
      },
      {
        name: 'Mode Pantau Live vs Direktori Semua Akun',
        tag: 'Pemantauan Dinamis & Verifikasi Daftar Hadir',
        description:
          'Pengawas dapat beralih cepat antara daftar peserta yang sedang login aktif secara live dan direktori seluruh akun peserta terdaftar lengkap dengan status kehadiran ujian.',
      },
      {
        name: 'Pencarian & Multi-Filter Tingkat, Kelas & Status',
        tag: 'Kelas X / XI / XII • Cohort • Status Sesi',
        description:
          'Menyaring peserta berdasarkan nomor absen, nama, username/NIS, tingkat kelas, rombel (Cohort), hingga status sesi (Online, Sedang Kuis, Tidak Merespons >95 dtk, Standby, Dijeda).',
      },
      {
        name: 'Telemetri Heartbeat Ringan (app_ping)',
        tag: 'Pelacakan Aktif Tanpa Membebani Kuis',
        description:
          'Worker latar belakang mengirim sinyal ringan berkala beserta identitas kuis aktif agar pengawas mengetahui status peserta meskipun HP siswa sedang bekerja pada mode semi-offline.',
      },
      {
        name: 'Aksi Kendali Sesi Langsung',
        tag: 'Pause • Resume • Reset • Force Logout • Approve Exit',
        description:
          'Pengawas berwenang menjeda atau melanjutkan sesi siswa, mereset kunci sesi perangkat yang berganti HP karena kendala baterai, memaksa keluar akun, serta menyetujui permintaan keluar kuis.',
      },
    ],
  },
  {
    number: '03',
    id: 'exam-03',
    title: 'Penanganan Pelanggaran & Eskalasi (Tab 2)',
    subtitle: 'Tier 1 Device Block, Audit Pelanggaran & Automatic Suspend',
    overview:
      'Menggantikan pemblokiran statis yang kaku dengan sistem eskalasi dua tingkat yang objektif dan terintegrasi langsung ke status akun Moodle peserta ujian.',
    Icon: ShieldAlert,
    accentClass: 'bg-rose-50 text-brand-red border-rose-200',
    items: [
      {
        name: 'Perangkat Diblokir Sementara (Tier 1)',
        tag: 'Countdown Otomatis Saat Minimize / Gestur Ilegal',
        description:
          'Menangkap aktivitas mencurigakan seperti keluar aplikasi, menekan navigasi terlarang, atau percobaan screenshot lengkap dengan penghitung waktu mundur sebelum dieskalasi ke suspend akun.',
      },
      {
        name: 'Automatic Suspend Akun Moodle',
        tag: 'Proteksi Terpusat Sisi Server',
        description:
          'Pelanggaran berulang atau melewati batas toleransi otomatis menonaktifkan sementara akses akun ujian siswa di server Moodle sehingga kecurangan terhenti seketika.',
      },
      {
        name: 'Audit Detail Perangkat & Versi Aplikasi',
        tag: 'Jejak Forensik Pengawas',
        description:
          'Menampilkan model perangkat, versi aplikasi EXAM DOSMAN yang terpasang, alasan pelanggaran, email akun, serta stempel waktu kejadian secara akurat.',
      },
      {
        name: 'Pemulihan Terkontrol (Unsuspend Tunggal & Massal)',
        tag: 'Verifikasi Pengawas Ruang',
        description:
          'Setelah siswa mendapat klarifikasi atau pembinaan di ruang ujian, pengawas dapat mengaktifkan kembali akun satu per satu maupun mencentang beberapa siswa sekaligus.',
      },
    ],
  },
  {
    number: '04',
    id: 'exam-04',
    title: 'Password Keluar, Kode Darurat & Mode Jaringan (Tab 3)',
    subtitle: 'Otorisasi Keluar Ganda, Proctor Rescue Code & Saklar Wi-Fi',
    overview:
      'Menjamin tidak ada siswa keluar ruang ujian secara sepihak sekaligus memberi proktor instrumen penyelamatan darurat apabila ada HP peserta yang mengalami gangguan koneksi saat pengiriman jawaban.',
    Icon: KeyRound,
    accentClass: 'bg-amber-50 text-amber-800 border-amber-200',
    items: [
      {
        name: 'Password Keluar Terjadwal (Jadwal Kelas & Server)',
        tag: 'Otomatis Sesuai Sesi Ujian',
        description:
          'Konfigurasi kata sandi keluar yang otomatis aktif mengikuti jadwal mata pelajaran dan kelas di server sehingga siswa baru dapat keluar setelah waktu sesi terpenuhi.',
      },
      {
        name: 'Master Password Keluar Proktor',
        tag: 'Generator Acak 6-Digit & Input Manual',
        description:
          'Bekerja berdampingan dengan password terjadwal sebagai cadangan darurat proktor yang dapat diacak 6-digit, diubah manual, atau dikosongkan seketika untuk seluruh peserta.',
      },
      {
        name: 'Kode Kirim Darurat Proktor (Proctor Rescue Code)',
        tag: 'Penyelamatan Jawaban Terkunci > 30 Menit',
        description:
          'Kode khusus proktor untuk mengekstrak dan mengimpor paksa jawaban tersimpan lokal dari HP siswa yang terlambat kirim atau bermasalah jaringan agar nilainya tetap masuk aman ke Moodle.',
      },
      {
        name: 'Saklar Mode Akses Jaringan Ujian',
        tag: 'Lokal Wi-Fi EXAM DOSMAN vs Lokal + Internet',
        description:
          'Kontrol kebijakan terpusat untuk menentukan apakah aplikasi siswa hanya boleh terhubung lewat Wi-Fi lokal ujian di sekolah atau diizinkan memakai koneksi internet/kuota reguler.',
      },
      {
        name: 'Manajemen Password & QR Safe Exam Browser (SEB)',
        tag: 'Kompatibilitas Ujian Lab Komputer & Laptop',
        description:
          'Panel pengelolaan password keluar serta generasi konfigurasi QR Code Safe Exam Browser (SEB) bagi sesi ujian yang menggunakan perangkat komputer laboratorium atau laptop.',
      },
    ],
  },
  {
    number: '05',
    id: 'exam-05',
    title: 'Kartu Peserta QR, SOP & Plugin Backend Moodle (Tab 4 & Server)',
    subtitle: 'Ekosistem End-to-End & Satu Buku Nilai Moodle',
    overview:
      'Menghubungkan pencetakan kartu peserta ruang ujian, aturan tata tertib resmi, hingga dua plugin kustom di sisi server Moodle agar seluruh perangkat bermuara pada satu buku nilai yang sama.',
    Icon: QrCode,
    accentClass: 'bg-indigo-50 text-indigo-700 border-indigo-200',
    items: [
      {
        name: 'Generator Kartu Peserta Ujian A4 Ber-QR Barcode',
        tag: 'Siap Cetak Per Kelas / Ruang',
        description:
          'Halaman cetak kartu peserta ujian otomatis format A4 yang dilengkapi QR Barcode login terenkripsi sehingga siswa tinggal memindai kartu dari layar login.',
      },
      {
        name: 'Portal Aturan & SOP Ujian Terpadu',
        tag: 'Panduan Resmi Pengawas & Peserta',
        description:
          'Dokumentasi standar operasional prosedur penanganan kendala ujian, alur izin keluar, hingga langkah verifikasi bukti ujian bagi guru pengawas di setiap ruang.',
      },
      {
        name: 'Plugin Web Service (local_dosman_ujian)',
        tag: 'API Resmi Sisi Server Moodle',
        description:
          'Menyediakan endpoint REST aman (service dosman_ujian_mobile) untuk registrasi sesi, heartbeat pengawas, log aktivitas, manajemen kunci, serta verifikasi password keluar di sisi server.',
      },
      {
        name: 'Plugin Akses Kuis (quizaccess_dosmanexam)',
        tag: 'Kunci Akses & Penyatuan Gradebook',
        description:
          'Mengunci kuis Moodle agar hanya dapat dibuka melalui aplikasi resmi EXAM DOSMAN serta menyatukan nilai siswa Android (semi-offline) dan iOS (WebView) ke dalam satu Gradebook Moodle.',
      },
    ],
  },
  {
    number: '06',
    id: 'exam-06',
    title: 'Infrastruktur Jaringan Khusus Ujian (VLAN 250)',
    subtitle: 'Segmen BRIDGE-UJIAN-250 Berkapasitas 1.010+ Siswa Serentak',
    overview:
      'Arsitektur jaringan kampus yang memisahkan trafik ujian ke VLAN terisolasi tanpa cabut-pasang kabel, memblokir total akses AI/mesin pencari, dan menjaga Wi-Fi ponsel siswa tetap stabil.',
    Icon: Wifi,
    accentClass: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    items: [
      {
        name: 'Segmen Permanen VLAN 250 & Client Isolation',
        tag: 'Kapasitas 1.010+ Perangkat Serentak',
        description:
          'Jalur khusus ujian terpisah dari jaringan reguler tanpa bentrok IP, disertai isolasi antar-klien (Client Isolation) agar perangkat siswa di ruang ujian tidak dapat saling berkomunikasi.',
      },
      {
        name: 'DNS Statis Lokal & Fast-Reject Private DNS / QUIC',
        tag: 'Anti-Hang Timeout di HP Android',
        description:
          'Mengarahkan domain LMS langsung ke server lokal sekolah dan menolak cepat protokol Private DNS / QUIC sehingga ponsel siswa langsung terhubung mulus tanpa jeda loading panjang.',
      },
      {
        name: 'Whitelist Connectivity Check Multi-Merek HP',
        tag: 'Android, iOS, Samsung, Xiaomi, Oppo & Vivo',
        description:
          'Mengizinkan domain pengecekan koneksi bawaan sistem operasi ponsel agar perangkat mendeteksi status Wi-Fi tetap aktif dan tidak otomatis memutus koneksi ke jaringan ujian.',
      },
      {
        name: 'Firewall Isolasi Total (Blokir AI, Search Engine & Medsos)',
        tag: 'Fokus 100% Pada Server Ujian',
        description:
          'Selama terhubung ke SSID EXAM DOSMAN, lalu lintas menuju mesin pencari, asisten AI/ChatGPT, WhatsApp, YouTube, maupun situs eksternal lainnya diblokir penuh oleh firewall router.',
      },
    ],
  },
];

const EXAM_BEFORE_AFTER = [
  {
    metric: 'Ketahanan Sinyal Wi-Fi',
    before: 'Browser putus & gagal muat soal saat sinyal Wi-Fi melemah sesaat',
    after: 'Mode Semi-Offline: pindah soal 0 ms tanpa sinyal & auto-retry submit 5 dtk',
  },
  {
    metric: 'Keamanan & Anti-Curang',
    before: 'Rawan berpindah tab browser, split-screen, atau mengambil screenshot soal',
    after: 'LockTask / Assessment Mode, blokir screenshot, floating app & auto-suspend',
  },
  {
    metric: 'Isolasi Trafik Jaringan',
    before: 'Trafik ujian bercampur jaringan umum dan rentan akses situs/AI luar',
    after: 'VLAN 250 khusus (1.010+ siswa), Client Isolation & blokir total AI/medsos',
  },
  {
    metric: 'Kepastian Pengumpulan Nilai',
    before: 'Siswa khawatir jawaban belum terkirim dan pengawas sulit melacak bukti',
    after: 'Resi Bukti Ujian Terkirim WITA permanen + Kode Kirim Darurat Proktor',
  },
];

export default async function ExamDosmanShowcasePage() {
  const [settings, menus] = await Promise.all([
    getSiteSettings(),
    Promise.resolve(getMenuTree()),
  ]);

  const totalFeatures = EXAM_MODULE_GROUPS.reduce(
    (sum, grp) => sum + grp.items.length,
    0
  );

  return (
    <div className="min-h-screen flex flex-col bg-white">
      <SiteHeader settings={settings} menus={menus} />

      <main className="flex-1">
        {/* A. Hero Halaman EXAM DOSMAN */}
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
                <span className="font-semibold text-brand-blue-dark">EXAM DOSMAN</span>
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
              {/* Kiri: Identitas & Deskripsi Eksekutif */}
              <div className="lg:col-span-7 space-y-6">
                <div className="flex items-center gap-4">
                  <img
                    src="/images/exam-icon.webp"
                    alt="Logo Aplikasi EXAM DOSMAN"
                    width={84}
                    height={84}
                    className="w-16 h-16 sm:w-20 sm:h-20 rounded-2xl shadow-[0_12px_30px_rgba(6,26,46,0.20)] ring-2 ring-brand-gold/60 shrink-0 object-cover"
                  />
                  <div>
                    <p
                      lang="ban"
                      className="font-bali text-brand-night text-xl sm:text-2xl leading-tight"
                    >
                      {'\u1B5E\u1B0F\u1B32\u1B44 \u1B0F\u1B2B\u1B44 \u1B05\u1B5E \u1B26\u1B42\u1B15\u1B42\u1B2D\u1B36 \u1B5E\u1B51\u1B5E \u1B15\u1B44\u1B2C\u1B1C\u1B03'}
                    </p>
                    <p className="text-xs font-bold uppercase tracking-[0.2em] text-brand-gold-dark mt-0.5">
                      SMA Negeri 1 Gianyar • Sistem Asesmen &amp; Proctoring
                    </p>
                  </div>
                </div>

                <div className="space-y-3">
                  <h1 className="font-display font-extrabold text-3xl sm:text-5xl lg:text-[3.25rem] leading-[1.08] text-royal-gradient tracking-tight">
                    EXAM DOSMAN
                  </h1>
                  <p className="font-display text-base sm:text-lg font-semibold text-brand-blue-dark">
                    Sistem Ujian Berbasis Smartphone Semi-Offline &amp; Live Proctoring Terintegrasi Moodle
                  </p>
                  <p className="text-sm sm:text-base text-slate-600 leading-relaxed max-w-2xl">
                    Ekosistem asesmen digital resmi SMA Negeri 1 Gianyar yang memadukan <strong>Aplikasi Mobile Flutter (Android &amp; iOS)</strong>, <strong>Web Dashboard Live Proctoring Guru</strong>, serta <strong>Plugin Moodle Backend</strong> di atas jaringan khusus ujian berisolasi ketat (<em>VLAN 250</em>). Dirancang agar pelaksanaan SAS, ujian semester, hingga latihan TKA tetap lancar bebas gangguan sinyal sekaligus anti-kecurangan.
                  </p>
                </div>

                <div className="flex flex-wrap gap-2">
                  {[
                    'Mode Semi-Offline (0 ms)',
                    'KaTeX Rumus Matematika Lokal',
                    'QR Barcode Kartu Ujian',
                    'Live Monitoring & Auto-Suspend',
                    'Proctor Rescue Code & VLAN 250',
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
                    href="https://lms.sman1-gianyar.sch.id/"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 rounded-full bg-gradient-to-r from-brand-blue-dark via-brand-blue to-brand-blue-light text-white font-bold px-6 py-3 text-sm shadow-[0_10px_25px_rgba(1,146,220,0.30)] hover:shadow-[0_14px_30px_rgba(1,146,220,0.42)] hover:-translate-y-0.5 transition-all"
                  >
                    <span>Buka Portal LMS Ujian</span>
                    <ArrowUpRight className="w-4 h-4" />
                  </a>
                  <a
                    href="#tampilan-mobile"
                    className="glass-light rounded-full px-5 py-3 text-sm font-bold text-brand-night hover:border-brand-blue/40 hover:bg-brand-blue/5 transition-colors"
                  >
                    Tampilan Aplikasi Ujian
                  </a>
                  <a
                    href="#modul-pengawasan"
                    className="glass-light rounded-full px-5 py-3 text-sm font-bold text-brand-blue-dark hover:border-brand-gold-dark hover:bg-brand-gold/10 transition-colors"
                  >
                    Bedah {totalFeatures} Fitur &amp; Modul
                  </a>
                </div>
              </div>

              {/* Kanan: Dual Smartphone Mockup */}
              <div className="lg:col-span-5 flex flex-col items-center">
                <div className="relative flex items-center justify-center py-4 w-full">
                  <div
                    aria-hidden="true"
                    className="absolute w-72 h-72 rounded-full bg-brand-blue/15 blur-3xl -z-10"
                  />
                  <div className="w-[165px] sm:w-[190px] rounded-[30px] border-[7px] border-brand-night bg-brand-night shadow-xl overflow-hidden -rotate-6 -translate-x-5 translate-y-4">
                    <div aria-hidden="true" className="mx-auto my-1 h-1 w-10 rounded-full bg-slate-700" />
                    <img
                      src="/images/exam/mobile-beranda.webp"
                      alt="Beranda Mata Pelajaran EXAM DOSMAN"
                      className="w-full h-auto block rounded-[22px]"
                    />
                  </div>
                  <div className="w-[185px] sm:w-[215px] rounded-[34px] border-[8px] border-brand-night bg-brand-night shadow-[0_28px_60px_rgba(6,26,46,0.28)] overflow-hidden rotate-2 translate-x-4 z-10 ring-1 ring-brand-gold/40">
                    <div aria-hidden="true" className="mx-auto my-1 h-1.5 w-12 rounded-full bg-slate-700" />
                    <img
                      src="/images/exam/mobile-soal-katex.webp"
                      alt="Tampilan Soal Matematika KaTeX EXAM DOSMAN"
                      className="w-full h-auto block rounded-[24px]"
                    />
                  </div>
                </div>

                <div className="mt-3 flex flex-wrap justify-center gap-2.5 text-xs">
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-brand-night text-white px-4 py-1.5 font-semibold shadow-sm">
                    <Smartphone className="w-3.5 h-3.5 text-brand-gold" />
                    <span>Android Semi-Offline • v3 Architecture</span>
                  </span>
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-slate-100 border border-slate-200 text-brand-night px-4 py-1.5 font-semibold">
                    <Sparkles className="w-3.5 h-3.5 text-brand-blue" />
                    <span>iOS Assessment Mode Ready</span>
                  </span>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* B. Showcase Interaktif 5 Layar Aplikasi Mobile EXAM DOSMAN */}
        <ExamShowcaseClient />

        {/* C. Dampak & Ketahanan Ujian (Before vs After) */}
        <section className="py-16 bg-gradient-to-b from-[#F4FAFF] to-white border-b border-slate-200/80">
          <div className="max-w-7xl mx-auto px-4">
            <div className="text-center max-w-2xl mx-auto mb-10 space-y-2.5">
              <span className="inline-block text-xs font-bold uppercase tracking-widest text-brand-gold-dark bg-brand-gold/15 border border-brand-gold/30 px-3.5 py-1 rounded-full">
                Keunggulan Operasional
              </span>
              <h2 className="font-display text-2xl sm:text-3xl font-bold text-brand-night">
                Ketahanan &amp; Integritas Ujian di SMAN 1 Gianyar
              </h2>
              <p className="text-sm text-slate-600">
                Perbandingan nyata ketahanan teknis dan pengawasan ujian sebelum dan sesudah penerapan ekosistem EXAM DOSMAN.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
              {EXAM_BEFORE_AFTER.map((row) => (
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
                        Kendala Konvensional
                      </div>
                      <p className="text-slate-700 leading-relaxed">{row.before}</p>
                    </div>
                    <div className="rounded-xl bg-emerald-50/80 border border-emerald-200/80 p-3">
                      <div className="font-bold text-emerald-700 uppercase tracking-wider text-[10px] mb-1">
                        Solusi EXAM DOSMAN
                      </div>
                      <p className="text-brand-night font-semibold leading-relaxed">{row.after}</p>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* D. Penjelasan Detail & Runut Arsitektur & Modul Pengawasan */}
        <section id="modul-pengawasan" className="py-16 sm:py-20 bg-[#F8FBFF] scroll-mt-28">
          <div className="max-w-7xl mx-auto px-4">
            <div className="text-center max-w-3xl mx-auto mb-12 space-y-3">
              <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-widest text-brand-blue-dark bg-brand-blue/10 border border-brand-blue/20 px-3.5 py-1.5 rounded-full">
                <Layers className="w-3.5 h-3.5 text-brand-blue" />
                <span>Arsitektur &amp; Modul Pengawasan</span>
              </span>
              <h2 className="font-display text-2xl sm:text-4xl font-bold text-brand-night">
                Penjelasan Lengkap Ekosistem EXAM DOSMAN
              </h2>
              <p className="text-sm sm:text-base text-slate-600">
                Uraian runut dari aplikasi mobile siswa, seluruh tab Dashboard Live Proctoring pengawas, plugin server Moodle, hingga infrastruktur jaringan khusus ujian (<strong>6 Komponen • {totalFeatures} Fitur Teknis</strong>).
              </p>
              <div className="ornament-divider-light justify-center pt-1">
                <span />
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
              {/* Navigasi Sticky Kiri */}
              <aside className="lg:col-span-4 lg:sticky lg:top-28 bg-white rounded-3xl border border-slate-200/90 p-5 shadow-sm space-y-3">
                <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                  <div>
                    <div className="text-xs font-bold uppercase tracking-wider text-brand-blue-dark">
                      Struktur Sistem Ujian
                    </div>
                    <div className="text-xs text-slate-500">
                      6 Lapisan • {totalFeatures} Fitur Terpadu
                    </div>
                  </div>
                  <Compass className="w-5 h-5 text-brand-gold-dark" />
                </div>

                <nav aria-label="Navigasi Modul EXAM DOSMAN" className="space-y-1.5">
                  {EXAM_MODULE_GROUPS.map((grp) => (
                    <a
                      key={grp.id}
                      href={`#${grp.id}`}
                      className="group flex items-center justify-between gap-2 rounded-xl px-3 py-2 text-xs sm:text-sm font-medium text-slate-700 hover:bg-brand-blue/[0.07] hover:text-brand-blue-dark transition-colors"
                    >
                      <span className="flex items-center gap-2.5 min-w-0">
                        <span className="font-mono text-[11px] font-bold px-2 py-0.5 rounded-md bg-slate-100 text-brand-night group-hover:bg-brand-blue group-hover:text-white transition-colors shrink-0">
                          {grp.number}
                        </span>
                        <span className="truncate font-semibold">{grp.title}</span>
                      </span>
                      <span className="text-[11px] font-semibold text-slate-400 group-hover:text-brand-blue shrink-0">
                        {grp.items.length}
                      </span>
                    </a>
                  ))}
                </nav>
              </aside>

              {/* Konten Runut 01 -> 06 */}
              <div className="lg:col-span-8 space-y-6">
                {EXAM_MODULE_GROUPS.map((grp) => {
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
                              {grp.title}
                            </h3>
                          </div>
                        </div>

                        <span className="self-start text-xs font-bold px-3 py-1 rounded-full bg-slate-100 text-slate-700 shrink-0">
                          {grp.items.length} Fitur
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
                            <div className="flex items-center gap-2 min-w-0">
                              <span className="w-6 h-6 rounded-lg bg-brand-blue/10 text-brand-blue-dark font-bold text-xs flex items-center justify-center shrink-0">
                                {idx + 1}
                              </span>
                              <h4 className="font-bold text-sm text-brand-night leading-snug">
                                {item.name}
                              </h4>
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

                {/* Banner Akses Info TKA / LMS */}
                <div className="rounded-3xl bg-gradient-to-r from-brand-night to-brand-deep text-white p-6 sm:p-8 shadow-lg flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6">
                  <div className="space-y-1.5">
                    <div className="text-xs font-bold uppercase tracking-widest text-brand-gold-light">
                      Integrasi LMS &amp; Asesmen Sekolah
                    </div>
                    <h3 className="font-display text-lg sm:text-xl font-bold">
                      Informasi TKA &amp; Portal LMS Moodle DOSMAN
                    </h3>
                    <p className="text-xs sm:text-sm text-slate-300 max-w-xl">
                      Pelajari juga informasi Tes Kemampuan Akademik (TKA) sekolah atau akses langsung portal Moodle LMS SMA Negeri 1 Gianyar.
                    </p>
                  </div>
                  <div className="flex flex-wrap gap-2.5 shrink-0">
                    <Link
                      href="/halaman/tes-kemampuan-akademik"
                      className="inline-flex items-center gap-2 rounded-full bg-white/10 border border-white/20 text-white font-semibold px-4 py-2.5 text-xs sm:text-sm hover:bg-white/20 transition-colors"
                    >
                      <FileText className="w-4 h-4 text-brand-gold-light" />
                      <span>Halaman TKA</span>
                    </Link>
                    <a
                      href="https://lms.sman1-gianyar.sch.id/"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-2 rounded-full bg-gradient-to-r from-brand-gold to-brand-gold-light text-brand-ink font-bold px-5 py-2.5 text-xs sm:text-sm shadow-lg hover:scale-105 transition-transform"
                    >
                      <span>Buka LMS Ujian</span>
                      <ArrowUpRight className="w-4 h-4" />
                    </a>
                  </div>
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
