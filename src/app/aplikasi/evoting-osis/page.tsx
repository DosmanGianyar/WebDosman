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
  Vote,
} from 'lucide-react';
import SiteHeader from '@/components/SiteHeader';
import SiteFooter from '@/components/SiteFooter';
import OsisShowcaseClient from '@/components/OsisShowcaseClient';
import { getMenuTree, getSiteSettings } from '@/lib/data';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'E-Voting OSIS DOSMAN — Pemilihan Ketua OSIS Digital | SMA Negeri 1 Gianyar',
  description:
    'Informasi layanan E-Voting OSIS SMA Negeri 1 Gianyar: pemungutan suara digital berasas LUBER JURDIL, bilik suara resmi di sekolah, dan hitung cepat transparan.',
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
    id: 'daftar-pemilih',
    number: '01',
    title: 'Daftar Pemilih Tetap Terpadu',
    subtitle: 'Siswa, Guru & Pegawai • 1 Pemilih = 1 Suara',
    overview:
      'E-Voting OSIS DOSMAN menggunakan daftar pemilih resmi warga sekolah yang sudah tervalidasi sehingga proses pemilihan tertib tanpa pendataan ulang secara manual.',
    accentClass: 'bg-sky-50 text-brand-blue-dark border-sky-200',
    Icon: KeyRound,
    items: [
      {
        name: 'Akses Identitas Resmi Sekolah',
        tag: 'Terintegrasi',
        description:
          'Setiap warga sekolah yang terdaftar dalam Daftar Pemilih Tetap (DPT) dapat menggunakan hak suara memakai identitas resmi yang dimiliki.',
      },
      {
        name: 'Prinsip Satu Akun Satu Suara',
        tag: 'Adil & Akurat',
        description:
          'Sistem memastikan setiap pemilih hanya dapat memberikan satu pilihan sah selama masa pemungutan suara berlangsung.',
      },
    ],
  },
  {
    id: 'bilik-suara-client',
    number: '02',
    title: 'Bilik Suara Digital & Kerahasiaan',
    subtitle: 'Asas LUBER JURDIL',
    overview:
      'Antarmuka bilik suara dirancang ringkas, jelas, dan adil bagi semua kandidat. Setiap langkah membantu pemilih menentukan pilihan tanpa salah klik sekaligus menjaga kerahasiaannya.',
    accentClass: 'bg-cyan-50 text-cyan-800 border-cyan-200',
    Icon: Vote,
    items: [
      {
        name: 'Profil & Program Kerja Kandidat',
        tag: 'Informasi Seimbang',
        description:
          'Pemilih dapat membaca visi, misi, dan program kerja masing-masing kandidat secara lengkap dan seimbang sebelum mencoblos.',
      },
      {
        name: 'Konfirmasi Pilihan & Keluar Otomatis',
        tag: 'Asas Rahasia',
        description:
          'Setelah pemilih memastikan pilihannya, sesi langsung ditutup otomatis agar pilihan tidak terlihat oleh pemilih berikutnya.',
      },
    ],
  },
  {
    id: 'pengawasan-tps',
    number: '03',
    title: 'Pelaksanaan Terkendali di TPS Sekolah',
    subtitle: 'Perangkat Bilik Resmi & Panitia',
    overview:
      'Pemungutan suara dilaksanakan pada perangkat bilik suara resmi yang disiapkan dan diawasi panitia MPK serta pembina di lingkungan sekolah.',
    accentClass: 'bg-rose-50 text-rose-800 border-rose-200',
    Icon: Lock,
    items: [
      {
        name: 'Akses Khusus Bilik Suara Resmi',
        tag: 'Tertib & Aman',
        description:
          'Selama jadwal pemilihan berlangsung, pemungutan suara dibatasi hanya melalui perangkat resmi di lokasi TPS sekolah untuk mencegah kecurangan.',
      },
      {
        name: 'Pengelolaan Panitia Berwenang',
        tag: 'Tata Kelola',
        description:
          'Pembukaan dan penutupan jadwal pemilihan serta pembaruan informasi kandidat dikelola penuh oleh panitia pemilihan sekolah yang berwenang.',
      },
    ],
  },
  {
    id: 'hitung-cepat',
    number: '04',
    title: 'Hitung Cepat Transparan di Aula',
    subtitle: 'Rekapitulasi Real-Time Warga Sekolah',
    overview:
      'Seluruh warga sekolah dapat mengikuti perkembangan partisipasi pemilih dan hasil penghitungan suara secara transparan saat proses rekapitulasi berlangsung.',
    accentClass: 'bg-emerald-50 text-emerald-800 border-emerald-200',
    Icon: BarChart3,
    items: [
      {
        name: 'Tampilan Proyektor Aula',
        tag: 'Transparan',
        description:
          'Menampilkan total DPT, jumlah suara masuk, persentase kehadiran, dan perolehan suara kandidat secara jelas di layar aula sekolah.',
      },
      {
        name: 'Rekapitulasi Cepat & Bebas Salah Hitung',
        tag: 'Paperless',
        description:
          'Menggantikan penghitungan kertas berjam-jam dengan rekap digital yang cepat untuk mendukung berita acara panitia.',
      },
    ],
  },
];

const BEFORE_AFTER = [
  {
    aspect: 'Surat Suara & Logistik',
    before: 'Mencetak ribuan lembar surat suara kertas dan berisiko surat suara rusak/tidak sah.',
    after: '100% digital ramah lingkungan di bilik suara resmi dengan konfirmasi pilihan.',
  },
  {
    aspect: 'Verifikasi Pemilih',
    before: 'Pencocokan daftar hadir manual rentan antrean panjang di TPS.',
    after: 'Terhubung dengan DPT resmi sekolah sehingga verifikasi berlangsung tertib dan cepat.',
  },
  {
    aspect: 'Kerahasiaan & Keteraturan',
    before: 'Formulir daring biasa rawan dibuka dari luar area TPS sekolah.',
    after: 'Akses terbatas pada bilik suara resmi sekolah dan keluar otomatis setelah memilih.',
  },
  {
    aspect: 'Penghitungan Hasil Akhir',
    before: 'Penghitungan manual membutuhkan waktu berjam-jam setelah TPS ditutup.',
    after: 'Hasil perolehan suara dan tingkat partisipasi tampil cepat dan transparan.',
  },
];

export default async function EvotingOsisDetailPage() {
  const settings = await getSiteSettings();
  const menus = getMenuTree(settings.navMenuJson);

  return (
    <div className="min-h-screen flex flex-col bg-[#FBFDFF]">
      <SiteHeader settings={settings} menus={menus} />

      <main className="flex-1">
        {/* Hero */}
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
                className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-semibold text-brand-blue-dark hover:text-brand-night transition-colors"
              >
                <ArrowLeft className="w-4 h-4" />
                <span>Kembali ke Beranda</span>
              </Link>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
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
                    <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-widest text-cyan-900 bg-cyan-50 border border-cyan-200 px-3 py-1 rounded-full">
                      <Sparkles className="w-3 h-3 text-cyan-700" />
                      <span>Demokrasi Digital • LUBER JURDIL</span>
                    </span>
                    <div className="text-xs font-medium text-slate-600">
                      Pemilihan Ketua OSIS SMA Negeri 1 Gianyar
                    </div>
                  </div>
                </div>

                <div className="space-y-3">
                  <h1 className="font-display font-extrabold text-3xl sm:text-5xl leading-[1.08] text-royal-gradient tracking-tight">
                    E-Voting OSIS DOSMAN
                  </h1>
                  <p className="font-display text-base sm:text-lg font-semibold text-brand-blue-dark">
                    Pemilihan Ketua &amp; Wakil Ketua OSIS Berbasis Bilik Suara Digital
                  </p>
                  <p className="text-sm sm:text-base text-slate-700 leading-relaxed max-w-2xl">
                    Layanan pemungutan suara elektronik resmi SMA Negeri 1 Gianyar yang mendukung pemilihan Ketua OSIS secara <strong>Langsung, Umum, Bebas, Rahasia, Jujur, dan Adil (LUBER JURDIL)</strong>. Pemungutan suara dilaksanakan langsung di bilik suara resmi sekolah dan dilengkapi tayangan rekapitulasi transparan bagi warga sekolah.
                  </p>
                </div>

                <div className="flex flex-wrap gap-2">
                  {[
                    'Terintegrasi DPT Sekolah',
                    'Bilik Suara Resmi di TPS',
                    'Asas Rahasia & Auto-Logout',
                    'Hitung Cepat Transparan',
                    '100% Bebas Kertas',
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
                    href="#tampilan-aplikasi"
                    className="inline-flex items-center gap-2 rounded-full bg-gradient-to-r from-brand-blue-dark via-brand-blue to-cyan-600 text-white font-bold px-6 py-3 text-sm shadow-[0_10px_25px_rgba(1,146,220,0.28)] hover:shadow-[0_14px_30px_rgba(1,146,220,0.40)] hover:-translate-y-0.5 transition-all"
                  >
                    <Monitor className="w-4 h-4" />
                    <span>Lihat Ilustrasi Tampilan</span>
                  </a>
                  <a
                    href="#pilar-layanan"
                    className="glass-light rounded-full px-5 py-3 text-sm font-bold text-brand-blue-dark hover:border-brand-gold-dark hover:bg-brand-gold/10 transition-colors"
                  >
                    Lihat 4 Pilar Layanan
                  </a>
                </div>
              </div>

              <div className="lg:col-span-6">
                <div className="relative py-4">
                  <div
                    aria-hidden="true"
                    className="absolute inset-6 rounded-full bg-cyan-500/15 blur-3xl -z-10"
                  />
                  <div className="rounded-2xl border-[6px] border-brand-night bg-brand-night shadow-[0_24px_55px_rgba(6,26,46,0.24)] overflow-hidden">
                    <div className="flex items-center justify-between px-3 py-1.5 bg-slate-900 border-b border-white/10">
                      <div className="flex items-center gap-1.5">
                        <span className="w-2 h-2 rounded-full bg-rose-400" />
                        <span className="w-2 h-2 rounded-full bg-amber-400" />
                        <span className="w-2 h-2 rounded-full bg-emerald-400" />
                      </div>
                      <span className="text-[11px] text-slate-200">
                        Ilustrasi Dasbor &amp; Live Count (Data Dummy)
                      </span>
                    </div>
                    <img
                      src="/images/osis/admin-dashboard.webp"
                      alt="Ilustrasi Dasbor Panitia E-Voting OSIS (Data Dummy)"
                      className="w-full h-auto block"
                    />
                  </div>

                  <div className="mt-4 sm:mt-0 sm:absolute sm:-bottom-5 sm:-right-4 sm:w-[58%] rounded-xl border-[5px] border-brand-night bg-brand-night shadow-2xl overflow-hidden ring-2 ring-brand-gold/40">
                    <div className="flex items-center justify-between px-2.5 py-1 bg-slate-900 border-b border-white/10">
                      <span className="text-[10px] font-bold text-emerald-300">
                        ● Bilik Suara Digital
                      </span>
                      <span className="text-[10px] text-slate-300">Data Dummy</span>
                    </div>
                    <img
                      src="/images/osis/client-voting.webp"
                      alt="Ilustrasi Bilik Suara E-Voting OSIS (Data Dummy)"
                      className="w-full h-auto block"
                    />
                  </div>
                </div>

                <div className="mt-6 sm:mt-10 flex flex-wrap justify-center gap-2 text-xs">
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-brand-night text-white px-4 py-1.5 font-semibold shadow-sm">
                    <ShieldCheck className="w-3.5 h-3.5 text-brand-gold" />
                    <span>Akses Resmi Melalui Bilik Suara Sekolah</span>
                  </span>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Showcase Interaktif (Data Dummy) */}
        <OsisShowcaseClient />

        {/* Perbandingan */}
        <section className="py-16 sm:py-20 bg-gradient-to-b from-[#F4FAFF] to-white">
          <div className="max-w-7xl mx-auto px-4">
            <div className="text-center max-w-3xl mx-auto mb-12 space-y-3">
              <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-widest text-brand-gold-text bg-amber-50 border border-amber-300/80 px-3.5 py-1.5 rounded-full">
                Transformasi Demokrasi Sekolah
              </span>
              <h2 className="font-display text-2xl sm:text-4xl font-bold text-brand-night">
                Pemilihan Kertas Manual vs E-Voting OSIS DOSMAN
              </h2>
              <p className="text-sm sm:text-base text-slate-700">
                Pesta demokrasi sekolah berlangsung lebih cepat, transparan, hemat kertas, dan tertib.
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
                      <div className="text-xs font-bold uppercase tracking-wider text-rose-800">
                        Cara Konvensional
                      </div>
                      <p className="text-xs sm:text-[13px] text-slate-700 leading-relaxed">{item.before}</p>
                    </div>
                    <div className="rounded-xl bg-emerald-50/80 border border-emerald-200/80 p-3.5 space-y-1">
                      <div className="text-xs font-bold uppercase tracking-wider text-emerald-800">
                        Dengan E-Voting DOSMAN
                      </div>
                      <p className="text-xs sm:text-[13px] text-slate-800 font-medium leading-relaxed">
                        {item.after}
                      </p>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* 4 Pilar Layanan Publik */}
        <section id="pilar-layanan" className="py-16 sm:py-20 bg-[#FBFDFF] scroll-mt-28">
          <div className="max-w-7xl mx-auto px-4">
            <div className="text-center max-w-3xl mx-auto mb-12 space-y-3">
              <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-widest text-brand-blue-dark bg-brand-blue/10 border border-brand-blue/20 px-3.5 py-1.5 rounded-full">
                Manfaat &amp; Tata Cara
              </span>
              <h2 className="font-display text-2xl sm:text-4xl font-bold text-brand-night">
                4 Pilar Layanan E-Voting OSIS
              </h2>
              <p className="text-sm sm:text-base text-slate-700">
                Ringkasan manfaat dan tata cara pelaksanaan pemilihan Ketua OSIS secara digital di SMA Negeri 1 Gianyar.
              </p>
              <div className="ornament-divider-light justify-center pt-1">
                <span />
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
              <aside className="lg:col-span-4 lg:sticky lg:top-28 bg-white rounded-3xl border border-slate-200/90 p-5 shadow-sm space-y-4">
                <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                  <div>
                    <div className="text-xs font-bold uppercase tracking-wider text-brand-blue-dark">
                      Ringkasan Layanan
                    </div>
                    <div className="text-xs text-slate-600">4 Pilar Utama</div>
                  </div>
                  <Compass className="w-5 h-5 text-brand-gold-text" />
                </div>

                <nav aria-label="Navigasi Pilar E-Voting OSIS" className="space-y-1.5">
                  {OSIS_MODULE_GROUPS.map((grp) => (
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
                {OSIS_MODULE_GROUPS.map((grp) => {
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
                      Ekosistem Digital SMA Negeri 1 Gianyar
                    </div>
                    <h3 className="font-display text-lg sm:text-xl font-bold">
                      Terhubung dengan Profil OSIS &amp; SIMAK DOSMAN
                    </h3>
                    <p className="text-xs sm:text-sm text-slate-200 max-w-xl">
                      Pelajari struktur kepengurusan OSIS sekolah atau informasi layanan digital utama SMA Negeri 1 Gianyar.
                    </p>
                  </div>
                  <div className="flex flex-wrap gap-2.5 shrink-0">
                    <Link
                      href="/halaman/pengurus-osis"
                      className="inline-flex items-center gap-2 rounded-full bg-white/10 border border-white/25 text-white font-semibold px-4 py-2.5 text-xs sm:text-sm hover:bg-white/20 transition-colors"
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
