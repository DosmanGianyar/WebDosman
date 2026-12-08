'use client';

import React, { useEffect, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Smartphone,
  ZoomIn,
  X,
  CheckCircle2,
} from 'lucide-react';

export interface MobileScreenItem {
  id: string;
  title: string;
  role: string;
  roleBadgeClass: string;
  image: string;
  summary: string;
  highlights: string[];
}

const MOBILE_SCREENS: MobileScreenItem[] = [
  {
    id: 'login',
    title: 'Autentikasi & Login Multi-Role',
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
    title: 'Beranda Siswa & Kalender Kehadiran',
    role: 'Portal Siswa',
    roleBadgeClass: 'bg-blue-50 text-blue-700 border-blue-200',
    image: '/images/simak/mobile-beranda.webp',
    summary:
      'Dasbor utama siswa yang menampilkan kartu identitas ringkas (Nama, Kelas, NIS, NISN), ringkasan poin karakter & prestasi, kalender kehadiran bulanan berwarna, bukti foto selfie absen, dan tombol kamera presensi GPS di tengah navigasi.',
    highlights: [
      'Kalender kehadiran bulanan dengan penanda warna status',
      'Rekaman jam datang & pulang lengkap dengan foto verifikasi live',
      'Tombol tengah Presensi Kamera GPS + Live Face Cam',
    ],
  },
  {
    id: 'kesiswaan',
    title: 'Layanan Kesiswaan & Perizinan Mandiri',
    role: 'Portal Siswa',
    roleBadgeClass: 'bg-indigo-50 text-indigo-700 border-indigo-200',
    image: '/images/simak/mobile-kesiswaan.webp',
    summary:
      'Pusat pengajuan layanan kesiswaan tanpa kertas: mulai dari pengajuan Izin/Sakit/Dispensasi dengan lampiran surat, Izin Pulang Lebih Awal (ber-Barcode Gate Pass Satpam), koreksi Lupa Absen, hingga konsultasi Guru Wali dan Guru BK.',
    highlights: [
      'Pengajuan Izin, Sakit, & Dispensasi dengan unggah bukti surat',
      'Izin Pulang Lebih Awal terhubung ke persetujuan Guru Piket',
      'Akses Bimbingan Guru Wali, Bimbingan BK, & Izin Keluar Kelas',
    ],
  },
  {
    id: 'kurikulum',
    title: 'Kurikulum, Jadwal & Nilai Siswa',
    role: 'Portal Siswa',
    roleBadgeClass: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    image: '/images/simak/mobile-kurikulum.webp',
    summary:
      'Menu terstruktur untuk memantau kehadiran guru mengajar di kelas, jadwal pelajaran harian maupun mingguan, kalender akademik sekolah, konsultasi Guru Wali, serta rekap nilai hasil belajar.',
    highlights: [
      'Tab cepat Jadwal Harian, Mingguan, Kalender Akademik, & Nilai',
      'Pantauan real-time kehadiran guru mengajar per jam KBM',
      'Riwayat bimbingan akademik dan karakter bersama Guru Wali',
    ],
  },
  {
    id: 'prasarana',
    title: 'Sarana Prasarana & QR Scan Aset',
    role: 'Portal Siswa & Guru',
    roleBadgeClass: 'bg-violet-50 text-violet-700 border-violet-200',
    image: '/images/simak/mobile-prasarana.webp',
    summary:
      'Digitalisasi pengelolaan fasilitas sekolah: peminjaman alat belajar atau ruangan cukup dengan memindai QR Code aset, menelusuri katalog barang, memantau pinjaman aktif, hingga melaporkan kerusakan fasilitas secara langsung.',
    highlights: [
      'Scan QR Aset instan untuk peminjaman sarana KBM',
      'Katalog aset sekolah yang bisa ditelusuri tanpa harus di lokasi',
      'Pelaporan kerusakan fasilitas lengkap dengan status tindak lanjut',
    ],
  },
  {
    id: 'guru',
    title: 'Portal Mobile Guru & Piket Gerbang',
    role: 'Portal Guru',
    roleBadgeClass: 'bg-amber-50 text-amber-800 border-amber-200',
    image: '/images/simak/mobile-guru.webp',
    summary:
      'Ruang kerja mobile bagi pendidik: mulai dari persetujuan cepat Piket Gerbang siswa terlambat, pemindaian QR Kartu Pelajar untuk pencatatan SIPINTER & prestasi, pembinaan ekstrakurikuler, hingga jadwal mengajar & jurnal KBM.',
    highlights: [
      'Piket Gerbang & persetujuan pembinaan keterlambatan real-time',
      'Scanner QR Kartu Pelajar untuk poin karakter (SIPINTER) & prestasi',
      'Manajemen ekskul binaan, jadwal mingguan, dan jurnal KBM',
    ],
  },
  {
    id: 'ortu',
    title: 'Portal Pemantauan Orang Tua 24/7',
    role: 'Portal Orang Tua',
    roleBadgeClass: 'bg-teal-50 text-teal-700 border-teal-200',
    image: '/images/simak/mobile-ortu.webp',
    summary:
      'Transparansi penuh antara sekolah dan keluarga. Orang tua/wali dapat memantau langsung kehadiran harian putra-putrinya, perkembangan catatan karakter (SIPINTER), serta raihan prestasi akademik maupun non-akademik secara real-time.',
    highlights: [
      'Riwayat absensi harian anak terbaca seketika saat presensi di kelas',
      'Pantauan transparan poin apresiasi & kedisiplinan (SIPINTER)',
      'Portofolio prestasi siswa yang terverifikasi oleh sekolah',
    ],
  },
];

export default function SimakShowcaseClient() {
  const [activeIdx, setActiveIdx] = useState(0);
  const [lightboxScreen, setLightboxScreen] = useState<MobileScreenItem | null>(null);

  const active = MOBILE_SCREENS[activeIdx];

  useEffect(() => {
    if (!lightboxScreen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setLightboxScreen(null);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [lightboxScreen]);

  const prev = () =>
    setActiveIdx((cur) => (cur === 0 ? MOBILE_SCREENS.length - 1 : cur - 1));
  const next = () =>
    setActiveIdx((cur) => (cur + 1) % MOBILE_SCREENS.length);

  return (
    <section id="tampilan-mobile" className="py-16 sm:py-20 bg-white border-y border-slate-200/80 scroll-mt-28">
      <div className="max-w-7xl mx-auto px-4">
        <div className="text-center max-w-3xl mx-auto mb-12 space-y-3">
          <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-widest text-brand-blue-dark bg-brand-blue/10 border border-brand-blue/20 px-3.5 py-1.5 rounded-full">
            <Smartphone className="w-3.5 h-3.5 text-brand-blue" />
            <span>Tampilan Aplikasi Mobile Flutter (Android &amp; iOS)</span>
          </span>
          <h2 className="font-display text-2xl sm:text-4xl font-bold text-brand-night">
            Pratinjau Antarmuka Pengguna di Ponsel
          </h2>
          <p className="text-sm sm:text-base text-slate-600">
            Pilih salah satu layar di bawah ini untuk melihat tampilan asli aplikasi SIMAK DOSMAN di perangkat Android dan iPhone. Klik layar ponsel untuk memperbesar gambar.
          </p>
          <div className="ornament-divider-light justify-center pt-1">
            <span />
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-center">
          {/* Kiri: Daftar Pilihan Layar */}
          <div className="lg:col-span-5 space-y-2.5">
            {MOBILE_SCREENS.map((screen, idx) => {
              const isActive = idx === activeIdx;
              return (
                <button
                  key={screen.id}
                  type="button"
                  onClick={() => setActiveIdx(idx)}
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
                    0{idx + 1}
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
                  onClick={() => setLightboxScreen(active)}
                  className="group relative w-[230px] sm:w-[250px] rounded-[36px] border-[9px] border-brand-night bg-brand-night shadow-[0_24px_60px_rgba(6,26,46,0.22)] overflow-hidden focus:outline-none focus:ring-4 focus:ring-brand-blue/30"
                  aria-label={`Perbesar tampilan ${active.title}`}
                >
                  {/* Notch / Speaker Ponsel */}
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
                    {activeIdx + 1} / {MOBILE_SCREENS.length}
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

            {/* Thumbnail Strip 7 Layar */}
            <div className="mt-6 pt-5 border-t border-slate-200/80 grid grid-cols-7 gap-2">
              {MOBILE_SCREENS.map((screen, idx) => {
                const isActive = idx === activeIdx;
                return (
                  <button
                    key={screen.id}
                    type="button"
                    onClick={() => setActiveIdx(idx)}
                    title={screen.title}
                    className={`rounded-xl overflow-hidden border-2 transition-all bg-white ${
                      isActive
                        ? 'border-brand-blue ring-2 ring-brand-blue/25 scale-[1.03]'
                        : 'border-slate-200 opacity-70 hover:opacity-100'
                    }`}
                  >
                    <img
                      src={screen.image}
                      alt={screen.title}
                      loading="lazy"
                      className="w-full h-auto block"
                    />
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </div>

      {/* Lightbox Modal Perbesar Screenshot */}
      {lightboxScreen && (
        <div
          className="fixed inset-0 z-50 bg-brand-ink/85 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setLightboxScreen(null)}
        >
          <div
            className="relative max-w-md w-full bg-white rounded-3xl overflow-hidden shadow-2xl border border-slate-200"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setLightboxScreen(null)}
              aria-label="Tutup pratinjau"
              className="absolute top-3 right-3 z-10 p-2 rounded-full bg-brand-night/80 text-white hover:bg-brand-red transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
            <div className="bg-slate-100 p-4 flex justify-center">
              <img
                src={lightboxScreen.image}
                alt={lightboxScreen.title}
                className="max-h-[72vh] w-auto rounded-2xl shadow-lg"
              />
            </div>
            <div className="p-4 bg-white border-t border-slate-100">
              <span
                className={`inline-block text-[10.5px] font-bold px-2.5 py-0.5 rounded-full border mb-1 ${lightboxScreen.roleBadgeClass}`}
              >
                {lightboxScreen.role}
              </span>
              <h4 className="font-bold text-brand-night text-sm sm:text-base">
                {lightboxScreen.title}
              </h4>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
