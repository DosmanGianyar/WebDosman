import React from 'react';
import Link from 'next/link';
import type { Metadata } from 'next';
import {
  ArrowLeft,
  ArrowUpRight,
  CheckCircle2,
  Compass,
  FileText,
  Layers,
  MonitorCheck,
  ShieldCheck,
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
  title: 'EXAM DOSMAN — Aplikasi Ujian Digital | SMA Negeri 1 Gianyar',
  description:
    'Informasi layanan ujian digital EXAM DOSMAN SMA Negeri 1 Gianyar: aplikasi ujian mobile resmi, pengalaman ujian stabil, pengawasan tertib, dan akses portal LMS sekolah.',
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
    id: 'exam-peserta',
    title: 'Kemudahan Ujian untuk Peserta Didik',
    subtitle: 'Login Kartu Ujian & Antarmuka Jernih',
    overview:
      'Dirancang agar siswa dapat fokus mengerjakan soal dengan nyaman di perangkat Android maupun iPhone, lengkap dengan tampilan rumus matematika dan sains yang tajam.',
    Icon: Smartphone,
    accentClass: 'bg-sky-50 text-brand-blue-dark border-sky-200',
    items: [
      {
        name: 'Masuk Cepat dengan Kartu Peserta',
        tag: 'Praktis & Akurat',
        description:
          'Siswa dapat memindai barcode pada Kartu Peserta Ujian resmi atau menggunakan akun ujian sekolah untuk membuka daftar mata pelajaran.',
      },
      {
        name: 'Tampilan Rumus & Tabel Presisi',
        tag: 'Ramah Mata Pelajaran Eksakta',
        description:
          'Soal matematika, fisika, kimia, maupun tabel akuntansi tampil rapi dan tajam langsung di layar ponsel peserta.',
      },
    ],
  },
  {
    number: '02',
    id: 'exam-keandalan',
    title: 'Keandalan Jawaban & Bukti Pengumpulan',
    subtitle: 'Stabil di Tengah Fluktuasi Sinyal',
    overview:
      'Setiap jawaban peserta diamankan secara bertahap selama ujian berlangsung sehingga gangguan koneksi sesaat tidak menghilangkan hasil pengerjaan.',
    Icon: Wifi,
    accentClass: 'bg-emerald-50 text-emerald-800 border-emerald-200',
    items: [
      {
        name: 'Pengamanan Jawaban Otomatis',
        tag: 'Stabil & Responsif',
        description:
          'Perpindahan antar-nomor soal tetap lancar dan jawaban tersimpan aman meski jaringan Wi-Fi sempat melemah selama sesi ujian.',
      },
      {
        name: 'Resi Bukti Ujian Terkirim',
        tag: 'Kepastian Nilai',
        description:
          'Setelah selesai mengerjakan, peserta menerima tanda terima digital resmi berisi waktu pengiriman dan jumlah soal terjawab sebagai arsip.',
      },
    ],
  },
  {
    number: '03',
    id: 'exam-integritas',
    title: 'Integritas & Pengawasan Ujian Tertib',
    subtitle: 'Lingkungan Asesmen Jujur & Adil',
    overview:
      'Mendukung guru pengawas dalam menciptakan suasana ujian yang kondusif, fokus pada lembar soal, serta menjunjung tinggi kejujuran akademik.',
    Icon: MonitorCheck,
    accentClass: 'bg-blue-50 text-blue-800 border-blue-200',
    items: [
      {
        name: 'Fokus Layar Ujian Penuh',
        tag: 'Anti-Gangguan',
        description:
          'Membantu menjaga peserta tetap berada pada layar soal selama waktu ujian berlangsung sesuai tata tertib sekolah.',
      },
      {
        name: 'Pendampingan Pengawas Ruang',
        tag: 'Responsif',
        description:
          'Pengawas ruang dapat memantau kelancaran pelaksanaan dan membantu peserta apabila terjadi kendala teknis pada perangkat.',
      },
    ],
  },
  {
    number: '04',
    id: 'exam-akses',
    title: 'Tata Cara Akses & Pendampingan Resmi',
    subtitle: 'Portal LMS & Informasi Asesmen Sekolah',
    overview:
      'Pelaksanaan asesmen menggunakan kanal resmi yang dibagikan sekolah kepada peserta didik dan guru pengawas sebelum jadwal ujian dimulai.',
    Icon: ShieldCheck,
    accentClass: 'bg-indigo-50 text-indigo-800 border-indigo-200',
    items: [
      {
        name: 'Portal LMS Resmi Sekolah',
        tag: 'Akses HTTPS',
        description:
          'Peserta didik dan guru mengakses jadwal, informasi ujian, serta tautan resmi melalui portal LMS SMA Negeri 1 Gianyar.',
      },
      {
        name: 'Panduan & Tata Tertib Ujian',
        tag: 'SOP Resmi',
        description:
          'Tata tertib, alur izin, dan petunjuk teknis perangkat selalu disampaikan oleh panitia ujian sekolah pada setiap periode asesmen.',
      },
    ],
  },
];

const EXAM_BEFORE_AFTER = [
  {
    metric: 'Ketahanan Koneksi',
    before: 'Halaman browser mudah terputus saat sinyal Wi-Fi melemah sesaat',
    after: 'Pengamanan jawaban bertahap sehingga pengerjaan tetap lancar dan tenang',
  },
  {
    metric: 'Integritas Asesmen',
    before: 'Rentan berpindah tab atau terganggu notifikasi selama ujian',
    after: 'Mode ujian fokus layar penuh sesuai tata tertib resmi sekolah',
  },
  {
    metric: 'Tampilan Soal Sains',
    before: 'Rumus matematika dan tabel sering pecah atau sulit dibaca di HP',
    after: 'Notasi rumus & tabel tampil tajam serta nyaman dibaca di layar ponsel',
  },
  {
    metric: 'Kepastian Pengumpulan',
    before: 'Siswa ragu apakah jawaban sudah benar-benar masuk ke sistem',
    after: 'Resi bukti digital resmi tampil segera setelah jawaban diterima',
  },
];

export default async function ExamDosmanShowcasePage() {
  const settings = await getSiteSettings();
  const menus = getMenuTree(settings.navMenuJson);

  return (
    <div className="min-h-screen flex flex-col bg-white">
      <SiteHeader settings={settings} menus={menus} />

      <main className="flex-1">
        {/* Hero */}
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
            <div className="flex flex-wrap items-center justify-between gap-4 mb-8">
              <nav aria-label="Breadcrumb" className="flex items-center gap-2 text-xs sm:text-sm text-slate-600">
                <Link href="/" className="hover:text-brand-blue-dark font-medium transition-colors">
                  Beranda
                </Link>
                <span>/</span>
                <span className="text-slate-600">Aplikasi Pendukung</span>
                <span>/</span>
                <span className="font-semibold text-brand-blue-dark">EXAM DOSMAN</span>
              </nav>

              <Link
                href="/#konten"
                className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-semibold text-brand-blue-dark hover:text-brand-night transition-colors"
              >
                <ArrowLeft className="w-4 h-4" />
                <span>Kembali ke Beranda</span>
              </Link>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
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
                      aria-hidden="true"
                      className="font-bali text-brand-night text-xl sm:text-2xl leading-tight"
                    >
                      {'\u1B5E\u1B0F\u1B32\u1B44 \u1B0F\u1B2B\u1B44 \u1B05\u1B5E \u1B26\u1B42\u1B15\u1B42\u1B2D\u1B36 \u1B5E\u1B51\u1B5E \u1B15\u1B44\u1B2C\u1B1C\u1B03'}
                    </p>
                    <p className="text-xs font-bold uppercase tracking-[0.2em] text-brand-gold-text mt-0.5">
                      SMA Negeri 1 Gianyar • Layanan Asesmen Digital
                    </p>
                  </div>
                </div>

                <div className="space-y-3">
                  <h1 className="font-display font-extrabold text-3xl sm:text-5xl lg:text-[3.25rem] leading-[1.08] text-royal-gradient tracking-tight">
                    EXAM DOSMAN
                  </h1>
                  <p className="font-display text-base sm:text-lg font-semibold text-brand-blue-dark">
                    Layanan Ujian Digital Berbasis Smartphone untuk Peserta Didik
                  </p>
                  <p className="text-sm sm:text-base text-slate-700 leading-relaxed max-w-2xl">
                    Aplikasi ujian resmi SMA Negeri 1 Gianyar untuk mendukung pelaksanaan penilaian dan asesmen sekolah secara tertib, stabil, serta menjunjung tinggi kejujuran akademik di lingkungan sekolah.
                  </p>
                </div>

                <div className="flex flex-wrap gap-2">
                  {[
                    'Android & iOS',
                    'QR Kartu Peserta Ujian',
                    'Rumus & Tabel Presisi',
                    'Jawaban Aman & Stabil',
                    'Resi Bukti Terkirim',
                  ].map((chip) => (
                    <span
                      key={chip}
                      className="inline-flex items-center gap-1.5 rounded-full bg-white border border-brand-blue/20 px-3.5 py-1.5 text-xs font-semibold text-brand-night shadow-sm"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5 text-brand-blue-dark" />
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
                    Ilustrasi Aplikasi
                  </a>
                  <a
                    href="#pilar-ujian"
                    className="glass-light rounded-full px-5 py-3 text-sm font-bold text-brand-blue-dark hover:border-brand-gold-dark hover:bg-brand-gold/10 transition-colors"
                  >
                    4 Pilar Layanan
                  </a>
                </div>
              </div>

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
                      alt="Ilustrasi Beranda EXAM DOSMAN"
                      className="w-full h-auto block rounded-[22px]"
                    />
                  </div>
                  <div className="w-[185px] sm:w-[215px] rounded-[34px] border-[8px] border-brand-night bg-brand-night shadow-[0_28px_60px_rgba(6,26,46,0.28)] overflow-hidden rotate-2 translate-x-4 z-10 ring-1 ring-brand-gold/40">
                    <div aria-hidden="true" className="mx-auto my-1 h-1.5 w-12 rounded-full bg-slate-700" />
                    <img
                      src="/images/exam/mobile-soal-katex.webp"
                      alt="Ilustrasi Soal Matematika EXAM DOSMAN"
                      className="w-full h-auto block rounded-[24px]"
                    />
                  </div>
                </div>

                <div className="mt-3 flex flex-wrap justify-center gap-2.5 text-xs">
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-brand-night text-white px-4 py-1.5 font-semibold shadow-sm">
                    <Smartphone className="w-3.5 h-3.5 text-brand-gold" />
                    <span>Android &amp; iOS</span>
                  </span>
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-slate-100 border border-slate-200 text-brand-night px-4 py-1.5 font-semibold">
                    <Sparkles className="w-3.5 h-3.5 text-brand-blue-dark" />
                    <span>Data Tampilan Bersifat Ilustrasi</span>
                  </span>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Showcase Interaktif */}
        <ExamShowcaseClient />

        {/* Perbandingan */}
        <section className="py-16 bg-gradient-to-b from-[#F4FAFF] to-white border-b border-slate-200/80">
          <div className="max-w-7xl mx-auto px-4">
            <div className="text-center max-w-2xl mx-auto mb-10 space-y-2.5">
              <span className="inline-block text-xs font-bold uppercase tracking-widest text-brand-gold-text bg-amber-50 border border-amber-300/80 px-3.5 py-1 rounded-full">
                Manfaat Utama
              </span>
              <h2 className="font-display text-2xl sm:text-3xl font-bold text-brand-night">
                Pengalaman Ujian yang Nyaman &amp; Terpercaya
              </h2>
              <p className="text-sm text-slate-700">
                Peningkatan kualitas pelaksanaan asesmen digital bagi peserta didik dan pendidik SMA Negeri 1 Gianyar.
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
                      <div className="font-bold text-rose-800 uppercase tracking-wider text-[11px] mb-1">
                        Kendala Sebelumnya
                      </div>
                      <p className="text-slate-700 leading-relaxed">{row.before}</p>
                    </div>
                    <div className="rounded-xl bg-emerald-50/80 border border-emerald-200/80 p-3">
                      <div className="font-bold text-emerald-800 uppercase tracking-wider text-[11px] mb-1">
                        Dengan EXAM DOSMAN
                      </div>
                      <p className="text-brand-night font-semibold leading-relaxed">{row.after}</p>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* 4 Pilar Layanan Publik */}
        <section id="pilar-ujian" className="py-16 sm:py-20 bg-[#F8FBFF] scroll-mt-28">
          <div className="max-w-7xl mx-auto px-4">
            <div className="text-center max-w-3xl mx-auto mb-12 space-y-3">
              <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-widest text-brand-blue-dark bg-brand-blue/10 border border-brand-blue/20 px-3.5 py-1.5 rounded-full">
                <Layers className="w-3.5 h-3.5 text-brand-blue-dark" />
                <span>Manfaat &amp; Akses Resmi</span>
              </span>
              <h2 className="font-display text-2xl sm:text-4xl font-bold text-brand-night">
                4 Pilar Layanan EXAM DOSMAN
              </h2>
              <p className="text-sm sm:text-base text-slate-700">
                Gambaran ringkas manfaat aplikasi ujian bagi peserta didik, guru pengawas, dan orang tua.
              </p>
              <div className="ornament-divider-light justify-center pt-1">
                <span />
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
              <aside className="lg:col-span-4 lg:sticky lg:top-28 bg-white rounded-3xl border border-slate-200/90 p-5 shadow-sm space-y-3">
                <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                  <div>
                    <div className="text-xs font-bold uppercase tracking-wider text-brand-blue-dark">
                      Ringkasan Layanan
                    </div>
                    <div className="text-xs text-slate-600">4 Pilar Utama</div>
                  </div>
                  <Compass className="w-5 h-5 text-brand-gold-text" />
                </div>

                <nav aria-label="Navigasi Pilar EXAM DOSMAN" className="space-y-1.5">
                  {EXAM_MODULE_GROUPS.map((grp) => (
                    <a
                      key={grp.id}
                      href={`#${grp.id}`}
                      className="group flex items-center justify-between gap-2 rounded-xl px-3 py-2 text-xs sm:text-sm font-medium text-slate-700 hover:bg-brand-blue/[0.07] hover:text-brand-blue-dark transition-colors"
                    >
                      <span className="flex items-center gap-2.5 min-w-0">
                        <span className="font-mono text-xs font-bold px-2 py-0.5 rounded-md bg-slate-100 text-brand-night group-hover:bg-brand-blue-dark group-hover:text-white transition-colors shrink-0">
                          {grp.number}
                        </span>
                        <span className="truncate font-semibold">{grp.title}</span>
                      </span>
                    </a>
                  ))}
                </nav>
              </aside>

              <div className="lg:col-span-8 space-y-6">
                {EXAM_MODULE_GROUPS.map((grp) => {
                  const GroupIcon = grp.Icon;
                  return (
                    <article
                      key={grp.id}
                      id={grp.id}
                      className="bg-white rounded-3xl border border-slate-200/90 p-6 sm:p-8 shadow-sm scroll-mt-28 space-y-5"
                    >
                      <div className="flex items-start gap-4 border-b border-slate-100 pb-5">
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
                            <span className="text-xs font-semibold text-slate-600">
                              {grp.subtitle}
                            </span>
                          </div>
                          <h3 className="font-display text-xl sm:text-2xl font-bold text-brand-night">
                            {grp.title}
                          </h3>
                        </div>
                      </div>

                      <p className="text-sm text-slate-700 leading-relaxed">
                        {grp.overview}
                      </p>

                      <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                        {grp.items.map((item, idx) => (
                          <div
                            key={item.name}
                            className="rounded-2xl border border-slate-200/80 bg-[#FBFDFF] p-4 space-y-2"
                          >
                            <div className="flex items-center gap-2 min-w-0">
                              <span className="w-6 h-6 rounded-lg bg-brand-blue/10 text-brand-blue-dark font-bold text-xs flex items-center justify-center shrink-0">
                                {idx + 1}
                              </span>
                              <h4 className="font-bold text-sm text-brand-night leading-snug">
                                {item.name}
                              </h4>
                            </div>
                            <div className="text-xs font-bold uppercase tracking-wider text-brand-blue-dark">
                              {item.tag}
                            </div>
                            <p className="text-xs sm:text-[13px] text-slate-700 leading-relaxed">
                              {item.description}
                            </p>
                          </div>
                        ))}
                      </div>
                    </article>
                  );
                })}

                <div className="rounded-3xl bg-gradient-to-r from-brand-night to-brand-deep text-white p-6 sm:p-8 shadow-lg flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6">
                  <div className="space-y-1.5">
                    <div className="text-xs font-bold uppercase tracking-widest text-brand-gold-light">
                      Portal Pembelajaran &amp; Asesmen
                    </div>
                    <h3 className="font-display text-lg sm:text-xl font-bold">
                      Informasi TKA &amp; Portal LMS Resmi Sekolah
                    </h3>
                    <p className="text-xs sm:text-sm text-slate-200 max-w-xl">
                      Pelajari informasi Tes Kemampuan Akademik (TKA) atau akses langsung portal LMS SMA Negeri 1 Gianyar.
                    </p>
                  </div>
                  <div className="flex flex-wrap gap-2.5 shrink-0">
                    <Link
                      href="/halaman/tes-kemampuan-akademik"
                      className="inline-flex items-center gap-2 rounded-full bg-white/10 border border-white/25 text-white font-semibold px-4 py-2.5 text-xs sm:text-sm hover:bg-white/20 transition-colors"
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
