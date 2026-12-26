import React from 'react';
import Link from 'next/link';
import { ChevronDown } from 'lucide-react';
import type { SiteSettingsMap } from '@/lib/data';

interface HeroBannerProps {
  settings: SiteSettingsMap;
}

export default function HeroBanner({ settings }: HeroBannerProps) {
  // Gunakan heroPhoto khusus foto kegiatan sekolah (bukan heroImage lama yang berisi grafis logo berteks).
  const heroPhoto = (settings.heroPhoto || '').trim();
  const heroPhotoMobile = (settings.heroPhotoMobile || '').trim();
  const heroFocalPoint = (settings.heroFocalPoint || '50% 30%').trim();
  const hasHeroPhoto = Boolean(heroPhoto);

  const schoolTitle = (settings.siteName || 'SMA Negeri 1 Gianyar').trim();
  const schoolMotto = (settings.siteSubtitle || 'Widya Wahana Bhakti').trim();
  const heroTagline = (settings.heroTagline || 'Learn, Innovate and Build The Future').trim();

  return (
    <section
      className={`relative isolate overflow-hidden flex items-center justify-center ${
        hasHeroPhoto ? 'bg-brand-night text-white' : 'bg-white text-brand-night'
      }`}
      style={{ minHeight: 'calc(100svh - var(--site-header-initial-h, var(--site-header-h)))' }}
    >
      {hasHeroPhoto ? (
        <>
          <picture aria-hidden="true" className="absolute inset-0 -z-10 pointer-events-none">
            {heroPhotoMobile && (
              <source media="(max-width: 639px)" srcSet={heroPhotoMobile} />
            )}
            <img
              src={heroPhoto}
              alt=""
              fetchPriority="high"
              decoding="async"
              className="w-full h-full object-cover"
              style={{ objectPosition: heroFocalPoint }}
            />
          </picture>
          <div
            aria-hidden="true"
            className="absolute inset-0 -z-10 pointer-events-none bg-gradient-to-b from-brand-night/80 via-brand-night/60 to-brand-night/85"
          />
          <div
            aria-hidden="true"
            className="absolute inset-0 -z-10 pointer-events-none bg-patra opacity-25"
          />
        </>
      ) : (
        <>
          {/* Lapisan Latar Light CSS Murni (fallback saat belum ada foto kegiatan hero) */}
          <div
            aria-hidden="true"
            className="absolute inset-0 -z-10 pointer-events-none bg-[radial-gradient(ellipse_at_top,#EBF7FF_0%,#F8FBFF_50%,#FFFFFF_100%)]"
          />

          {/* Aurora Blobs Lembut Warna Logo */}
          <div
            aria-hidden="true"
            className="absolute -z-10 pointer-events-none -top-[18vmax] -left-[12vmax] w-[50vmax] h-[50vmax] rounded-full bg-brand-blue/15 blur-3xl animate-aurora"
          />
          <div
            aria-hidden="true"
            className="absolute -z-10 pointer-events-none top-[10%] -right-[14vmax] w-[42vmax] h-[42vmax] rounded-full bg-brand-gold/20 blur-3xl animate-aurora [animation-delay:-6s]"
          />
          <div
            aria-hidden="true"
            className="absolute -z-10 pointer-events-none -bottom-[16vmax] left-[25%] w-[36vmax] h-[36vmax] rounded-full bg-brand-blue-light/15 blur-3xl animate-aurora [animation-delay:-12s]"
          />

          {/* Pola Patra Bali Light SVG-in-CSS */}
          <div
            aria-hidden="true"
            className="absolute inset-0 -z-10 pointer-events-none bg-patra-light opacity-90"
            style={{
              maskImage: 'radial-gradient(ellipse at center, black 30%, transparent 78%)',
              WebkitMaskImage: 'radial-gradient(ellipse at center, black 30%, transparent 78%)',
            }}
          />

          {/* Garis Biru Tipis Pembatas Bawah */}
          <div
            aria-hidden="true"
            className="absolute inset-x-0 bottom-0 -z-10 pointer-events-none h-px bg-gradient-to-r from-transparent via-brand-blue/30 to-transparent"
          />
        </>
      )}

      {/* Konten Tengah */}
      <div className="relative z-10 flex flex-col items-center text-center px-4 pt-4 pb-12 gap-[clamp(0.5rem,2.2vh,1.4rem)] max-w-5xl mx-auto">
        <div className="relative animate-fade-up">
          {!hasHeroPhoto && (
            <div
              aria-hidden="true"
              className="absolute inset-0 rounded-full bg-[radial-gradient(circle,rgba(1,146,220,0.18)_0%,rgba(245,196,4,0.14)_50%,transparent_75%)] blur-2xl animate-glow pointer-events-none"
            />
          )}
          <img
            src="/images/logo-dosman.webp?v=2"
            alt={`Logo ${schoolTitle}`}
            width={400}
            height={400}
            fetchPriority="high"
            className={`relative h-[clamp(84px,18vh,176px)] w-auto animate-float ${
              hasHeroPhoto
                ? 'drop-shadow-[0_12px_30px_rgba(4,18,31,0.55)]'
                : 'drop-shadow-[0_12px_28px_rgba(1,95,145,0.18)]'
            }`}
          />
        </div>

        <p
          lang="ban"
          aria-hidden="true"
          className={`font-bali font-normal text-[clamp(1.15rem,min(5vw,5.4vh),3.25rem)] max-w-full leading-[1.2] whitespace-nowrap select-text animate-fade-up [animation-delay:150ms] ${
            hasHeroPhoto ? 'text-brand-gold-light drop-shadow-sm' : 'text-brand-night'
          }`}
        >
          {settings.aksaraBali ||
            '\u1B5E\u1B0F\u1B32\u1B44 \u1B0F\u1B2B\u1B44 \u1B05\u1B5E \u1B26\u1B42\u1B15\u1B42\u1B2D\u1B36 \u1B5E\u1B51\u1B5E \u1B15\u1B44\u1B2C\u1B1C\u1B03'}
        </p>

        <div
          className={`${
            hasHeroPhoto ? 'ornament-divider' : 'ornament-divider-light'
          } animate-fade-up [animation-delay:250ms]`}
        >
          <span />
        </div>

        <div className="w-full max-w-full animate-fade-up [animation-delay:300ms]">
          <h1
            className={`font-display font-extrabold leading-[1.08] tracking-[0.03em] text-balance text-[clamp(1.65rem,min(7vw,8.5vh),4.75rem)] ${
              hasHeroPhoto
                ? 'text-white drop-shadow-[0_4px_18px_rgba(4,18,31,0.55)]'
                : 'text-royal-gradient animate-shimmer drop-shadow-[0_2px_10px_rgba(1,146,220,0.10)]'
            }`}
          >
            {schoolTitle}
          </h1>
        </div>

        <p
          className={`font-display font-semibold uppercase tracking-[0.32em] text-[clamp(0.8rem,2.2vh,1.2rem)] animate-fade-up [animation-delay:420ms] ${
            hasHeroPhoto ? 'text-brand-gold-light' : 'text-brand-blue-dark'
          }`}
        >
          {schoolMotto}
        </p>

        <p
          className={`font-medium text-[clamp(0.875rem,1.9vh,1.05rem)] max-w-2xl [@media(max-height:560px)]:hidden animate-fade-up [animation-delay:520ms] ${
            hasHeroPhoto ? 'text-slate-100' : 'text-slate-700'
          }`}
        >
          {heroTagline}
        </p>

        <div className="flex flex-wrap justify-center gap-3 pt-1 animate-fade-up [animation-delay:620ms]">
          <Link
            href="/halaman/sistem-penerimaan-murid-baru"
            className="rounded-full bg-gradient-to-r from-brand-blue-dark via-brand-blue to-brand-blue-light text-white font-bold px-7 py-3 text-sm sm:text-base shadow-[0_10px_25px_rgba(1,146,220,0.30)] hover:shadow-[0_14px_30px_rgba(1,146,220,0.42)] hover:scale-105 transition"
          >
            Info SPMB
          </Link>
          <Link
            href="/berita"
            className={`rounded-full px-7 py-3 text-sm sm:text-base font-bold transition ${
              hasHeroPhoto
                ? 'bg-white/15 backdrop-blur-md border border-white/40 text-white hover:bg-white hover:text-brand-night shadow-sm'
                : 'glass-light text-brand-night shadow-sm hover:border-brand-gold-dark hover:bg-brand-gold/10'
            }`}
          >
            Warta Dosman
          </Link>
        </div>
      </div>

      {/* Indikator Gulir */}
      <a
        href="#konten"
        className={`absolute bottom-[clamp(0.75rem,3vh,2rem)] left-1/2 -translate-x-1/2 flex flex-col items-center gap-1 text-xs sm:text-sm font-medium transition-colors ${
          hasHeroPhoto
            ? 'text-slate-100 hover:text-brand-gold-light'
            : 'text-slate-600 hover:text-brand-blue-dark'
        }`}
      >
        <span className="[@media(max-height:560px)]:hidden">Gulir untuk menjelajah</span>
        <ChevronDown className="w-5 h-5 animate-bounce" />
      </a>
    </section>
  );
}
