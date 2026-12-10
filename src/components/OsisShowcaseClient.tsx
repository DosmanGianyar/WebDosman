'use client';

import React, { useMemo, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Monitor,
  ZoomIn,
  CheckCircle2,
  ShieldCheck,
  Vote,
} from 'lucide-react';
import MobileScreenLightbox from '@/components/MobileScreenLightbox';

export type OsisSideCategory = 'client' | 'admin';
type OsisFilter = 'semua' | OsisSideCategory;

export interface OsisScreenItem {
  id: string;
  side: OsisSideCategory;
  title: string;
  shortLabel: string;
  role: string;
  roleBadgeClass: string;
  urlLabel: string;
  image: string;
  summary: string;
  highlights: string[];
}

interface SideGuide {
  id: OsisSideCategory;
  title: string;
  subtitle: string;
  badgeText: string;
  badgeClass: string;
  accentClass: string;
  borderClass: string;
  description: string;
  capabilities: string[];
  icon: 'client' | 'admin';
}

const SIDE_GUIDES: SideGuide[] = [
  {
    id: 'client',
    title: 'Sisi Pemilih (Client Bilik Suara)',
    subtitle: 'Login NISN/NIP, Bilik Suara Digital, Modal Visi-Misi & Auto-Logout',
    badgeText: 'Sisi Client • 5 Layar Utama',
    badgeClass: 'bg-cyan-50 text-cyan-800 border-cyan-200',
    accentClass: 'from-[#ECFEFF] to-white',
    borderClass: 'border-cyan-200/80',
    icon: 'client',
    description:
      'Dirancang khusus untuk komputer bilik suara (Aplikasi Kiosk PC Resmi) agar setiap peserta didik, guru, dan pegawai dapat menyalurkan hak suara secara Langsung, Umum, Bebas, Rahasia, Jujur, dan Adil (LUBER JURDIL). Seluruh tampilan menggunakan data simulasi/dummy demi privasi.',
    capabilities: [
      'Login terintegrasi DPT SIMAK menggunakan NISN (siswa) atau NIP/Email (guru & pegawai)',
      'Proteksi Kiosk Mode otomatis menolak login dari browser HP/laptop biasa saat dikunci',
      'Kartu kandidat responsif dengan modal baca Visi, Misi & Program Kerja sebelum mencoblos',
      'Pop-up konfirmasi akhir + anti-spam click lock + auto-logout menjaga kerahasiaan bilik',
    ],
  },
  {
    id: 'admin',
    title: 'Sisi Administrator & Live Count Panitia',
    subtitle: 'Saklar Kiosk Lock, Hitung Cepat Real-Time SSE, Editor Paslon & Reset Aman',
    badgeText: 'Sisi Admin & Live Count • 4 Layar Utama',
    badgeClass: 'bg-indigo-50 text-indigo-800 border-indigo-200',
    accentClass: 'from-[#EEF2FF] to-white',
    borderClass: 'border-indigo-200/80',
    icon: 'admin',
    description:
      'Pusat kendali panitia pemilihan OSIS (MPK/Pembina/Admin) untuk mengawasi jalannya pemungutan suara secara real-time tanpa perlu memuat ulang halaman. Dilengkapi saklar keamanan bilik suara, editor profil paslon, fitur reset suara berpengaman, serta layar proyektor Live Count publik.',
    capabilities: [
      'Saklar Kiosk Lock 1-klik untuk mengunci akses khusus aplikasi PC bilik suara atau mode darurat',
      'Hitung cepat Real-Time via Server-Sent Events (SSE) setiap 2 detik: DPT, suara masuk & partisipasi',
      'Editor profil kandidat: ubah nama, motto, visi, misi, program kerja, & unggah foto close-up',
      'Reset suara berpengaman kata kunci DOSMAN & layar Live Count proyektor aula (/quickcount)',
    ],
  },
];

const OSIS_SCREENS: OsisScreenItem[] = [
  {
    id: 'client-login',
    side: 'client',
    title: 'Login Bilik Suara Terverifikasi (Kiosk PC)',
    shortLabel: 'Login Bilik Suara',
    role: 'Sisi Client',
    roleBadgeClass: 'bg-cyan-50 text-cyan-800 border-cyan-200',
    urlLabel: 'bilik-suara.dosman /login',
    image: '/images/osis/client-login.webp',
    summary:
      'Pintu masuk resmi pemilih pada Aplikasi Kiosk PC DOSMAN. Lencana hijau menandakan perangkat bilik suara telah terverifikasi menggunakan header keamanan khusus sehingga pemilih dapat masuk dengan NISN, NIP, atau Email.',
    highlights: [
      'Deteksi otomatis perangkat Bilik Suara PC Resmi (X-Dosman-Kiosk)',
      'Terhubung langsung ke tabel pemilih DPT (Siswa, Guru, & Pegawai)',
      'Tombol intip kata sandi & validasi otomatis status hak suara 1 kali pakai',
    ],
  },
  {
    id: 'client-blocked',
    side: 'client',
    title: 'Proteksi Blokir Akses Browser HP / Umum',
    shortLabel: 'Blokir Browser Umum',
    role: 'Keamanan Client',
    roleBadgeClass: 'bg-rose-50 text-rose-700 border-rose-200',
    urlLabel: 'bilik-suara.dosman /login (Browser Umum)',
    image: '/images/osis/client-blocked.webp',
    summary:
      'Saat Saklar Kiosk Lock diaktifkan oleh panitia, setiap upaya login pemilih dari browser HP atau laptop biasa di luar aplikasi bilik suara resmi langsung ditolak otomatis demi mencegah joki suara maupun kecurangan.',
    highlights: [
      'Peringatan status Mode Bilik Suara Terkunci tampil jelas di layar login',
      'Server menolak sesi POST /login maupun GET /voting tanpa token Kiosk PC',
      'Tetap mengizinkan akun Admin login dari perangkat panitia untuk pemantauan',
    ],
  },
  {
    id: 'client-voting',
    side: 'client',
    title: 'Bilik Suara Digital & Kartu Kandidat (Dummy)',
    shortLabel: 'Bilik Suara Digital',
    role: 'Sisi Client',
    roleBadgeClass: 'bg-cyan-50 text-cyan-800 border-cyan-200',
    urlLabel: 'bilik-suara.dosman /voting',
    image: '/images/osis/client-voting.webp',
    summary:
      'Antarmuka pemilihan bersih bergaya glassmorphism yang menampilkan pasangan/calon Ketua OSIS berdampingan lengkap dengan nomor urut, foto, motto kampanye, tombol Detail Visi & Misi, serta tombol Coblos Calon. (Data pada gambar merupakan data simulasi/dummy).',
    highlights: [
      'Tata letak simetris 2 kolom yang adil tanpa bias visual antar-kandidat',
      'Klik foto kandidat atau tombol COBLOS langsung memicu dialog konfirmasi',
      'Menampilkan identitas pemilih aktif di pojok kanan atas untuk verifikasi',
    ],
  },
  {
    id: 'client-visimisi',
    side: 'client',
    title: 'Modal Detail Visi, Misi & Program Kerja',
    shortLabel: 'Detail Visi & Misi',
    role: 'Sisi Client',
    roleBadgeClass: 'bg-blue-50 text-blue-700 border-blue-200',
    urlLabel: 'bilik-suara.dosman /voting#visi-misi',
    image: '/images/osis/client-visimisi.webp',
    summary:
      'Sebelum menentukan pilihan, pemilih dapat membuka jendela pop-up Visi, Misi, dan Program Kerja Unggulan masing-masing kandidat secara lengkap tanpa meninggalkan halaman bilik suara.',
    highlights: [
      'Menampilkan profil ringkas, motto, visi, poin misi, & program kerja unggulan',
      'Dapat langsung menekan tombol COBLOS CALON INI dari dalam modal',
      'Area konten scrollable untuk pemaparan program kerja yang panjang',
    ],
  },
  {
    id: 'client-konfirmasi',
    side: 'client',
    title: 'Konfirmasi Pilihan Rahasia & Auto-Logout',
    shortLabel: 'Konfirmasi & Auto-Logout',
    role: 'Sisi Client',
    roleBadgeClass: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    urlLabel: 'bilik-suara.dosman /voting#konfirmasi',
    image: '/images/osis/client-konfirmasi.webp',
    summary:
      'Lapisan konfirmasi final memastikan tidak ada salah klik. Setelah pemilih menekan SAH! KIRIM SUARA, tombol langsung terkunci (anti-spam), suara direkam ke database dengan unique constraint, dan sesi otomatis logout agar bilik siap dipakai pemilih berikutnya.',
    highlights: [
      'Peringatan tegas bahwa pilihan bersifat RAHASIA & FINAL',
      'Proteksi Anti-Spam Click Lock + UNIQUE(voting_session_id, voter_id)',
      'Auto-Logout instan sehingga pemilih selanjutnya tidak dapat melihat pilihan sebelumnya',
    ],
  },
  {
    id: 'admin-dashboard',
    side: 'admin',
    title: 'Dasbor Admin: Saklar Kiosk & Live Count SSE',
    shortLabel: 'Dasbor Admin & Kiosk',
    role: 'Sisi Admin',
    roleBadgeClass: 'bg-indigo-50 text-indigo-800 border-indigo-200',
    urlLabel: 'bilik-suara.dosman /admin',
    image: '/images/osis/admin-dashboard.webp',
    summary:
      'Panel kendali panitia yang menggabungkan Saklar Keamanan Bilik Suara (Kiosk Lock), tombol unduh paket Aplikasi Kiosk Windows (.RAR), serta grafik hitung suara real-time yang mengalir otomatis setiap 2 detik melalui Server-Sent Events (SSE).',
    highlights: [
      'Saklar 1-klik Kunci Khusus Aplikasi PC atau Mode Darurat Browser Bebas',
      'Statistik 4 kartu real-time: Total DPT, Suara Masuk, Persentase Kehadiran, & Sisa Belum Memilih',
      'Perolehan suara & persentase tiap kandidat bergerak otomatis tanpa refresh',
    ],
  },
  {
    id: 'admin-editor',
    side: 'admin',
    title: 'Editor Detail & Foto Kandidat OSIS',
    shortLabel: 'Editor Detail Paslon',
    role: 'Sisi Admin',
    roleBadgeClass: 'bg-indigo-50 text-indigo-800 border-indigo-200',
    urlLabel: 'bilik-suara.dosman /admin#editor-paslon',
    image: '/images/osis/admin-editor.webp',
    summary:
      'Panitia dapat memperbarui data kandidat langsung dari panel admin tanpa menyentuh kode maupun database: mulai dari unggah foto close-up baru, nama kandidat, motto kampanye, visi, misi, hingga daftar program kerja unggulan.',
    highlights: [
      'Unggah foto kandidat baru terintegrasi Multer dengan pratinjau langsung',
      'Edit teks Motto, Visi, Misi, & Program Kerja per kandidat secara mandiri',
      'Perubahan langsung tersinkronisasi ke seluruh bilik suara aktif',
    ],
  },
  {
    id: 'admin-reset',
    side: 'admin',
    title: 'Modal Reset Suara Berpengaman Kata Kunci',
    shortLabel: 'Reset Suara Aman',
    role: 'Keamanan Admin',
    roleBadgeClass: 'bg-amber-50 text-amber-800 border-amber-200',
    urlLabel: 'bilik-suara.dosman /admin#reset',
    image: '/images/osis/admin-reset.webp',
    summary:
      'Untuk membersihkan data uji coba sebelum hari-H pemilihan, tersedia fitur Reset Seluruh Suara yang dilindungi validasi ganda—tombol reset tetap nonaktif hingga admin mengetik kata kunci konfirmasi DOSMAN secara persis.',
    highlights: [
      'Mencegah penghapusan suara secara tidak sengaja saat hari pemilihan',
      'Validasi di sisi tampilan (JS) sekaligus verifikasi ulang di sisi server',
      'Mengembalikan status seluruh DPT siap memilih kembali dalam 1 detik',
    ],
  },
  {
    id: 'public-livecount',
    side: 'admin',
    title: 'Layar Proyektor Live Count Real-Time (/quickcount)',
    shortLabel: 'Layar Proyektor Live Count',
    role: 'Live Count Publik',
    roleBadgeClass: 'bg-teal-50 text-teal-800 border-teal-200',
    urlLabel: 'bilik-suara.dosman /quickcount',
    image: '/images/osis/public-livecount.webp',
    summary:
      'Tampilan layar lebar bebas login yang dirancang khusus untuk ditampilkan di proyektor aula atau TV sekolah saat penghitungan suara berlangsung, menampilkan angka partisipasi dan progress bar suara sah kandidat secara langsung.',
    highlights: [
      'Tersedia di jalur cepat /quickcount, /livecount, dan /realtime tanpa login',
      'Pembaruan otomatis setiap 2 detik lewat koneksi Server-Sent Events (SSE)',
      'Menghadirkan transparansi pesta demokrasi sekolah di hadapan seluruh warga sekolah',
    ],
  },
];

const OSIS_FILTERS: { id: OsisFilter; label: string }[] = [
  { id: 'semua', label: 'Semua Layar (9)' },
  { id: 'client', label: 'Sisi Pemilih / Client (5)' },
  { id: 'admin', label: 'Sisi Admin & Live Count (4)' },
];

export default function OsisShowcaseClient() {
  const [sideFilter, setSideFilter] = useState<OsisFilter>('semua');
  const [activeIdx, setActiveIdx] = useState(0);
  const [lightboxIdx, setLightboxIdx] = useState<number | null>(null);

  const visibleScreens = useMemo(
    () =>
      OSIS_SCREENS.map((screen, index) => ({ screen, globalIndex: index })).filter(
        ({ screen }) => sideFilter === 'semua' || screen.side === sideFilter
      ),
    [sideFilter]
  );

  const active = OSIS_SCREENS[activeIdx] ?? OSIS_SCREENS[0];
  const activePosInVisible = Math.max(
    0,
    visibleScreens.findIndex((item) => item.globalIndex === activeIdx)
  );

  const lightboxSlides = useMemo(
    () =>
      OSIS_SCREENS.map((s) => ({
        id: s.id,
        title: s.title,
        badge: s.role,
        badgeClass: s.roleBadgeClass,
        image: s.image,
      })),
    []
  );

  const handleFilterChange = (nextFilter: OsisFilter) => {
    setSideFilter(nextFilter);
    const firstMatchIndex =
      nextFilter === 'semua'
        ? 0
        : OSIS_SCREENS.findIndex((item) => item.side === nextFilter);
    if (firstMatchIndex >= 0) {
      setActiveIdx(firstMatchIndex);
    }
  };

  const focusSideInViewer = (side: OsisSideCategory) => {
    handleFilterChange(side);
    const viewerEl = document.getElementById('viewer-aplikasi');
    if (viewerEl) {
      viewerEl.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  const prev = () => {
    if (visibleScreens.length === 0) return;
    const prevPos =
      activePosInVisible === 0
        ? visibleScreens.length - 1
        : activePosInVisible - 1;
    setActiveIdx(visibleScreens[prevPos].globalIndex);
  };

  const next = () => {
    if (visibleScreens.length === 0) return;
    const nextPos = (activePosInVisible + 1) % visibleScreens.length;
    setActiveIdx(visibleScreens[nextPos].globalIndex);
  };

  return (
    <section
      id="tampilan-aplikasi"
      className="py-16 sm:py-20 bg-white border-y border-slate-200/80 scroll-mt-28"
    >
      <div className="max-w-7xl mx-auto px-4 space-y-16">
        {/* Viewer Interaktif Desktop / Kiosk */}
        <div id="viewer-aplikasi" className="scroll-mt-28">
          <div className="text-center max-w-3xl mx-auto mb-8 space-y-3">
            <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-widest text-brand-blue-dark bg-brand-blue/10 border border-brand-blue/20 px-3.5 py-1.5 rounded-full">
              <Monitor className="w-3.5 h-3.5 text-brand-blue" />
              <span>Tampilan Aplikasi Web &amp; Kiosk Bilik Suara PC</span>
            </span>
            <h2 className="font-display text-2xl sm:text-4xl font-bold text-brand-night">
              Pratinjau Antarmuka Sisi Pemilih (Client) &amp; Administrator
            </h2>
            <p className="text-sm sm:text-base text-slate-600">
              Seluruh tangkapan layar di bawah ini dirender langsung dari aplikasi E-Voting OSIS menggunakan <strong>data simulasi/dummy</strong> (bukan identitas asli siswa maupun panitia). Klik layar untuk memperbesar.
            </p>
            <div className="ornament-divider-light justify-center pt-1">
              <span />
            </div>
          </div>

          {/* Filter Tab */}
          <div className="flex flex-wrap items-center justify-center gap-2 mb-8">
            {OSIS_FILTERS.map((tab) => {
              const isSelected = sideFilter === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => handleFilterChange(tab.id)}
                  className={`px-4 py-2 rounded-full text-xs sm:text-sm font-bold border transition-all ${
                    isSelected
                      ? 'bg-brand-night text-white border-brand-night shadow-md'
                      : 'bg-slate-50 text-slate-700 border-slate-200 hover:border-brand-blue/50 hover:bg-sky-50/70'
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-start">
            {/* Kiri: Daftar Layar */}
            <div className="lg:col-span-4 space-y-2.5 max-h-[640px] overflow-y-auto pr-1">
              {visibleScreens.map(({ screen, globalIndex }, pos) => {
                const isActive = globalIndex === activeIdx;
                return (
                  <button
                    key={screen.id}
                    type="button"
                    onClick={() => setActiveIdx(globalIndex)}
                    className={`w-full text-left rounded-2xl p-3.5 border transition-all duration-200 flex items-start gap-3 ${
                      isActive
                        ? 'bg-gradient-to-r from-[#EFF8FF] to-white border-brand-blue shadow-[0_8px_24px_rgba(1,146,220,0.12)]'
                        : 'bg-white border-slate-200/90 hover:border-brand-blue/40 hover:bg-slate-50/70'
                    }`}
                  >
                    <span
                      className={`w-7 h-7 rounded-lg text-xs font-bold flex items-center justify-center shrink-0 mt-0.5 transition-colors ${
                        isActive
                          ? 'bg-brand-blue text-white'
                          : 'bg-slate-100 text-slate-600'
                      }`}
                    >
                      {String(pos + 1).padStart(2, '0')}
                    </span>
                    <div className="min-w-0 flex-1 space-y-1">
                      <div className="flex flex-wrap items-center justify-between gap-1.5">
                        <span
                          className={`font-bold text-xs sm:text-sm leading-snug ${
                            isActive ? 'text-brand-blue-dark' : 'text-brand-night'
                          }`}
                        >
                          {screen.title}
                        </span>
                        <span
                          className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${screen.roleBadgeClass}`}
                        >
                          {screen.role}
                        </span>
                      </div>
                      {isActive && (
                        <p className="text-xs text-slate-600 leading-relaxed pt-0.5">
                          {screen.summary}
                        </p>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>

            {/* Kanan: Bingkai Desktop/Kiosk & Detail Aktif */}
            <div className="lg:col-span-8 bg-gradient-to-br from-[#F3F9FF] via-white to-[#ECFEFF]/50 rounded-3xl border border-slate-200/90 p-5 sm:p-7 shadow-sm space-y-6">
              {/* Bingkai Browser/Kiosk Desktop */}
              <div className="space-y-3">
                <button
                  type="button"
                  onClick={() => setLightboxIdx(activeIdx)}
                  className="group block w-full rounded-2xl border-[6px] border-brand-night bg-brand-night shadow-[0_24px_55px_rgba(6,26,46,0.20)] overflow-hidden focus:outline-none focus:ring-4 focus:ring-brand-blue/30 text-left"
                  aria-label={`Perbesar tampilan ${active.title}`}
                >
                  {/* Bar Judul Browser/Kiosk */}
                  <div className="flex items-center justify-between gap-3 px-3.5 py-2 bg-slate-900/95 border-b border-white/10">
                    <div className="flex items-center gap-1.5">
                      <span className="w-2.5 h-2.5 rounded-full bg-rose-400/90" />
                      <span className="w-2.5 h-2.5 rounded-full bg-amber-400/90" />
                      <span className="w-2.5 h-2.5 rounded-full bg-emerald-400/90" />
                    </div>
                    <span className="text-[11px] font-mono text-slate-300 truncate">
                      {active.urlLabel}
                    </span>
                    <span className="text-[10px] font-semibold text-brand-gold-light shrink-0">
                      Data Dummy
                    </span>
                  </div>
                  <div className="relative bg-slate-950 overflow-hidden aspect-[16/10] flex items-center justify-center">
                    <img
                      src={active.image}
                      alt={active.title}
                      className="w-full h-full object-cover object-top group-hover:scale-[1.015] transition-transform duration-300"
                    />
                    <div className="absolute inset-0 bg-brand-night/0 group-hover:bg-brand-night/30 transition-colors flex items-center justify-center">
                      <span className="opacity-0 group-hover:opacity-100 transition-opacity inline-flex items-center gap-1.5 rounded-full bg-white/95 text-brand-night text-xs font-bold px-4 py-2 shadow-lg">
                        <ZoomIn className="w-4 h-4 text-brand-blue" />
                        <span>Perbesar Tampilan Penuh</span>
                      </span>
                    </div>
                  </div>
                </button>

                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5">
                    <button
                      type="button"
                      onClick={prev}
                      aria-label="Layar sebelumnya"
                      className="p-2 rounded-full bg-white border border-slate-200 text-brand-night hover:border-brand-blue hover:text-brand-blue transition-colors shadow-sm"
                    >
                      <ChevronLeft className="w-4 h-4" />
                    </button>
                    <span className="text-xs font-semibold text-slate-500">
                      {activePosInVisible + 1} / {visibleScreens.length}
                    </span>
                    <button
                      type="button"
                      onClick={next}
                      aria-label="Layar berikutnya"
                      className="p-2 rounded-full bg-white border border-slate-200 text-brand-night hover:border-brand-blue hover:text-brand-blue transition-colors shadow-sm"
                    >
                      <ChevronRight className="w-4 h-4" />
                    </button>
                  </div>
                  <button
                    type="button"
                    onClick={() => setLightboxIdx(activeIdx)}
                    className="inline-flex items-center gap-1.5 text-xs font-bold text-brand-blue-dark hover:text-brand-blue transition-colors"
                  >
                    <ZoomIn className="w-3.5 h-3.5" />
                    <span>Buka Layar Penuh</span>
                  </button>
                </div>
              </div>

              {/* Detail Layar Aktif */}
              <div className="space-y-3 pt-2 border-t border-slate-200/80">
                <div className="flex flex-wrap items-center gap-2">
                  <span
                    className={`inline-block text-xs font-bold px-3 py-1 rounded-full border ${active.roleBadgeClass}`}
                  >
                    {active.role}
                  </span>
                  <h3 className="font-display text-lg sm:text-xl font-bold text-brand-night leading-snug">
                    {active.title}
                  </h3>
                </div>
                <p className="text-sm text-slate-600 leading-relaxed">
                  {active.summary}
                </p>
                <ul className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 pt-1">
                  {active.highlights.map((item) => (
                    <li
                      key={item}
                      className="flex items-start gap-2 rounded-xl bg-white border border-slate-200/80 p-3 text-xs text-slate-700"
                    >
                      <CheckCircle2 className="w-4 h-4 text-brand-blue shrink-0 mt-0.5" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>

              {/* Thumbnail Strip */}
              <div className="pt-4 border-t border-slate-200/80 flex flex-wrap gap-2">
                {visibleScreens.map(({ screen, globalIndex }) => {
                  const isActive = globalIndex === activeIdx;
                  return (
                    <button
                      key={screen.id}
                      type="button"
                      onClick={() => {
                        setActiveIdx(globalIndex);
                        setLightboxIdx(globalIndex);
                      }}
                      title={`Perbesar ${screen.title}`}
                      className={`group relative w-24 sm:w-28 aspect-[16/10] rounded-xl overflow-hidden border-2 transition-all bg-slate-900 ${
                        isActive
                          ? 'border-brand-blue ring-2 ring-brand-blue/25 scale-[1.03]'
                          : 'border-slate-200 opacity-80 hover:opacity-100'
                      }`}
                    >
                      <img
                        src={screen.image}
                        alt={screen.title}
                        loading="lazy"
                        className="w-full h-full object-cover object-top block"
                      />
                      <span className="absolute inset-0 bg-brand-night/0 group-hover:bg-brand-night/30 transition-colors flex items-center justify-center">
                        <ZoomIn className="w-4 h-4 text-white opacity-0 group-hover:opacity-100 transition-opacity drop-shadow" />
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </div>

        {/* Penjelasan & Galeri Per Sisi (Client & Admin) */}
        <div id="sisi-pengguna" className="scroll-mt-28 space-y-8">
          <div className="text-center max-w-3xl mx-auto space-y-2.5">
            <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-widest text-brand-blue-dark bg-sky-50 border border-sky-200 px-3.5 py-1.5 rounded-full">
              2 Sisi Antarmuka Terpisah
            </span>
            <h3 className="font-display text-2xl sm:text-3xl font-bold text-brand-night">
              Penjelasan &amp; Tangkapan Layar Sisi Client &amp; Admin
            </h3>
            <p className="text-sm sm:text-base text-slate-600">
              Pemilih hanya melihat antarmuka bilik suara yang bersih dan rahasia, sementara Panitia/Admin memiliki kontrol penuh atas keamanan Kiosk, data kandidat, dan hitung suara real-time.
            </p>
          </div>

          <div className="space-y-6">
            {SIDE_GUIDES.map((guide) => {
              const sideScreens = OSIS_SCREENS.map((screen, index) => ({
                screen,
                globalIndex: index,
              })).filter(({ screen }) => screen.side === guide.id);

              const SideIcon = guide.icon === 'client' ? Vote : ShieldCheck;

              return (
                <div
                  key={guide.id}
                  className={`rounded-3xl border ${guide.borderClass} bg-gradient-to-br ${guide.accentClass} p-6 sm:p-8 shadow-sm`}
                >
                  <div className="grid grid-cols-1 lg:grid-cols-12 gap-7 items-center">
                    <div className="lg:col-span-5 space-y-4">
                      <span
                        className={`inline-flex items-center gap-1.5 text-xs font-bold px-3 py-1 rounded-full border ${guide.badgeClass}`}
                      >
                        <SideIcon className="w-3.5 h-3.5" />
                        <span>{guide.badgeText}</span>
                      </span>
                      <div>
                        <h4 className="font-display text-xl sm:text-2xl font-bold text-brand-night">
                          {guide.title}
                        </h4>
                        <p className="text-xs sm:text-sm font-semibold text-brand-blue-dark mt-0.5">
                          {guide.subtitle}
                        </p>
                      </div>
                      <p className="text-sm text-slate-600 leading-relaxed">
                        {guide.description}
                      </p>
                      <ul className="space-y-2 pt-1">
                        {guide.capabilities.map((cap) => (
                          <li
                            key={cap}
                            className="flex items-start gap-2 text-xs sm:text-sm text-slate-700"
                          >
                            <CheckCircle2 className="w-4 h-4 text-brand-blue shrink-0 mt-0.5" />
                            <span>{cap}</span>
                          </li>
                        ))}
                      </ul>
                      <div className="pt-2">
                        <button
                          type="button"
                          onClick={() => focusSideInViewer(guide.id)}
                          className="inline-flex items-center gap-2 rounded-full bg-white border border-slate-300 hover:border-brand-blue hover:text-brand-blue-dark px-4 py-2 text-xs font-bold text-brand-night shadow-sm transition-colors"
                        >
                          <Monitor className="w-3.5 h-3.5 text-brand-blue" />
                          <span>Tampilkan {guide.title} di Viewer</span>
                        </button>
                      </div>
                    </div>

                    <div className="lg:col-span-7">
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                        {sideScreens.map(({ screen, globalIndex }) => (
                          <button
                            key={screen.id}
                            type="button"
                            onClick={() => {
                              setActiveIdx(globalIndex);
                              setLightboxIdx(globalIndex);
                            }}
                            className="group text-left bg-white rounded-2xl p-2.5 border border-slate-200/90 hover:border-brand-blue hover:shadow-md transition-all focus:outline-none focus:ring-2 focus:ring-brand-blue/30"
                          >
                            <div className="relative rounded-xl overflow-hidden bg-slate-900 border border-slate-200 aspect-[16/10]">
                              <img
                                src={screen.image}
                                alt={screen.title}
                                loading="lazy"
                                className="w-full h-full object-cover object-top block group-hover:scale-[1.03] transition-transform duration-300"
                              />
                              <span className="absolute inset-0 bg-brand-night/0 group-hover:bg-brand-night/30 transition-colors flex items-center justify-center">
                                <span className="opacity-0 group-hover:opacity-100 transition-opacity inline-flex items-center gap-1 rounded-full bg-white/95 text-brand-night text-[11px] font-bold px-3 py-1 shadow">
                                  <ZoomIn className="w-3.5 h-3.5 text-brand-blue" />
                                  <span>Perbesar</span>
                                </span>
                              </span>
                            </div>
                            <p className="mt-2 px-1 text-xs font-bold text-brand-night leading-snug group-hover:text-brand-blue-dark">
                              {screen.shortLabel}
                            </p>
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      <MobileScreenLightbox
        slides={lightboxSlides}
        activeIndex={lightboxIdx}
        onClose={() => setLightboxIdx(null)}
        onChangeIndex={(nextIndex) => {
          setLightboxIdx(nextIndex);
          setActiveIdx(nextIndex);
        }}
        maxWidthClass="max-w-5xl"
      />
    </section>
  );
}
