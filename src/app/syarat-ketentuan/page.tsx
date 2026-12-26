import React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { ArrowLeft, FileText } from 'lucide-react';
import SiteHeader from '@/components/SiteHeader';
import SiteFooter from '@/components/SiteFooter';
import { getMenuTree, getSiteSettings } from '@/lib/data';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Syarat & Ketentuan — SMA Negeri 1 Gianyar (DOSMAN)',
  description:
    'Syarat dan ketentuan penggunaan situs resmi SMA Negeri 1 Gianyar (DOSMAN).',
  alternates: { canonical: '/syarat-ketentuan' },
};

export default async function SyaratKetentuanPage() {
  const settings = await getSiteSettings();
  const menus = getMenuTree(settings.navMenuJson);
  const email = settings.email || 'sman1.gianyar1963@gmail.com';

  return (
    <div className="min-h-screen flex flex-col bg-[#F8FBFF]">
      <SiteHeader settings={settings} menus={menus} />

      <main className="flex-1 py-10 sm:py-14">
        <div className="max-w-4xl mx-auto px-4 space-y-6">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-brand-blue-dark hover:text-brand-night transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Kembali ke Beranda</span>
          </Link>

          <article className="bg-white rounded-3xl border border-slate-200/90 shadow-sm overflow-hidden">
            <div className="bg-gradient-to-br from-brand-night via-brand-deep to-brand-blue-dark text-white px-6 sm:px-10 py-8 sm:py-10 space-y-3">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-white/10 border border-white/20 px-3 py-1 text-xs font-bold uppercase tracking-wider text-brand-gold-light">
                <FileText className="w-3.5 h-3.5" />
                <span>Ketentuan Layanan</span>
              </span>
              <h1 className="font-display text-2xl sm:text-4xl font-bold leading-tight">
                Syarat &amp; Ketentuan Penggunaan
              </h1>
              <p className="text-xs sm:text-sm text-slate-200">
                SMA Negeri 1 Gianyar (sman1-gianyar.sch.id) • Terakhir diperbarui: 26 Desember 2026
              </p>
            </div>

            <div className="px-6 sm:px-10 py-8 space-y-7 text-sm sm:text-[15px] text-slate-700 leading-relaxed">
              <p>
                Dengan mengakses dan menggunakan situs resmi <strong>sman1-gianyar.sch.id</strong>, Anda dianggap telah membaca, memahami, dan menyetujui syarat dan ketentuan berikut.
              </p>

              <section className="space-y-2.5">
                <h2 className="font-display text-lg sm:text-xl font-bold text-brand-night">
                  1. Tujuan dan Ruang Lingkup Layanan
                </h2>
                <p>
                  Situs ini diselenggarakan oleh SMA Negeri 1 Gianyar sebagai portal informasi resmi sekolah, publikasi berita dan prestasi, dokumentasi kegiatan, informasi layanan digital pendidikan, direktori Tracer Study alumni, serta informasi kegiatan sekolah lainnya.
                </p>
              </section>

              <section className="space-y-2.5">
                <h2 className="font-display text-lg sm:text-xl font-bold text-brand-night">
                  2. Penggunaan yang Dilarang
                </h2>
                <ul className="list-disc pl-5 space-y-1.5">
                  <li>Mengirimkan data palsu, spam, konten bermuatan SARA, pornografi, fitnah, atau informasi yang melanggar hukum melalui formulir publik.</li>
                  <li>Melakukan upaya akses tidak sah, pemindaian aktif, gangguan layanan, atau penyalahgunaan sistem maupun akun pengelola.</li>
                  <li>Mengambil atau menggunakan data pribadi warga sekolah maupun alumni di situs ini untuk tujuan komersial, penipuan, atau tanpa izin resmi sekolah.</li>
                </ul>
              </section>

              <section className="space-y-2.5">
                <h2 className="font-display text-lg sm:text-xl font-bold text-brand-night">
                  3. Hak Cipta dan Publikasi Ulang
                </h2>
                <p>
                  Logo sekolah, artikel, foto kegiatan, serta materi resmi yang diterbitkan pada situs ini merupakan milik SMA Negeri 1 Gianyar atau kontributor sah yang tercantum. Pengutipan sebagian informasi untuk kepentingan pendidikan atau pemberitaan diperbolehkan dengan mencantumkan sumber resmi <em>sman1-gianyar.sch.id</em>.
                </p>
              </section>

              <section className="space-y-2.5">
                <h2 className="font-display text-lg sm:text-xl font-bold text-brand-night">
                  4. Tautan Eksternal dan Website Pribadi Guru
                </h2>
                <p>
                  Untuk kemudahan pembelajaran, situs ini dapat menampilkan tautan ke layanan pemerintah, media sosial resmi sekolah, maupun situs pembelajaran yang dikelola mandiri oleh guru (diberi label <em>Situs Eksternal • Pribadi</em>). SMA Negeri 1 Gianyar tidak mengendalikan konten, ketersediaan, maupun kebijakan privasi situs pihak ketiga di luar domain <code>sman1-gianyar.sch.id</code>.
                </p>
              </section>

              <section className="space-y-2.5">
                <h2 className="font-display text-lg sm:text-xl font-bold text-brand-night">
                  5. Pembaruan Informasi dan Ketentuan
                </h2>
                <p>
                  SMA Negeri 1 Gianyar berupaya menjaga ketepatan informasi yang ditayangkan, namun dapat memperbarui, memperbaiki, atau menonaktifkan konten maupun fitur sewaktu-waktu tanpa pemberitahuan sebelumnya. Perubahan syarat dan ketentuan berlaku sejak dipublikasikan pada halaman ini.
                </p>
              </section>

              <section className="space-y-2.5">
                <h2 className="font-display text-lg sm:text-xl font-bold text-brand-night">
                  6. Kontak dan Pengaduan
                </h2>
                <p>
                  Pertanyaan, laporan kesalahan informasi, atau pengajuan keberatan terkait konten di situs ini dapat dikirimkan ke{' '}
                  <a href={`mailto:${email.trim()}`} className="text-brand-blue-dark font-semibold hover:underline">
                    {email}
                  </a>
                  .
                </p>
              </section>

              <div className="pt-4 border-t border-slate-200 text-xs text-slate-600 flex flex-wrap items-center justify-between gap-2">
                <span>Pelajari cara sekolah melindungi data pribadi Anda.</span>
                <Link href="/kebijakan-privasi" className="font-bold text-brand-blue-dark hover:underline">
                  Lihat Kebijakan Privasi →
                </Link>
              </div>
            </div>
          </article>
        </div>
      </main>

      <SiteFooter settings={settings} />
    </div>
  );
}
