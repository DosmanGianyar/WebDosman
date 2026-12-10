'use client';

import React, { useMemo, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Smartphone,
  ZoomIn,
  CheckCircle2,
  GraduationCap,
  UserCheck,
  Users,
} from 'lucide-react';
import MobileScreenLightbox from '@/components/MobileScreenLightbox';

export type PortalCategory = 'siswa' | 'guru' | 'orangtua';
type PortalFilter = 'semua' | PortalCategory;

export interface MobileScreenItem {
  id: string;
  portal: PortalCategory;
  title: string;
  shortLabel: string;
  role: string;
  roleBadgeClass: string;
  image: string;
  summary: string;
  highlights: string[];
}

interface PortalGuide {
  id: PortalCategory;
  title: string;
  subtitle: string;
  badgeText: string;
  badgeClass: string;
  accentClass: string;
  borderClass: string;
  description: string;
  capabilities: string[];
  icon: 'siswa' | 'guru' | 'orangtua';
}

const PORTAL_GUIDES: PortalGuide[] = [
  {
    id: 'siswa',
    title: 'Tampilan Portal Siswa',
    subtitle: 'Presensi GPS, Kartu Pelajar Digital & Layanan Mandiri',
    badgeText: 'Portal Siswa • 5 Layar Utama',
    badgeClass: 'bg-blue-50 text-blue-700 border-blue-200',
    accentClass: 'from-[#EFF8FF] to-white',
    borderClass: 'border-blue-200/80',
    icon: 'siswa',
    description:
      'Dirancang untuk mendukung seluruh aktivitas harian peserta didik SMA Negeri 1 Gianyar dalam satu genggaman: absensi swafoto berbasis GPS radius sekolah, Kartu Pelajar Digital dengan Aksara Bali, banner kepengurusan OSIS/MPK, pengajuan perizinan tanpa kertas, hingga pemantauan jadwal dan e-katalog perpustakaan.',
    capabilities: [
      'Presensi kamera GPS langsung + rekap kalender kehadiran bulanan',
      'Pengajuan Izin, Sakit, Dispensasi, Izin Pulang Awal & Bimbingan Guru Wali/BK',
      'Pantauan kehadiran guru mengajar per jam KBM, jadwal harian/mingguan, & nilai',
      'Layanan Sarana Prasarana, e-katalog perpustakaan digital, & pelaporan kerusakan aset',
    ],
  },
  {
    id: 'guru',
    title: 'Tampilan Portal Guru',
    subtitle: 'Pembelajaran KBM, Penilaian, Piket Gerbang & Pembina',
    badgeText: 'Portal Guru • 3 Layar Utama',
    badgeClass: 'bg-amber-50 text-amber-800 border-amber-200',
    accentClass: 'from-[#FFFBEB] to-white',
    borderClass: 'border-amber-200/80',
    icon: 'guru',
    description:
      'Ruang kerja mobile khusus pendidik, wali kelas, guru piket, dan pembina ekstrakurikuler/OSIS. Mempercepat operasional di lapangan tanpa harus membuka laptop—mulai dari menjalankan sesi mengajar & jurnal KBM, input TP dan nilai siswa, verifikasi keterlambatan di gerbang, hingga pencatatan prestasi serta poin karakter SIPINTER.',
    capabilities: [
      'Kelola Organisasi & Persetujuan Anggota untuk Pembina OSIS/MPK serta Ekskul',
      'Tab Mengajar: Sesi KBM & jurnal, Tujuan Pembelajaran (TP), input & rekap nilai siswa',
      'Tab Layanan & Perwalian: Piket Gerbang, Scan Kartu Pelajar QR, & SIPINTER',
      'Persetujuan cepat surat izin siswa dan pengajuan pulang awal berbasis mobile',
    ],
  },
  {
    id: 'orangtua',
    title: 'Tampilan Portal Orang Tua',
    subtitle: 'Transparansi Kehadiran, Karakter SIPINTER & Prestasi Anak',
    badgeText: 'Portal Orang Tua • 3 Layar Utama',
    badgeClass: 'bg-teal-50 text-teal-700 border-teal-200',
    accentClass: 'from-[#F0FDFA] to-white',
    borderClass: 'border-teal-200/80',
    icon: 'orangtua',
    description:
      'Menghubungkan sekolah dan keluarga secara langsung 24/7. Orang tua atau wali murid cukup masuk menggunakan akun tertaut untuk melihat bukti jam datang dan pulang anak, ringkasan status bulanan, catatan pembinaan karakter positif maupun kedisiplinan (SIPINTER), hingga berkomunikasi dengan Wali Kelas.',
    capabilities: [
      'Dasbor keluarga terintegrasi profil siswa & 6 akses cepat informasi anak',
      'Riwayat Presensi real-time: rekap Hadir, Terlambat, Izin, Sakit, Dispensasi & log harian',
      'Laporan SIPINTER transparan antara Apresiasi Karakter dan Kedisiplinan Karakter',
      'Akses portofolio prestasi siswa, tata tertib sekolah, serta chat Wali Kelas',
    ],
  },
];

const MOBILE_SCREENS: MobileScreenItem[] = [
  {
    id: 'login',
    portal: 'siswa',
    title: 'Autentikasi & Login Multi-Role',
    shortLabel: 'Login Multi-Role',
    role: 'Semua Pengguna',
    roleBadgeClass: 'bg-sky-50 text-brand-blue-dark border-sky-200',
    image: '/images/simak/mobile-login.webp',
    summary:
      'Satu pintu masuk aman berbasis NIS, NIP, atau Email dengan identitas resmi SMA Negeri 1 Gianyar, slogan Widya Wahana Bhakti, serta proteksi penguncian perangkat (Device Lock / Biometrik).',
    highlights: [
      'Deteksi peran otomatis (Admin, Guru, Siswa, Orang Tua)',
      'Pengajuan lupa kata sandi terverifikasi langsung dari aplikasi',
      'Desain bersih dengan sentuhan identitas Aksara Bali sekolah',
    ],
  },
  {
    id: 'beranda',
    portal: 'siswa',
    title: 'Beranda Siswa, OSIS/MPK & Kartu Pelajar',
    shortLabel: 'Beranda Siswa',
    role: 'Portal Siswa',
    roleBadgeClass: 'bg-blue-50 text-blue-700 border-blue-200',
    image: '/images/simak/mobile-beranda.webp',
    summary:
      'Dasbor utama siswa terbaru yang menampilkan kalender kehadiran mingguan berwarna, banner khusus Pengurus OSIS/MPK, akses cepat Kartu Pelajar Digital beraksara Bali, status presensi datang-pulang, serta riwayat presensi terkini.',
    highlights: [
      'Banner akses cepat manajemen program kerja untuk Pengurus OSIS / MPK',
      'Kartu Pelajar Digital siap pindai QR dengan identitas Aksara Bali',
      'Tombol tengah Presensi Kamera GPS + Live Face Verification',
    ],
  },
  {
    id: 'kesiswaan',
    portal: 'siswa',
    title: 'Layanan Kesiswaan & Perizinan Mandiri',
    shortLabel: 'Kesiswaan Siswa',
    role: 'Portal Siswa',
    roleBadgeClass: 'bg-indigo-50 text-indigo-700 border-indigo-200',
    image: '/images/simak/mobile-kesiswaan.webp',
    summary:
      'Pusat pengajuan layanan kesiswaan tanpa kertas: mulai dari ringkasan kedisiplinan & SIPINTER, pengajuan Izin/Sakit/Dispensasi dengan lampiran surat, Izin Pulang Awal (ber-Barcode Gate Pass), koreksi Lupa Absen, hingga bimbingan Guru BK/Wali.',
    highlights: [
      'Pengajuan Izin, Sakit, & Dispensasi dengan unggah bukti surat',
      'Izin Pulang Lebih Awal terhubung ke persetujuan Guru Piket',
      'Akses Bimbingan Guru Wali, Konsultasi BK, Ekstrakurikuler & Prestasi',
    ],
  },
  {
    id: 'kurikulum',
    portal: 'siswa',
    title: 'Kurikulum, Guru Wali, Jadwal & Nilai',
    shortLabel: 'Kurikulum Siswa',
    role: 'Portal Siswa',
    roleBadgeClass: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    image: '/images/simak/mobile-kurikulum.webp',
    summary:
      'Menu terstruktur untuk melihat informasi Guru Wali, pantauan kehadiran guru mengajar di kelas secara real-time, bimbingan akademik, jadwal harian & mingguan, kalender pendidikan, serta rekap nilai.',
    highlights: [
      'Tab cepat Jadwal Harian, Mingguan, Kalender Akademik, & Nilai',
      'Pantauan real-time kehadiran guru mengajar per jam KBM',
      'Riwayat bimbingan akademik dan karakter bersama Guru Wali',
    ],
  },
  {
    id: 'prasarana',
    portal: 'siswa',
    title: 'Sarana Prasarana & E-Perpustakaan',
    shortLabel: 'Prasarana & Perpus',
    role: 'Portal Siswa & Guru',
    roleBadgeClass: 'bg-violet-50 text-violet-700 border-violet-200',
    image: '/images/simak/mobile-prasarana.webp',
    summary:
      'Digitalisasi fasilitas sekolah dan literasi: telusuri E-Katalog Buku Digital Perpustakaan Sekolah, pinjam barang atau ruangan, pantau daftar pinjaman aktif, hingga laporkan kerusakan fasilitas secara langsung.',
    highlights: [
      'Kartu unggulan Perpustakaan Sekolah & E-Katalog Buku Digital',
      'Peminjaman sarana prasarana KBM lengkap dengan pantauan pinjaman',
      'Pelaporan kerusakan fasilitas langsung terhubung ke tim sarpras',
    ],
  },
  {
    id: 'guru',
    portal: 'guru',
    title: 'Beranda Guru & Pembina OSIS / Ekskul',
    shortLabel: 'Beranda Guru',
    role: 'Portal Guru',
    roleBadgeClass: 'bg-amber-50 text-amber-800 border-amber-200',
    image: '/images/simak/mobile-guru.webp',
    summary:
      'Ruang kerja utama pendidik di SIMAK Mobile v1.6: dilengkapi banner Pembina OSIS untuk Kelola Organisasi & Persetujuan Anggota, status presensi guru, Piket Gerbang, Scan Kartu Pelajar QR, Pembina Ekstrakurikuler, dan jadwal mengajar hari ini.',
    highlights: [
      'Banner Pembina OSIS: Kelola Organisasi & Persetujuan Anggota OSIS/MPK',
      'Akses 1-klik Piket Gerbang, Scan Kartu QR, dan Pembina Ekstrakurikuler',
      'Jadwal mengajar hari ini beserta kelas dan jam pembelajaran',
    ],
  },
  {
    id: 'guru-mengajar',
    portal: 'guru',
    title: 'Tab Mengajar: Sesi KBM, TP & Nilai Siswa',
    shortLabel: 'Guru Mengajar',
    role: 'Portal Guru',
    roleBadgeClass: 'bg-amber-50 text-amber-800 border-amber-200',
    image: '/images/simak/mobile-guru-mengajar.webp',
    summary:
      'Sub-menu pembelajaran lengkap bagi guru mata pelajaran untuk membuka sesi mengajar (presensi kelas & jurnal KBM), mengelola daftar Tujuan Pembelajaran (TP), menginput nilai siswa, hingga meninjau rekap nilai per rombel.',
    highlights: [
      'Sesi Mengajar terpadu antara absensi kehadiran siswa & jurnal KBM',
      'Pengelolaan Tujuan Pembelajaran (TP) per mata pelajaran dan tingkat',
      'Input Nilai Siswa & Rekap Nilai Siswa langsung dari aplikasi ponsel',
    ],
  },
  {
    id: 'guru-layanan',
    portal: 'guru',
    title: 'Tab Layanan: Piket, Ekskul, SIPINTER & Izin',
    shortLabel: 'Layanan Guru',
    role: 'Portal Guru',
    roleBadgeClass: 'bg-amber-50 text-amber-800 border-amber-200',
    image: '/images/simak/mobile-guru-layanan.webp',
    summary:
      'Pusat tugas tambahan pendidik dan perwalian: pencatatan Juara & Prestasi siswa binaan, absensi & jurnal Ekstrakurikuler, piket gerbang pagi, pencatatan poin karakter SIPINTER, tata tertib, serta persetujuan surat izin dan pulang awal.',
    highlights: [
      'Ekstrakurikuler (Absen & Jurnal) serta pelaporan Juara & Prestasi binaan',
      'Piket Gerbang & modul SIPINTER (Apresiasi dan Kedisiplinan Karakter)',
      'Persetujuan Surat Izin dan Pulang Awal siswa secara paperless',
    ],
  },
  {
    id: 'ortu',
    portal: 'orangtua',
    title: 'Dasbor Pemantauan Orang Tua 24/7',
    shortLabel: 'Beranda Ortu',
    role: 'Portal Orang Tua',
    roleBadgeClass: 'bg-teal-50 text-teal-700 border-teal-200',
    image: '/images/simak/mobile-ortu.webp',
    summary:
      'Transparansi penuh antara sekolah dan keluarga. Orang tua/wali melihat kartu identitas anak tertaut beserta 6 menu utama: Riwayat Absensi, Catatan Karakter (SIPINTER), Prestasi Siswa, Chat Wali Kelas, Tata Tertib, dan Profil Orang Tua.',
    highlights: [
      '6 menu pemantauan anak yang ringkas, ramah, dan mudah dipahami orang tua',
      'Tautan langsung komunikasi sekolah melalui fitur Chat Wali Kelas',
      'Akses cepat buku Tata Tertib serta profil akun orang tua/wali',
    ],
  },
  {
    id: 'ortu-absensi',
    portal: 'orangtua',
    title: 'Riwayat Presensi & Jam Masuk/Pulang Anak',
    shortLabel: 'Absensi Anak',
    role: 'Portal Orang Tua',
    roleBadgeClass: 'bg-teal-50 text-teal-700 border-teal-200',
    image: '/images/simak/mobile-ortu-absensi.webp',
    summary:
      'Pemantauan kehadiran harian putra-putri per bulan: menampilkan statistik lengkap 6 kategori (Hadir, Terlambat, Alpa, Izin, Sakit, Dispensasi) lengkap dengan jam ketibaan gerbang pagi dan jam kepulangan setiap hari.',
    highlights: [
      'Rekap bulanan 6 status kehadiran siswa dengan indikator warna jelas',
      'Log harian jam Masuk dan jam Pulang untuk memastikan anak tiba aman',
      'Dapat diklik untuk melihat bukti verifikasi presensi sekolah',
    ],
  },
  {
    id: 'ortu-karakter',
    portal: 'orangtua',
    title: 'Catatan Karakter (SIPINTER) Anak',
    shortLabel: 'SIPINTER Anak',
    role: 'Portal Orang Tua',
    roleBadgeClass: 'bg-teal-50 text-teal-700 border-teal-200',
    image: '/images/simak/mobile-ortu-karakter.webp',
    summary:
      'Laporan real-time pembinaan karakter putra-putri di sekolah melalui SIPINTER. Orang tua dapat memantau perbandingan total Apresiasi Karakter dan Kedisiplinan Karakter beserta catatan pencatat, tanggal, serta keterangannya.',
    highlights: [
      'Ringkasan poin Apresiasi Karakter vs Kedisiplinan Karakter secara transparan',
      'Riwayat rinci catatan positif maupun pembinaan disertai keterangan kejadian',
      'Mendukung sinergi pembinaan karakter antara orang tua dan Wali Kelas/BK',
    ],
  },
];

const PORTAL_FILTERS: { id: PortalFilter; label: string }[] = [
  { id: 'semua', label: 'Semua Layar (11)' },
  { id: 'siswa', label: 'Tampilan Siswa (5)' },
  { id: 'guru', label: 'Tampilan Guru (3)' },
  { id: 'orangtua', label: 'Tampilan Orang Tua (3)' },
];

export default function SimakShowcaseClient() {
  const [portalFilter, setPortalFilter] = useState<PortalFilter>('semua');
  const [activeIdx, setActiveIdx] = useState(0);
  const [lightboxIdx, setLightboxIdx] = useState<number | null>(null);

  const visibleScreens = useMemo(
    () =>
      MOBILE_SCREENS.map((screen, index) => ({ screen, globalIndex: index })).filter(
        ({ screen }) => portalFilter === 'semua' || screen.portal === portalFilter
      ),
    [portalFilter]
  );

  const active = MOBILE_SCREENS[activeIdx] ?? MOBILE_SCREENS[0];
  const activePosInVisible = Math.max(
    0,
    visibleScreens.findIndex((item) => item.globalIndex === activeIdx)
  );

  const lightboxSlides = useMemo(
    () =>
      MOBILE_SCREENS.map((s) => ({
        id: s.id,
        title: s.title,
        badge: s.role,
        badgeClass: s.roleBadgeClass,
        image: s.image,
      })),
    []
  );

  const handleFilterChange = (nextFilter: PortalFilter) => {
    setPortalFilter(nextFilter);
    const firstMatchIndex =
      nextFilter === 'semua'
        ? 0
        : MOBILE_SCREENS.findIndex((item) => item.portal === nextFilter);
    if (firstMatchIndex >= 0) {
      setActiveIdx(firstMatchIndex);
    }
  };

  const focusPortalInViewer = (portal: PortalCategory) => {
    handleFilterChange(portal);
    const viewerEl = document.getElementById('viewer-ponsel');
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
      id="tampilan-mobile"
      className="py-16 sm:py-20 bg-white border-y border-slate-200/80 scroll-mt-28"
    >
      <div className="max-w-7xl mx-auto px-4 space-y-16">
        {/* Header & Interactive Phone Viewer */}
        <div id="viewer-ponsel" className="scroll-mt-28">
          <div className="text-center max-w-3xl mx-auto mb-8 space-y-3">
            <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-widest text-brand-blue-dark bg-brand-blue/10 border border-brand-blue/20 px-3.5 py-1.5 rounded-full">
              <Smartphone className="w-3.5 h-3.5 text-brand-blue" />
              <span>Tampilan Aplikasi Mobile Flutter (Android &amp; iOS)</span>
            </span>
            <h2 className="font-display text-2xl sm:text-4xl font-bold text-brand-night">
              Pratinjau Antarmuka Siswa, Guru &amp; Orang Tua
            </h2>
            <p className="text-sm sm:text-base text-slate-600">
              Pilih peran portal di bawah ini untuk melihat tampilan asli SIMAK DOSMAN versi terbaru di perangkat Android dan iPhone. Klik layar ponsel atau gambar mana pun untuk memperbesar.
            </p>
            <div className="ornament-divider-light justify-center pt-1">
              <span />
            </div>
          </div>

          {/* Filter Tab 3 Portal */}
          <div className="flex flex-wrap items-center justify-center gap-2 mb-8">
            {PORTAL_FILTERS.map((tab) => {
              const isSelected = portalFilter === tab.id;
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
            {/* Kiri: Daftar Pilihan Layar */}
            <div className="lg:col-span-5 space-y-2.5 max-h-[620px] overflow-y-auto pr-1">
              {visibleScreens.map(({ screen, globalIndex }, pos) => {
                const isActive = globalIndex === activeIdx;
                return (
                  <button
                    key={screen.id}
                    type="button"
                    onClick={() => setActiveIdx(globalIndex)}
                    className={`w-full text-left rounded-2xl p-4 border transition-all duration-200 flex items-start gap-3.5 ${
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
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span
                          className={`font-bold text-sm leading-snug ${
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

            {/* Tengah/Kanan: Smartphone Frame & Detail Aktif */}
            <div className="lg:col-span-7 bg-gradient-to-br from-[#F3F9FF] via-white to-[#FFFBEB]/60 rounded-3xl border border-slate-200/90 p-6 sm:p-8 shadow-sm">
              <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-center">
                {/* Bingkai Smartphone CSS Murni */}
                <div className="md:col-span-6 flex flex-col items-center">
                  <button
                    type="button"
                    onClick={() => setLightboxIdx(activeIdx)}
                    className="group relative w-[230px] sm:w-[250px] rounded-[36px] border-[9px] border-brand-night bg-brand-night shadow-[0_24px_60px_rgba(6,26,46,0.22)] overflow-hidden focus:outline-none focus:ring-4 focus:ring-brand-blue/30"
                    aria-label={`Perbesar tampilan ${active.title}`}
                  >
                    <div
                      aria-hidden="true"
                      className="mx-auto my-1.5 h-1.5 w-14 rounded-full bg-slate-700"
                    />
                    <div className="relative bg-white overflow-hidden rounded-[24px]">
                      <img
                        src={active.image}
                        alt={active.title}
                        className="w-full h-auto block group-hover:scale-[1.02] transition-transform duration-300"
                      />
                      <div className="absolute inset-0 bg-brand-night/0 group-hover:bg-brand-night/25 transition-colors flex items-center justify-center">
                        <span className="opacity-0 group-hover:opacity-100 transition-opacity inline-flex items-center gap-1.5 rounded-full bg-white/95 text-brand-night text-xs font-bold px-3.5 py-2 shadow-lg">
                          <ZoomIn className="w-3.5 h-3.5 text-brand-blue" />
                          <span>Perbesar Layar</span>
                        </span>
                      </div>
                    </div>
                  </button>

                  <div className="flex items-center gap-3 mt-4">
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
                </div>

                {/* Detail Layar Aktif */}
                <div className="md:col-span-6 space-y-4">
                  <span
                    className={`inline-block text-xs font-bold px-3 py-1 rounded-full border ${active.roleBadgeClass}`}
                  >
                    {active.role}
                  </span>
                  <h3 className="font-display text-xl sm:text-2xl font-bold text-brand-night leading-snug">
                    {active.title}
                  </h3>
                  <p className="text-sm text-slate-600 leading-relaxed">
                    {active.summary}
                  </p>
                  <div className="space-y-2.5 pt-1">
                    <div className="text-xs font-bold uppercase tracking-wider text-brand-blue-dark">
                      Kemampuan Utama Layar Ini
                    </div>
                    <ul className="space-y-2">
                      {active.highlights.map((item) => (
                        <li
                          key={item}
                          className="flex items-start gap-2 text-xs sm:text-sm text-slate-700"
                        >
                          <CheckCircle2 className="w-4 h-4 text-brand-blue shrink-0 mt-0.5" />
                          <span>{item}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
              </div>

              {/* Thumbnail Strip Responsif (Klik untuk Perbesar) */}
              <div className="mt-6 pt-5 border-t border-slate-200/80 flex flex-wrap gap-2.5 justify-center sm:justify-start">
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
                      className={`group relative w-14 sm:w-16 rounded-xl overflow-hidden border-2 transition-all bg-white ${
                        isActive
                          ? 'border-brand-blue ring-2 ring-brand-blue/25 scale-[1.04]'
                          : 'border-slate-200 opacity-80 hover:opacity-100'
                      }`}
                    >
                      <img
                        src={screen.image}
                        alt={screen.title}
                        loading="lazy"
                        className="w-full h-auto block"
                      />
                      <span className="absolute inset-0 bg-brand-night/0 group-hover:bg-brand-night/25 transition-colors flex items-center justify-center">
                        <ZoomIn className="w-4 h-4 text-white opacity-0 group-hover:opacity-100 transition-opacity drop-shadow" />
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </div>

        {/* Penjelasan Masing-Masing Portal (Siswa, Guru, Orang Tua) + Screenshot */}
        <div id="portal-pengguna" className="scroll-mt-28 space-y-8">
          <div className="text-center max-w-3xl mx-auto space-y-2.5">
            <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-widest text-brand-blue-dark bg-sky-50 border border-sky-200 px-3.5 py-1.5 rounded-full">
              3 Portal Pengguna Terintegrasi
            </span>
            <h3 className="font-display text-2xl sm:text-3xl font-bold text-brand-night">
              Penjelasan &amp; Tangkapan Layar Per Portal
            </h3>
            <p className="text-sm sm:text-base text-slate-600">
              Setiap akun login otomatis menampilkan antarmuka yang disesuaikan dengan kebutuhan perannya. Klik salah satu tangkapan layar untuk memperbesar atau muat langsung ke simulasi ponsel.
            </p>
          </div>

          <div className="space-y-6">
            {PORTAL_GUIDES.map((guide) => {
              const portalScreens = MOBILE_SCREENS.map((screen, index) => ({
                screen,
                globalIndex: index,
              })).filter(({ screen }) => screen.portal === guide.id);

              const PortalIcon =
                guide.icon === 'siswa'
                  ? GraduationCap
                  : guide.icon === 'guru'
                    ? UserCheck
                    : Users;

              return (
                <div
                  key={guide.id}
                  className={`rounded-3xl border ${guide.borderClass} bg-gradient-to-br ${guide.accentClass} p-6 sm:p-8 shadow-sm`}
                >
                  <div className="grid grid-cols-1 lg:grid-cols-12 gap-7 items-center">
                    {/* Penjelasan Detail Portal */}
                    <div className="lg:col-span-6 space-y-4">
                      <div className="flex flex-wrap items-center gap-2.5">
                        <span
                          className={`inline-flex items-center gap-1.5 text-xs font-bold px-3 py-1 rounded-full border ${guide.badgeClass}`}
                        >
                          <PortalIcon className="w-3.5 h-3.5" />
                          <span>{guide.badgeText}</span>
                        </span>
                      </div>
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
                          onClick={() => focusPortalInViewer(guide.id)}
                          className="inline-flex items-center gap-2 rounded-full bg-white border border-slate-300 hover:border-brand-blue hover:text-brand-blue-dark px-4 py-2 text-xs font-bold text-brand-night shadow-sm transition-colors"
                        >
                          <Smartphone className="w-3.5 h-3.5 text-brand-blue" />
                          <span>Lihat Layar {guide.title.replace('Tampilan ', '')} di Ponsel</span>
                        </button>
                      </div>
                    </div>

                    {/* Grid Screenshot Portal (Klik Buka Modal Terpusat) */}
                    <div className="lg:col-span-6">
                      <div
                        className={`grid gap-3.5 ${
                          portalScreens.length >= 5
                            ? 'grid-cols-2 sm:grid-cols-3'
                            : 'grid-cols-3'
                        }`}
                      >
                        {portalScreens.map(({ screen, globalIndex }) => (
                          <button
                            key={screen.id}
                            type="button"
                            onClick={() => {
                              setActiveIdx(globalIndex);
                              setLightboxIdx(globalIndex);
                            }}
                            className="group text-left bg-white rounded-2xl p-2 border border-slate-200/90 hover:border-brand-blue hover:shadow-md transition-all focus:outline-none focus:ring-2 focus:ring-brand-blue/30"
                          >
                            <div className="relative rounded-xl overflow-hidden bg-slate-100 border border-slate-100">
                              <img
                                src={screen.image}
                                alt={screen.title}
                                loading="lazy"
                                className="w-full h-auto block group-hover:scale-[1.03] transition-transform duration-300"
                              />
                              <span className="absolute inset-0 bg-brand-night/0 group-hover:bg-brand-night/30 transition-colors flex items-center justify-center">
                                <span className="opacity-0 group-hover:opacity-100 transition-opacity inline-flex items-center gap-1 rounded-full bg-white/95 text-brand-night text-[10px] font-bold px-2.5 py-1 shadow">
                                  <ZoomIn className="w-3 h-3 text-brand-blue" />
                                  <span>Perbesar</span>
                                </span>
                              </span>
                            </div>
                            <p className="mt-2 px-1 text-[11px] font-bold text-brand-night leading-snug line-clamp-2 group-hover:text-brand-blue-dark">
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
      />
    </section>
  );
}
