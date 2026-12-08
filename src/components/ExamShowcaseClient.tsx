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

export interface ExamScreenItem {
  id: string;
  title: string;
  badge: string;
  badgeClass: string;
  image: string;
  summary: string;
  highlights: string[];
}

const EXAM_SCREENS: ExamScreenItem[] = [
  {
    id: 'login-qr',
    title: 'Login Siswa & Scan Barcode Kartu Ujian',
    badge: 'Autentikasi & QR',
    badgeClass: 'bg-sky-50 text-brand-blue-dark border-sky-200',
    image: '/images/exam/mobile-login-qr.webp',
    summary:
      'Siswa dapat masuk ke ruang ujian dengan sekali pindai Barcode pada Kartu Peserta Ujian yang dicetak dari Dashboard Pengawas atau melalui kredensial akun Moodle resmi.',
    highlights: [
      'Pemindai kamera QR Kartu Peserta instan tanpa salah ketik username',
      'Dukungan login manual akun Moodle siswa sebagai opsi cadangan',
      'Identitas resmi SMA Negeri 1 Gianyar & informasi versi rilis aplikasi',
    ],
  },
  {
    id: 'beranda-mapel',
    title: 'Beranda Mata Pelajaran & Semat Layar Aktif',
    badge: 'Beranda Ujian',
    badgeClass: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    image: '/images/exam/mobile-beranda.webp',
    summary:
      'Menampilkan identitas peserta, status penguncian layar aktif (Semat Layar / LockTask), antrean ujian tersimpan lokal yang siap dikirim, pencarian cepat, serta daftar mata pelajaran ujian.',
    highlights: [
      'Indikator real-time status penguncian layar & riwayat pengerjaan kuis',
      'Peringatan Ujian Tersimpan Menunggu jika ada jawaban tertunda kirim',
      'Pencarian mata pelajaran & tombol lanjut pengerjaan satu ketuk',
    ],
  },
  {
    id: 'ujian-tabel',
    title: 'Mode Ujian Semi-Offline & Tabel Data Tajam',
    badge: 'Semi-Offline Engine',
    badgeClass: 'bg-blue-50 text-blue-700 border-blue-200',
    image: '/images/exam/mobile-soal-tabel.webp',
    summary:
      'Seluruh paket soal pilihan ganda dan gambar tersimpan terenkripsi di penyimpanan lokal ponsel saat ujian dimulai. Perpindahan antar-nomor berlangsung instan 0 ms meski sinyal Wi-Fi sempat melemah.',
    highlights: [
      'Status Tersimpan Lokal otomatis di setiap pilihan jawaban A–E',
      'Tabel akuntansi/data terformat rapi, timer mundur & progress bar',
      'Navigasi cepat Nomor Soal, tombol Ragu-ragu, Sebelum, & Lanjut',
    ],
  },
  {
    id: 'ujian-katex',
    title: 'Render Rumus Matematika KaTeX Offline Instan',
    badge: 'KaTeX Offline',
    badgeClass: 'bg-indigo-50 text-indigo-700 border-indigo-200',
    image: '/images/exam/mobile-soal-katex.webp',
    summary:
      'Bundel mesin penampil rumus matematika & sains KaTeX tertanam langsung di dalam aplikasi (offline), memastikan notasi integral, limit, matriks, pecahan, dan simbol kimia tampil tajam tanpa akses internet.',
    highlights: [
      'Notasi LaTeX/KaTeX dirender murni di perangkat tanpa CDN eksternal',
      'Mendukung soal Matematika, Fisika, Kimia, & Ekonomi secara presisi',
      'Tetap menampilkan nama siswa, kelas, & waktu tersisa secara jelas',
    ],
  },
  {
    id: 'bukti-kirim',
    title: 'Resi Bukti Ujian Terkirim Terverifikasi Server',
    badge: 'Bukti Sah WITA',
    badgeClass: 'bg-teal-50 text-teal-700 border-teal-200',
    image: '/images/exam/mobile-bukti-kirim.webp',
    summary:
      'Setelah jawaban berhasil diterima server Moodle, aplikasi menerbitkan resi bukti digital resmi lengkap dengan nama siswa, kelas, jumlah soal terjawab, stempel waktu WITA, dan nomor tiket permanen di perangkat.',
    highlights: [
      'Konfirmasi verifikasi resmi server Moodle beserta ID tiket (#)',
      'Salinan bukti tersimpan permanen di HP sebagai arsip siswa & pengawas',
      'Auto-retry setiap 5 detik bila sinyal putus tepat di detik pengiriman',
    ],
  },
];

export default function ExamShowcaseClient() {
  const [activeIdx, setActiveIdx] = useState(0);
  const [lightboxScreen, setLightboxScreen] = useState<ExamScreenItem | null>(null);

  const active = EXAM_SCREENS[activeIdx];

  useEffect(() => {
    if (!lightboxScreen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setLightboxScreen(null);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [lightboxScreen]);

  const prev = () =>
    setActiveIdx((cur) => (cur === 0 ? EXAM_SCREENS.length - 1 : cur - 1));
  const next = () =>
    setActiveIdx((cur) => (cur + 1) % EXAM_SCREENS.length);

  return (
    <section
      id="tampilan-mobile"
      className="py-16 sm:py-20 bg-white border-y border-slate-200/80 scroll-mt-28"
    >
      <div className="max-w-7xl mx-auto px-4">
        <div className="text-center max-w-3xl mx-auto mb-12 space-y-3">
          <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-widest text-brand-blue-dark bg-brand-blue/10 border border-brand-blue/20 px-3.5 py-1.5 rounded-full">
            <Smartphone className="w-3.5 h-3.5 text-brand-blue" />
            <span>Tampilan Aplikasi Ujian Mobile (Android &amp; iOS)</span>
          </span>
          <h2 className="font-display text-2xl sm:text-4xl font-bold text-brand-night">
            Pratinjau Antarmuka Ujian di Ponsel Siswa
          </h2>
          <p className="text-sm sm:text-base text-slate-600">
            Alur pengerjaan ujian dari login barcode kartu peserta hingga penerbitan resi bukti terkirim. Klik layar ponsel untuk memperbesar tampilan.
          </p>
          <div className="ornament-divider-light justify-center pt-1">
            <span />
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-center">
          {/* Kiri: Daftar 5 Layar */}
          <div className="lg:col-span-5 space-y-2.5">
            {EXAM_SCREENS.map((screen, idx) => {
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
                        className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${screen.badgeClass}`}
                      >
                        {screen.badge}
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

          {/* Kanan: Smartphone Frame & Detail */}
          <div className="lg:col-span-7 bg-gradient-to-br from-[#F3F9FF] via-white to-[#FFFBEB]/60 rounded-3xl border border-slate-200/90 p-6 sm:p-8 shadow-sm">
            <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-center">
              <div className="md:col-span-6 flex flex-col items-center">
                <button
                  type="button"
                  onClick={() => setLightboxScreen(active)}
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
                    {activeIdx + 1} / {EXAM_SCREENS.length}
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

              <div className="md:col-span-6 space-y-4">
                <span
                  className={`inline-block text-xs font-bold px-3 py-1 rounded-full border ${active.badgeClass}`}
                >
                  {active.badge}
                </span>
                <h3 className="font-display text-xl sm:text-2xl font-bold text-brand-night leading-snug">
                  {active.title}
                </h3>
                <p className="text-sm text-slate-600 leading-relaxed">
                  {active.summary}
                </p>
                <div className="space-y-2.5 pt-1">
                  <div className="text-xs font-bold uppercase tracking-wider text-brand-blue-dark">
                    Keunggulan Layar Ini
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

            {/* Thumbnail Strip 5 Layar */}
            <div className="mt-6 pt-5 border-t border-slate-200/80 grid grid-cols-5 gap-2.5 max-w-md mx-auto">
              {EXAM_SCREENS.map((screen, idx) => {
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

      {/* Lightbox Modal */}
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
                className={`inline-block text-[10.5px] font-bold px-2.5 py-0.5 rounded-full border mb-1 ${lightboxScreen.badgeClass}`}
              >
                {lightboxScreen.badge}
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
