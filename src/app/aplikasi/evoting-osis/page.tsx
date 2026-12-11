import React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import {
  ArrowLeft,
  ArrowUpRight,
  BarChart3,
  CheckCircle2,
  Compass,
  KeyRound,
  Lock,
  Monitor,
  ShieldCheck,
  Sparkles,
  Users,
  Vote,
} from 'lucide-react';
import SiteHeader from '@/components/SiteHeader';
import SiteFooter from '@/components/SiteFooter';
import OsisShowcaseClient from '@/components/OsisShowcaseClient';
import { getMenuTree, getSiteSettings } from '@/lib/data';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'E-Voting OSIS DOSMAN — Aplikasi Pemilihan Ketua OSIS Digital | SMA Negeri 1 Gianyar',
  description:
    'Penjelasan lengkap aplikasi E-Voting OSIS SMA Negeri 1 Gianyar: Bilik Suara Kiosk PC resmi, integrasi DPT SIMAK, asas LUBER JURDIL, panel admin, serta hitung cepat real-time SSE.',
};

interface OsisFeatureItem {
  name: string;
  tag: string;
  description: string;
}

interface OsisModuleGroup {
  id: string;
  number: string;
  title: string;
  subtitle: string;
  overview: string;
  accentClass: string;
  Icon: React.ComponentType<{ className?: string }>;
  items: OsisFeatureItem[];
}

const OSIS_MODULE_GROUPS: OsisModuleGroup[] = [
  {
    id: 'otentikasi-dpt',
    number: '01',
    title: 'Autentikasi DPT & Integrasi Akun SIMAK',
    subtitle: 'Siswa, Guru & Pegawai • 1 Pemilih = 1 Suara',
    overview:
      'Aplikasi terhubung langsung ke basis data Daftar Pemilih Tetap (DPT) SIMAK sehingga tidak perlu input ulang daftar siswa maupun guru. Setiap pemilih cukup masuk menggunakan identitas sekolah yang sudah dimiliki.',
    accentClass: 'bg-sky-50 text-brand-blue-dark border-sky-200',
    Icon: KeyRound,
    items: [
      {
        name: 'Single Sign-On NISN / NIP / Email',
        tag: 'Integrasi Database SIMAK',
        description:
          'Siswa login memakai NISN/NIS sedangkan Guru & Pegawai menggunakan NIP atau Email yang tercatat di database SIMAK sekolah.',
      },
      {
        name: 'Kunci 1 Hak Suara (Unique Constraint)',
        tag: 'Anti Coblos Ganda',
        description:
          'Kombinasi pengecekan aplikasi dan aturan UNIQUE(voting_session_id, voter_id) di database menjamin satu akun hanya dapat menyalurkan suara satu kali.',
      },
      {
        name: 'Verifikasi Peran Pemilih Aktif',
        tag: 'Multi-Role DPT',
        description:
          'Mendukung seluruh unsur warga sekolah yang berhak memilih (siswa, guru, pegawai/tendik) sementara akun admin otomatis diarahkan ke panel panitia.',
      },
      {
        name: 'Dual Database Fallback (MariaDB & SQLite)',
        tag: 'High Availability',
        description:
          'Terhubung ke database produksi MariaDB SIMAK dan memiliki cadangan SQLite lokal otomatis untuk simulasi, uji coba, maupun operasional darurat.',
      },
    ],
  },
  {
    id: 'bilik-suara-client',
    number: '02',
    title: 'Bilik Suara Digital (Sisi Client)',
    subtitle: 'Asas LUBER JURDIL & Kerahasiaan Bilik',
    overview:
      'Antarmuka bilik suara didesain minimalis, cepat, dan mudah dipahami seluruh siswa. Setiap tahapan dirancang untuk mencegah salah pilih sekaligus menjaga kerahasiaan pilihan di depan bilik.',
    accentClass: 'bg-cyan-50 text-cyan-800 border-cyan-200',
    Icon: Vote,
    items: [
      {
        name: 'Kartu Kandidat Simetris & Adil',
        tag: 'UI Glassmorphism',
        description:
          'Menampilkan nomor urut, foto close-up, nama calon, dan motto kampanye secara seimbang tanpa bias visual antar-paslon.',
      },
      {
        name: 'Pop-up Detail Visi, Misi & Program Kerja',
        tag: 'Informasi Sebelum Memilih',
        description:
          'Pemilih dapat membaca visi, poin misi, dan program unggulan kandidat dalam jendela modal sebelum menekan tombol coblos.',
      },
      {
        name: 'Modal Konfirmasi Final & Anti-Spam Lock',
        tag: 'Validasi Pilihan',
        description:
          'Pop-up konfirmasi memastikan pilihan tidak berasal dari salah klik; saat dikirim, tombol langsung dikunci agar tidak terjadi pengiriman ganda.',
      },
      {
        name: 'Auto-Logout Instan Setelah Memilih',
        tag: 'Asas Rahasia (LUBER)',
        description:
          'Begitu suara sah terekam, sesi pemilih otomatis dihancurkan dan layar kembali ke halaman login dengan notifikasi singkat yang menghilang otomatis.',
      },
    ],
  },
  {
    id: 'aplikasi-kiosk-pc',
    number: '03',
    title: 'Aplikasi Kiosk Bilik Suara PC (Electron)',
    subtitle: 'Bilik Suara DOSMAN.exe • Anti-Curang',
    overview:
      'Selain layanan web, E-Voting OSIS DOSMAN dilengkapi aplikasi desktop Windows portabel berbasis Electron khusus komputer bilik suara agar pemungutan suara benar-benar terkendali di lokasi TPS sekolah.',
    accentClass: 'bg-rose-50 text-rose-800 border-rose-200',
    Icon: Lock,
    items: [
      {
        name: 'Fullscreen Kiosk & Kunci Pintasan',
        tag: 'Mode Bilik Terkunci',
        description:
          'Menyembunyikan address bar, menu browser, klik kanan, serta memblokir tombol F12, Ctrl+Shift+I, Ctrl+U, Ctrl+R, dan F5.',
      },
      {
        name: 'Header Token Perangkat Resmi',
        tag: 'X-Dosman-Kiosk',
        description:
          'Setiap permintaan dari aplikasi Kiosk menyematkan header rahasia dan User-Agent khusus sehingga server mampu membedakan PC bilik resmi dari browser HP.',
      },
      {
        name: 'Pembatasan Navigasi Host & Halaman Error',
        tag: 'Sandbox Navigasi',
        description:
          'Mencegah pemilih membuka situs eksternal di luar server pemilihan, dilengkapi tampilan informasi khusus bila jaringan LAN terputus.',
      },
      {
        name: 'Konfigurasi Portabel & Tombol Darurat',
        tag: 'Siap Flashdisk',
        description:
          'URL server dapat diubah lewat file config.json tanpa kompilasi ulang, serta menyediakan pintasan keluar darurat Ctrl+Shift+Q khusus panitia.',
      },
    ],
  },
  {
    id: 'panel-admin-panitia',
    number: '04',
    title: 'Panel Administrator & Kendali Panitia',
    subtitle: 'Saklar Kiosk Lock, Editor Paslon & Reset Aman',
    overview:
      'Seluruh persiapan pra-pemilihan hingga pengawasan hari-H dilakukan terpusat melalui halaman Admin tanpa perlu mengedit kode maupun akses database manual.',
    accentClass: 'bg-indigo-50 text-indigo-800 border-indigo-200',
    Icon: ShieldCheck,
    items: [
      {
        name: 'Saklar Keamanan Bilik Suara (Kiosk Lock)',
        tag: 'Kontrol 1-Klik',
        description:
          'Panitia dapat mengunci akses pemilih khusus Aplikasi Kiosk PC atau membuka mode darurat browser bebas kapan saja secara instan.',
      },
      {
        name: 'Editor Detail & Foto Kandidat',
        tag: 'Manajemen Paslon',
        description:
          'Memperbarui nama calon, motto, visi, misi, program kerja, serta mengunggah foto close-up kandidat baru langsung dari browser admin.',
      },
      {
        name: 'Distribusi Paket Kiosk Khusus Admin',
        tag: 'Unduhan Terproteksi',
        description:
          'Tautan unduhan paket Bilik Suara Windows (.RAR/.ZIP) dan panduan instalasi hanya dapat diakses oleh panitia yang telah login sebagai Admin.',
      },
      {
        name: 'Reset Suara Berpengaman Kata Kunci',
        tag: 'Konfirmasi DOSMAN',
        description:
          'Pembersihan suara uji coba sebelum hari-H mewajibkan pengetikan kata kunci konfirmasi DOSMAN agar tidak pernah terpicu tidak sengaja.',
      },
    ],
  },
  {
    id: 'live-count-sse',
    number: '05',
    title: 'Hitung Cepat Real-Time (Live Count SSE)',
    subtitle: 'Pembaruan Otomatis 2 Detik • Layar Proyektor Aula',
    overview:
      'Hasil pemungutan suara dapat disaksikan bersama secara transparan pada layar proyektor sekolah maupun dasbor panitia begitu suara masuk dari bilik.',
    accentClass: 'bg-emerald-50 text-emerald-800 border-emerald-200',
    Icon: BarChart3,
    items: [
      {
        name: 'Streaming Server-Sent Events (SSE)',
        tag: 'Update Tiap 2 Detik',
        description:
          'Server mengirim pembaruan statistik DPT, total suara masuk, dan persentase kandidat otomatis setiap 2 detik tanpa reload browser.',
      },
      {
        name: 'Layar Proyektor Publik Bebas Login',
        tag: '/quickcount & /livecount',
        description:
          'Tampilan khusus layar lebar dengan indikator LIVE timestamp, persentase kehadiran, sisa belum memilih, dan grafik batang perolehan suara.',
      },
      {
        name: 'Endpoint JSON Statistik Real-Time',
        tag: 'Integrasi Monitor',
        description:
          'Menyediakan endpoint JSON (/admin/realtime-json) untuk kebutuhan pemantauan tambahan maupun rekapitulasi akhir berita acara panitia.',
      },
    ],
  },
];

const BEFORE_AFTER = [
  {
    aspect: 'Surat Suara & Logistik',
    before: 'Mencetak ribuan lembar surat suara kertas, menyusun kotak suara, dan berisiko surat suara rusak/tidak sah.',
    after: '100% digital paperless di komputer bilik suara resmi dengan validasi pilihan otomatis.',
  },
  {
    aspect: 'Verifikasi DPT & Anti-Ganda',
    before: 'Pencocokan daftar hadir manual dan pencelupan tinta rentan antrean panjang atau kekeliruan pencatatan.',
    after: 'Login langsung memakai NISN/NIP terintegrasi SIMAK dengan kunci 1 suara per akun di database.',
  },
  {
    aspect: 'Keamanan & Kerahasiaan',
    before: 'Pemungutan daring lewat Google Form rawan tautan bocor, isi dari HP di luar TPS, atau salah akun.',
    after: 'Terkunci khusus Aplikasi Kiosk PC DOSMAN (blokir browser HP/DevTools) dan auto-logout setelah mencoblos.',
  },
  {
    aspect: 'Penghitungan Hasil Akhir',
    before: 'Penghitungan manual membutuhkan waktu berjam-jam setelah TPS ditutup dan rawan salah hitung.',
    after: 'Hasil perolehan suara dan persentase kehadiran tampil instan real-time (SSE) di layar proyektor aula.',
  },
];

export default async function EvotingOsisDetailPage() {
  const settings = await getSiteSettings();
  const menus = getMenuTree(settings.navMenuJson);
  const totalFeatures = OSIS_MODULE_GROUPS.reduce((sum, grp) => sum + grp.items.length, 0);

  return (
    <div className="min-h-screen flex flex-col bg-[#FBFDFF]">
      <SiteHeader settings={settings} menus={menus} />

      <main className="flex-1">
        {/* A. Hero */}
        <section className="relative overflow-hidden bg-gradient-to-b from-white via-[#F0FDFF] to-white pt-8 pb-16 sm:pt-12 sm:pb-20">
          <div
            aria-hidden="true"
            className="absolute inset-0 bg-patra-light opacity-50 pointer-events-none"
            style={{
              maskImage: 'radial-gradient(ellipse at top center, black 15%, transparent 75%)',
              WebkitMaskImage: 'radial-gradient(ellipse at top center, black 15%, transparent 75%)',
            }}
          />
          <div
            aria-hidden="true"
            className="absolute -top-24 right-0 w-[460px] h-[460px] rounded-full bg-cyan-500/10 blur-3xl pointer-events-none"
          />

          <div className="max-w-7xl mx-auto px-4 relative z-10">
            <div className="mb-6">
              <Link
                href="/"
                className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-semibold text-brand-blue-dark hover:text-brand-blue transition-colors"
              >
                <ArrowLeft className="w-4 h-4" />
                <span>Kembali ke Beranda</span>
              </Link>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
              {/* Kolom Kiri */}
              <div className="lg:col-span-6 space-y-6">
                <div className="flex items-center gap-3.5">
                  <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-2xl bg-white border border-brand-blue/20 p-1.5 shadow-[0_12px_30px_rgba(1,95,145,0.18)] flex items-center justify-center shrink-0 overflow-hidden">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src="/images/evoting-icon.webp"
                      alt="Logo E-Voting OSIS DOSMAN"
                      width={80}
                      height={80}
                      className="w-full h-full object-contain rounded-xl"
                    />
                  </div>
                  <div className="space-y-1">
                    <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-widest text-cyan-800 bg-cyan-50 border border-cyan-200 px-3 py-1 rounded-full">
                      <Sparkles className="w-3 h-3 text-cyan-600" />
                      <span>Demokrasi Digital • LUBER JURDIL</span>
                    </span>
                    <div className="text-xs font-medium text-slate-500">
                      Sistem Pemilihan Ketua OSIS SMA Negeri 1 Gianyar
                    </div>
                  </div>
                </div>

                <div className="space-y-3">
                  <h1 className="font-display font-extrabold text-3xl sm:text-5xl leading-[1.08] text-royal-gradient tracking-tight">
                    E-Voting OSIS DOSMAN
                  </h1>
                  <p className="font-display text-base sm:text-lg font-semibold text-brand-blue-dark">
                    Pemilihan Ketua &amp; Wakil Ketua OSIS Berbasis Bilik Suara Kiosk PC &amp; Live Count Real-Time
                  </p>
                  <p className="text-sm sm:text-base text-slate-600 leading-relaxed max-w-2xl">
                    Platform pemungutan suara elektronik (<strong>Web Express + Aplikasi Kiosk PC Electron</strong>) yang terintegrasi langsung dengan database DPT <strong>SIMAK DOSMAN</strong>. Menjamin <strong>1 akun = 1 suara</strong>, kerahasiaan bilik suara lewat auto-logout, penguncian Kiosk PC anti-curang, serta penghitungan suara real-time via Server-Sent Events.
                  </p>
                </div>

                <div className="flex flex-wrap gap-2">
                  {[
                    'Integrasi DPT NISN & NIP SIMAK',
                    'Aplikasi Kiosk PC Resmi (Electron)',
                    'Live Count SSE Real-Time (2 Detik)',
                    'Auto-Logout & Anti-Spam Lock',
                    '100% Paperless • LUBER JURDIL',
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
                    href="#tampilan-aplikasi"
                    className="inline-flex items-center gap-2 rounded-full bg-gradient-to-r from-brand-blue-dark via-brand-blue to-cyan-500 text-white font-bold px-6 py-3 text-sm shadow-[0_10px_25px_rgba(1,146,220,0.28)] hover:shadow-[0_14px_30px_rgba(1,146,220,0.40)] hover:-translate-y-0.5 transition-all"
                  >
                    <Monitor className="w-4 h-4" />
                    <span>Lihat Tampilan Client &amp; Admin</span>
                  </a>
                  <a
                    href="#arsitektur-fitur"
                    className="glass-light rounded-full px-5 py-3 text-sm font-bold text-brand-blue-dark hover:border-brand-gold-dark hover:bg-brand-gold/10 transition-colors"
                  >
                    Bedah {totalFeatures} Fitur Sistem
                  </a>
                </div>
              </div>

              {/* Kolom Kanan: Dual Desktop Preview Mockup (Dummy Data) */}
              <div className="lg:col-span-6">
                <div className="relative py-4">
                  <div
                    aria-hidden="true"
                    className="absolute inset-6 rounded-full bg-cyan-500/15 blur-3xl -z-10"
                  />
                  {/* Layar Utama: Dasbor Admin Live Count */}
                  <div className="rounded-2xl border-[6px] border-brand-night bg-brand-night shadow-[0_24px_55px_rgba(6,26,46,0.24)] overflow-hidden">
                    <div className="flex items-center justify-between px-3 py-1.5 bg-slate-900 border-b border-white/10">
                      <div className="flex items-center gap-1.5">
                        <span className="w-2 h-2 rounded-full bg-rose-400" />
                        <span className="w-2 h-2 rounded-full bg-amber-400" />
                        <span className="w-2 h-2 rounded-full bg-emerald-400" />
                      </div>
                      <span className="text-[10px] font-mono text-slate-300">
                        Panel Admin &amp; Live Count (Data Dummy)
                      </span>
                    </div>
                    <img
                      src="/images/osis/admin-dashboard.webp"
                      alt="Dasbor Admin dan Live Count E-Voting OSIS (Data Dummy)"
                      className="w-full h-auto block"
                    />
                  </div>

                  {/* Overlay Mini: Sisi Client Bilik Suara */}
                  <div className="mt-4 sm:mt-0 sm:absolute sm:-bottom-5 sm:-right-4 sm:w-[58%] rounded-xl border-[5px] border-brand-night bg-brand-night shadow-2xl overflow-hidden ring-2 ring-brand-gold/40">
                    <div className="flex items-center justify-between px-2.5 py-1 bg-slate-900 border-b border-white/10">
                      <span className="text-[9.5px] font-bold text-emerald-300">
                        ● Bilik Suara Kiosk (Client)
                      </span>
                      <span className="text-[9px] text-slate-400">Data Dummy</span>
                    </div>
                    <img
                      src="/images/osis/client-voting.webp"
                      alt="Bilik Suara Client E-Voting OSIS (Data Dummy)"
                      className="w-full h-auto block"
                    />
                  </div>
                </div>

                <div className="mt-6 sm:mt-10 flex flex-wrap justify-center gap-2 text-xs">
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-brand-night text-white px-4 py-1.5 font-semibold shadow-sm">
                    <ShieldCheck className="w-3.5 h-3.5 text-brand-gold" />
                    <span>Kiosk PC Windows (.exe)</span>
                  </span>
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-slate-100 border border-slate-200 text-brand-night px-4 py-1.5 font-semibold">
                    <Users className="w-3.5 h-3.5 text-brand-blue" />
                    <span>Node.js • Express • SSE Live Count</span>
                  </span>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* B. Showcase Interaktif Sisi Client & Admin */}
        <OsisShowcaseClient />

        {/* C. Dampak Transformasi Digital Pemilihan OSIS */}
        <section className="py-16 sm:py-20 bg-gradient-to-b from-[#F4FAFF] to-white">
          <div className="max-w-7xl mx-auto px-4">
            <div className="text-center max-w-3xl mx-auto mb-12 space-y-3">
              <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-widest text-brand-gold-dark bg-brand-gold/15 border border-brand-gold/30 px-3.5 py-1.5 rounded-full">
                Transformasi Demokrasi Sekolah
              </span>
              <h2 className="font-display text-2xl sm:text-4xl font-bold text-brand-night">
                Pemilihan Kertas Manual vs E-Voting OSIS DOSMAN
              </h2>
              <p className="text-sm sm:text-base text-slate-600">
                Pesta demokrasi sekolah berlangsung jauh lebih cepat, transparan, hemat kertas, dan bebas potensi suara ganda.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              {BEFORE_AFTER.map((item) => (
                <div
                  key={item.aspect}
                  className="bg-white rounded-2xl border border-slate-200/90 p-6 shadow-sm space-y-4"
                >
                  <h3 className="font-display text-lg font-bold text-brand-night">
                    {item.aspect}
                  </h3>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                    <div className="rounded-xl bg-rose-50/70 border border-rose-200/80 p-3.5 space-y-1">
                      <div className="text-[11px] font-bold uppercase tracking-wider text-rose-700">
                        Cara Konvensional
                      </div>
                      <p className="text-xs text-slate-700 leading-relaxed">{item.before}</p>
                    </div>
                    <div className="rounded-xl bg-emerald-50/80 border border-emerald-200/80 p-3.5 space-y-1">
                      <div className="text-[11px] font-bold uppercase tracking-wider text-emerald-700">
                        Dengan E-Voting DOSMAN
                      </div>
                      <p className="text-xs text-slate-800 font-medium leading-relaxed">
                        {item.after}
                      </p>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* D. Bedah Arsitektur & Fitur Runut 01 -> 05 */}
        <section id="arsitektur-fitur" className="py-16 sm:py-20 bg-[#FBFDFF] scroll-mt-28">
          <div className="max-w-7xl mx-auto px-4">
            <div className="text-center max-w-3xl mx-auto mb-12 space-y-3">
              <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-widest text-brand-blue-dark bg-brand-blue/10 border border-brand-blue/20 px-3.5 py-1.5 rounded-full">
                Bedah Sistem End-to-End
              </span>
              <h2 className="font-display text-2xl sm:text-4xl font-bold text-brand-night">
                5 Pilar Arsitektur &amp; Keamanan E-Voting OSIS
              </h2>
              <p className="text-sm sm:text-base text-slate-600">
                Penjelasan runut dari verifikasi DPT pemilih, bilik suara digital, aplikasi Kiosk PC, kendali panitia, hingga proyektor hitung cepat real-time.
              </p>
              <div className="ornament-divider-light justify-center pt-1">
                <span />
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
              {/* Sidebar Navigasi Sticky */}
              <aside className="lg:col-span-4 lg:sticky lg:top-28 bg-white rounded-3xl border border-slate-200/90 p-5 shadow-sm space-y-4">
                <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                  <div>
                    <div className="text-xs font-bold uppercase tracking-wider text-brand-blue-dark">
                      Daftar Pilar Sistem
                    </div>
                    <div className="text-xs text-slate-500">
                      5 Pilar • {totalFeatures} Fitur Terpadu
                    </div>
                  </div>
                  <Compass className="w-5 h-5 text-brand-gold-dark" />
                </div>

                <nav aria-label="Navigasi Pilar E-Voting OSIS" className="space-y-1.5">
                  {OSIS_MODULE_GROUPS.map((grp) => (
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

              {/* Konten Runut 01 -> 05 */}
              <div className="lg:col-span-8 space-y-6">
                {OSIS_MODULE_GROUPS.map((grp) => {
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
                                Pilar {grp.number}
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

                {/* Banner Ekosistem OSIS & SIMAK */}
                <div className="rounded-3xl bg-gradient-to-r from-brand-night to-brand-deep text-white p-6 sm:p-8 shadow-lg flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6">
                  <div className="space-y-1.5">
                    <div className="text-xs font-bold uppercase tracking-widest text-brand-gold-light">
                      Ekosistem Digital SMA Negeri 1 Gianyar
                    </div>
                    <h3 className="font-display text-lg sm:text-xl font-bold">
                      Terintegrasi dengan SIMAK DOSMAN &amp; Pengurus OSIS
                    </h3>
                    <p className="text-xs sm:text-sm text-slate-300 max-w-xl">
                      Pelajari juga profil kepengurusan OSIS sekolah atau jelajahi ekosistem SIMAK DOSMAN yang memasok data DPT pemilih secara otomatis.
                    </p>
                  </div>
                  <div className="flex flex-wrap gap-2.5 shrink-0">
                    <Link
                      href="/halaman/pengurus-osis"
                      className="inline-flex items-center gap-2 rounded-full bg-white/10 border border-white/20 text-white font-semibold px-4 py-2.5 text-xs sm:text-sm hover:bg-white/20 transition-colors"
                    >
                      <span>Pengurus OSIS</span>
                    </Link>
                    <Link
                      href="/aplikasi/simak-dosman"
                      className="inline-flex items-center gap-2 rounded-full bg-brand-gold text-brand-ink font-bold px-4 py-2.5 text-xs sm:text-sm hover:bg-brand-gold-light transition-colors"
                    >
                      <span>Lihat SIMAK DOSMAN</span>
                      <ArrowUpRight className="w-4 h-4" />
                    </Link>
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
