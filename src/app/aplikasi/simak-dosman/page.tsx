import React from 'react';
import Link from 'next/link';
import type { Metadata } from 'next';
import {
  ArrowLeft,
  ArrowUpRight,
  BookOpen,
  Building2,
  CheckCircle2,
  Compass,
  Layers,
  Smartphone,
  Sparkles,
  Users,
} from 'lucide-react';
import SiteHeader from '@/components/SiteHeader';
import SiteFooter from '@/components/SiteFooter';
import SimakShowcaseClient from '@/components/SimakShowcaseClient';
import { getMenuTree, getSiteSettings } from '@/lib/data';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'SIMAK DOSMAN — Layanan Digital Terpadu | SMA Negeri 1 Gianyar',
  description:
    'Sistem Informasi Manajemen Anak Kolektif Dosman (SIMAK DOSMAN): layanan digital terpadu bagi siswa, pendidik, dan orang tua SMA Negeri 1 Gianyar.',
};

interface PublicPillarItem {
  name: string;
  tag: string;
  description: string;
}

interface PublicPillarGroup {
  number: string;
  id: string;
  title: string;
  subtitle: string;
  overview: string;
  Icon: React.ComponentType<{ className?: string }>;
  accentClass: string;
  items: PublicPillarItem[];
}

const SIMAK_PUBLIC_PILLARS: PublicPillarGroup[] = [
  {
    number: '01',
    id: 'layanan-siswa',
    title: 'Layanan Peserta Didik',
    subtitle: 'Kehadiran, Jadwal, Perizinan & Perpustakaan',
    overview:
      'Memudahkan peserta didik mengakses kebutuhan harian sekolah dalam satu aplikasi resmi, mulai dari kehadiran, jadwal pelajaran, perizinan tanpa kertas, hingga layanan perpustakaan.',
    Icon: Smartphone,
    accentClass: 'bg-sky-50 text-brand-blue-dark border-sky-200',
    items: [
      {
        name: 'Kehadiran & Kartu Pelajar Digital',
        tag: 'Praktis & Modern',
        description:
          'Pencatatan kehadiran harian dan akses Kartu Pelajar Digital beridentitas Aksara Bali langsung dari aplikasi.',
      },
      {
        name: 'Perizinan Mandiri & Perpustakaan',
        tag: 'Bebas Kertas',
        description:
          'Pengajuan izin/sakit/dispensasi secara tertib, akses jadwal pelajaran, serta informasi koleksi perpustakaan sekolah.',
      },
    ],
  },
  {
    number: '02',
    id: 'layanan-guru',
    title: 'Layanan Pendidik & Wali Kelas',
    subtitle: 'Pembelajaran, Penilaian, Perwalian & Ekstrakurikuler',
    overview:
      'Mendukung kelancaran aktivitas mengajar dan pembinaan peserta didik oleh guru mata pelajaran, wali kelas, guru piket, serta pembina ekstrakurikuler.',
    Icon: BookOpen,
    accentClass: 'bg-amber-50 text-amber-900 border-amber-200',
    items: [
      {
        name: 'Pembelajaran & Jurnal Mengajar',
        tag: 'Terstruktur',
        description:
          'Mendukung pencatatan sesi belajar mengajar, perkembangan hasil belajar, serta koordinasi bersama wali kelas.',
      },
      {
        name: 'Pembinaan Karakter & Ekskul',
        tag: 'Terpadu',
        description:
          'Pencatatan apresiasi karakter, pembinaan kedisiplinan, serta pendampingan aktivitas ekstrakurikuler dan prestasi siswa.',
      },
    ],
  },
  {
    number: '03',
    id: 'layanan-ortu',
    title: 'Portal Orang Tua / Wali',
    subtitle: 'Transparansi Kehadiran & Perkembangan Anak',
    overview:
      'Menghadirkan sinergi aktif antara sekolah dan keluarga melalui pemantauan informasi penting putra-putri secara langsung dan mudah dipahami.',
    Icon: Users,
    accentClass: 'bg-teal-50 text-teal-800 border-teal-200',
    items: [
      {
        name: 'Pantauan Kehadiran Harian',
        tag: 'Transparan',
        description:
          'Orang tua/wali dapat melihat rekap kehadiran bulanan serta informasi ketibaan dan kepulangan putra-putri di sekolah.',
      },
      {
        name: 'Catatan Karakter & Prestasi',
        tag: 'Sinergi Sekolah–Keluarga',
        description:
          'Akses informasi pembinaan karakter, capaian prestasi siswa, tata tertib sekolah, dan komunikasi dengan wali kelas.',
      },
    ],
  },
  {
    number: '04',
    id: 'layanan-sekolah',
    title: 'Layanan Sekolah Terpadu',
    subtitle: 'Agenda, Fasilitas & Tata Kelola Ramah Lingkungan',
    overview:
      'Menyatukan informasi kegiatan sekolah, dukungan sarana prasarana, dan layanan administrasi digital agar lebih cepat, rapi, dan hemat kertas.',
    Icon: Building2,
    accentClass: 'bg-indigo-50 text-indigo-800 border-indigo-200',
    items: [
      {
        name: 'Pengumuman & Agenda Sekolah',
        tag: 'Informasi Resmi',
        description:
          'Penyampaian informasi kegiatan, agenda akademik, serta capaian prestasi warga sekolah melalui kanal resmi.',
      },
      {
        name: 'Layanan Fasilitas & Administrasi',
        tag: 'Efisien & Paperless',
        description:
          'Mendukung ketertiban peminjaman fasilitas belajar, pelaporan kondisi sarana, dan pengurangan penggunaan dokumen kertas.',
      },
    ],
  },
];

const BEFORE_AFTER = [
  {
    metric: 'Waktu Presensi KBM',
    before: 'Terbuang 15–20 menit per kelas di awal jam',
    after: 'Lebih singkat dan tertib melalui presensi digital',
  },
  {
    metric: 'Pemantauan Orang Tua',
    before: 'Pasif & baru mengetahui saat pembagian rapor',
    after: 'Terhubung langsung dengan info kehadiran & karakter anak',
  },
  {
    metric: 'Informasi Jadwal & Agenda',
    before: 'Tersebar di banyak lembar cetak atau grup pesan',
    after: 'Tersedia terpusat pada satu aplikasi resmi sekolah',
  },
  {
    metric: 'Perizinan & Perpustakaan',
    before: 'Antre panjang dengan berkas kertas berlapis',
    after: 'Layanan digital yang rapi, cepat, dan ramah lingkungan',
  },
];

export default async function SimakDosmanShowcasePage() {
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
                <span className="font-semibold text-brand-blue-dark">SIMAK DOSMAN</span>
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
                    src="/images/simak/app-icon.webp?v=2"
                    alt="Logo Aplikasi SIMAK DOSMAN"
                    width={84}
                    height={84}
                    className="w-16 h-16 sm:w-20 sm:h-20 rounded-2xl bg-white border border-slate-200/80 p-1 shadow-[0_12px_30px_rgba(6,26,46,0.14)] ring-2 ring-brand-gold/40 shrink-0 object-contain"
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
                      SMA Negeri 1 Gianyar • Layanan Digital Terpadu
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
                  <p className="text-sm sm:text-base text-slate-700 leading-relaxed max-w-2xl">
                    Layanan digital resmi SMA Negeri 1 Gianyar yang tersedia melalui web dan aplikasi mobile (Android &amp; iOS) untuk memudahkan kolaborasi antara <strong>peserta didik, guru, dan orang tua/wali</strong> dalam mendukung kehadiran, karakter, pembelajaran, serta informasi sekolah.
                  </p>
                </div>

                <div className="flex flex-wrap gap-2">
                  {[
                    'Web & Mobile (Android / iOS)',
                    'Portal Siswa, Guru & Orang Tua',
                    'Presensi & Perizinan Digital',
                    'Informasi Karakter & Prestasi',
                    'Ramah Lingkungan (Paperless)',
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
                    Ilustrasi Aplikasi Mobile
                  </a>
                  <a
                    href="#layanan-utama"
                    className="glass-light rounded-full px-5 py-3 text-sm font-bold text-brand-blue-dark hover:border-brand-gold-dark hover:bg-brand-gold/10 transition-colors"
                  >
                    Lihat 4 Layanan Utama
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
                      src="/images/simak/mobile-login.webp"
                      alt="Ilustrasi Layar Login SIMAK DOSMAN"
                      className="w-full h-auto block rounded-[22px]"
                    />
                  </div>
                  <div className="w-[185px] sm:w-[215px] rounded-[34px] border-[8px] border-brand-night bg-brand-night shadow-[0_28px_60px_rgba(6,26,46,0.28)] overflow-hidden rotate-2 translate-x-4 z-10 ring-1 ring-brand-gold/40">
                    <div aria-hidden="true" className="mx-auto my-1 h-1.5 w-12 rounded-full bg-slate-700" />
                    <img
                      src="/images/simak/mobile-beranda.webp"
                      alt="Ilustrasi Beranda Siswa SIMAK DOSMAN"
                      className="w-full h-auto block rounded-[24px]"
                    />
                  </div>
                </div>

                <div className="mt-3 flex flex-wrap justify-center gap-2.5 text-xs">
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-brand-night text-white px-4 py-1.5 font-semibold shadow-sm">
                    <Smartphone className="w-3.5 h-3.5 text-brand-gold" />
                    <span>Google Play Store</span>
                  </span>
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-slate-100 border border-slate-200 text-brand-night px-4 py-1.5 font-semibold">
                    <Sparkles className="w-3.5 h-3.5 text-brand-blue-dark" />
                    <span>Apple App Store</span>
                  </span>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Showcase Interaktif Mobile */}
        <SimakShowcaseClient />

        {/* Before vs After */}
        <section className="py-16 bg-gradient-to-b from-[#F4FAFF] to-white border-b border-slate-200/80">
          <div className="max-w-7xl mx-auto px-4">
            <div className="text-center max-w-2xl mx-auto mb-10 space-y-2.5">
              <span className="inline-block text-xs font-bold uppercase tracking-widest text-brand-gold-text bg-amber-50 border border-amber-300/80 px-3.5 py-1 rounded-full">
                Dampak Implementasi
              </span>
              <h2 className="font-display text-2xl sm:text-3xl font-bold text-brand-night">
                Transformasi Layanan SMAN 1 Gianyar
              </h2>
              <p className="text-sm text-slate-700">
                Perbandingan manfaat layanan sekolah sebelum dan sesudah penerapan SIMAK DOSMAN.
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
                      <div className="font-bold text-rose-800 uppercase tracking-wider text-[11px] mb-1">
                        Sebelum Digitalisasi
                      </div>
                      <p className="text-slate-700 leading-relaxed">{row.before}</p>
                    </div>
                    <div className="rounded-xl bg-emerald-50/80 border border-emerald-200/80 p-3">
                      <div className="font-bold text-emerald-800 uppercase tracking-wider text-[11px] mb-1">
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

        {/* 4 Pilar Layanan Publik */}
        <section id="layanan-utama" className="py-16 sm:py-20 bg-[#F8FBFF] scroll-mt-28">
          <div className="max-w-7xl mx-auto px-4">
            <div className="text-center max-w-3xl mx-auto mb-12 space-y-3">
              <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-widest text-brand-blue-dark bg-brand-blue/10 border border-brand-blue/20 px-3.5 py-1.5 rounded-full">
                <Layers className="w-3.5 h-3.5 text-brand-blue-dark" />
                <span>Layanan Warga Sekolah</span>
              </span>
              <h2 className="font-display text-2xl sm:text-4xl font-bold text-brand-night">
                4 Pilar Layanan Utama SIMAK DOSMAN
              </h2>
              <p className="text-sm sm:text-base text-slate-700">
                Ringkasan layanan digital yang dapat dimanfaatkan peserta didik, pendidik, dan orang tua/wali SMA Negeri 1 Gianyar.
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

                <nav aria-label="Navigasi Pilar SIMAK DOSMAN" className="space-y-1.5">
                  {SIMAK_PUBLIC_PILLARS.map((grp) => (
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
                {SIMAK_PUBLIC_PILLARS.map((grp) => {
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
                              Pilar {grp.number}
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
                      Akses Resmi Sekolah
                    </div>
                    <h3 className="font-display text-lg sm:text-xl font-bold">
                      Masuk Portal SIMAK DOSMAN
                    </h3>
                    <p className="text-xs sm:text-sm text-slate-200 max-w-xl">
                      Peserta didik, pendidik, dan orang tua/wali dapat mengakses layanan menggunakan akun resmi yang diberikan sekolah.
                    </p>
                  </div>
                  <a
                    href="https://sims.sman1-gianyar.sch.id/"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 rounded-full bg-gradient-to-r from-brand-gold to-brand-gold-light text-brand-ink font-bold px-5 py-2.5 text-xs sm:text-sm shadow-lg hover:scale-105 transition-transform shrink-0"
                  >
                    <span>Buka Portal SIMAK</span>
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
