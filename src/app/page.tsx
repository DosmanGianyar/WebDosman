import React from 'react';
import Link from 'next/link';
import { Calendar, ArrowRight, Volume2, Newspaper, Quote } from 'lucide-react';
import SiteHeader from '@/components/SiteHeader';
import SiteFooter from '@/components/SiteFooter';
import {
  AppsCarousel,
  GallerySection,
  MaliniPopupModal,
  StatsSlider,
} from '@/components/HomeClientSections';
import { getHomeData } from '@/lib/data';

export const dynamic = 'force-dynamic';

function formatDateID(iso: string) {
  try {
    return new Date(iso).toLocaleDateString('id-ID', {
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    });
  } catch {
    return iso;
  }
}

export default async function HomePage() {
  const { settings, stats, posts, galleries, apps, menus } = await getHomeData();

  return (
    <div className="min-h-screen flex flex-col bg-white">
      {/* Section 1: Topbar + Navbar */}
      <SiteHeader settings={settings} menus={menus} />

      <main className="flex-1">
        {/* Section 2: Hero Banner Utama (SMAN-1-GIANYAR-2-scaled.png) */}
        <section className="relative w-full bg-[#16163f]">
          <div className="max-w-7xl mx-auto">
            <img
              src={settings.heroImage || '/uploads/2025/06/SMAN-1-GIANYAR-2-scaled.png'}
              alt="SMA Negeri 1 Gianyar — Widya Wahana Bhakti"
              className="w-full h-auto max-h-[620px] object-cover block"
            />
          </div>
        </section>

        {/* Section 3: Aplikasi Pendukung Pembelajaran (12 Slides) */}
        <AppsCarousel apps={apps} />

        {/* Section 4 & 5: Visi Sekolah (Better, Bigger, Faster) */}
        <section className="py-12 bg-gradient-to-r from-[#058fd3] to-[#02d3c9] text-white">
          <div className="max-w-5xl mx-auto px-4 text-center space-y-4">
            <div className="inline-flex items-center gap-2 bg-white/15 px-4 py-1.5 rounded-full text-xs font-bold uppercase tracking-widest">
              <span>Visi SMA Negeri 1 Gianyar</span>
              <span className="text-[#d3b574]">• Better · Bigger · Faster</span>
            </div>
            <blockquote className="text-xl sm:text-2xl md:text-3xl font-bold leading-snug">
              {settings.visiText ||
                '“Insan Cerdas, Sarat Prestasi, Berkarakter, Berbudaya, Peduli Lingkungan, dan Berwawasan Global”'}
            </blockquote>
          </div>
        </section>

        {/* Section 6: Sekapur Sirih Kepala Sekolah + Audio Mars DOSMAN */}
        <section className="py-14 bg-[#f8fafc] border-b border-slate-200">
          <div className="max-w-7xl mx-auto px-4 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
            <div className="lg:col-span-4 flex flex-col items-center space-y-4">
              <div className="w-64 sm:w-72 aspect-[4/5] rounded-2xl overflow-hidden shadow-lg border-4 border-white bg-white">
                <img
                  src={
                    settings.kepsekPhoto ||
                    '/uploads/2023/01/319827950_841318756921097_5190525316758093564_n-1-1.jpg'
                  }
                  alt={settings.kepsekName || 'Kepala SMA Negeri 1 Gianyar'}
                  className="w-full h-full object-cover"
                />
              </div>
              {settings.kepsekAudio && (
                <div className="w-full max-w-xs bg-white rounded-xl p-3 border border-slate-200 shadow-sm space-y-1.5">
                  <div className="flex items-center gap-2 text-xs font-semibold text-[#16163f]">
                    <Volume2 className="w-4 h-4 text-[#058fd3]" />
                    <span>Mars SMA Negeri 1 Gianyar</span>
                  </div>
                  <audio controls className="w-full h-9">
                    <source src={settings.kepsekAudio} type="audio/mpeg" />
                  </audio>
                </div>
              )}
            </div>

            <div className="lg:col-span-8 space-y-4 bg-white p-6 sm:p-8 rounded-2xl border border-slate-200 shadow-sm">
              <div className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#058fd3]">
                <Quote className="w-4 h-4" />
                <span>Sambutan Kepala Sekolah</span>
              </div>
              <h2 className="text-2xl sm:text-3xl font-bold text-[#16163f]">
                {settings.kepsekTitle || 'Sekapur Sirih Kepala SMA Negeri 1 Gianyar'}
              </h2>
              <p className="text-slate-700 leading-relaxed text-base">
                &ldquo;
                {settings.kepsekMessage ||
                  'SMA Negeri 1 Gianyar merupakan satuan pendidikan berkualitas di Bali. Tiap tahun selalu diminati oleh ribuan peserta didik.'}
                &rdquo;
              </p>
              <div className="pt-2 border-t border-slate-100">
                <p className="font-bold text-[#16163f] text-base">
                  {settings.kepsekName || 'I Wayan Sudra Astra, S.Pd., M.Pd'}
                </p>
                <p className="text-xs text-slate-500">Kepala SMA Negeri 1 Gianyar</p>
              </div>
            </div>
          </div>
        </section>

        {/* Section 7: Slider Data Warga Sekolah (Guru, Pegawai, Peserta Didik) */}
        <StatsSlider stats={stats} />

        {/* Section 8: Dosman Ter-Update (Berita & Pengumuman Terbaru) */}
        <section className="py-12 bg-white border-t border-slate-100">
          <div className="max-w-7xl mx-auto px-4">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
              <div>
                <div className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-widest text-[#058fd3] bg-[#058fd3]/10 px-3 py-1 rounded-full mb-2">
                  <Newspaper className="w-3.5 h-3.5" />
                  <span>Update · Aktual · Jaya</span>
                </div>
                <h2 className="text-2xl sm:text-3xl font-bold text-[#16163f]">
                  Dosman Ter-Update
                </h2>
              </div>
              <Link
                href="/berita"
                className="inline-flex items-center gap-1.5 text-sm font-bold text-[#058fd3] hover:text-[#16163f] transition-colors"
              >
                <span>Lihat Semua Berita</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
              {posts.map((post) => (
                <article
                  key={post.id}
                  className="group bg-white rounded-xl border border-slate-200 hover:border-[#058fd3] overflow-hidden shadow-sm hover:shadow-md transition-all flex flex-col"
                >
                  <Link href={`/berita/${post.slug}`} className="block aspect-[16/10] bg-slate-100 overflow-hidden">
                    <img
                      src={post.coverImage || '/uploads/2025/06/SMAN-1-GIANYAR-2-scaled.png'}
                      alt={post.title}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                    />
                  </Link>
                  <div className="p-4 flex-1 flex flex-col justify-between gap-3">
                    <div className="space-y-2">
                      <div className="flex items-center justify-between gap-2 text-xs">
                        <span className="font-semibold text-[#058fd3] bg-[#058fd3]/10 px-2.5 py-0.5 rounded-full">
                          {post.category}
                        </span>
                        <span className="text-slate-500 inline-flex items-center gap-1">
                          <Calendar className="w-3 h-3" />
                          {formatDateID(post.publishedAt)}
                        </span>
                      </div>
                      <Link href={`/berita/${post.slug}`}>
                        <h3 className="font-bold text-[#16163f] text-sm sm:text-base line-clamp-2 group-hover:text-[#058fd3] transition-colors">
                          {post.title}
                        </h3>
                      </Link>
                      <p className="text-xs text-slate-600 line-clamp-3 leading-relaxed">
                        {post.excerpt}
                      </p>
                    </div>
                    <Link
                      href={`/berita/${post.slug}`}
                      className="inline-flex items-center gap-1 text-xs font-bold text-[#058fd3] hover:text-[#16163f]"
                    >
                      <span>Baca Selengkapnya</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </Link>
                  </div>
                </article>
              ))}
            </div>
          </div>
        </section>

        {/* Section 9-13: Galeri TGM & SISPALA */}
        <GallerySection galleries={galleries} />
      </main>

      {/* Section 14-16: Footer, Google Maps, Copyright */}
      <SiteFooter settings={settings} />

      {/* Popup Majalah Malini */}
      <MaliniPopupModal settings={settings} />
    </div>
  );
}
