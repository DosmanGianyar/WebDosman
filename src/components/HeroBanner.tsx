import React from 'react';
import Link from 'next/link';
import { ChevronDown } from 'lucide-react';
import type { SiteSettingsMap } from '@/lib/data';

interface HeroBannerProps {
  settings: SiteSettingsMap;
}

export default function HeroBanner({ settings }: HeroBannerProps) {
  return (
    <section
      className="relative isolate overflow-hidden bg-white text-brand-night flex items-center justify-center"
      style={{ minHeight: 'calc(100svh - var(--site-header-h))' }}
    >
      {/* Lapisan Latar Light CSS Murni */}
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

      {/* Konten Tengah */}
      <div className="relative z-10 flex flex-col items-center text-center px-4 pt-4 pb-12 gap-[clamp(0.5rem,2.2vh,1.5rem)] max-w-5xl mx-auto">
        <div className="relative animate-fade-up">
          <div
            aria-hidden="true"
            className="absolute inset-0 rounded-full bg-[radial-gradient(circle,rgba(1,146,220,0.18)_0%,rgba(245,196,4,0.14)_50%,transparent_75%)] blur-2xl animate-glow pointer-events-none"
          />
          <img
            src="/images/logo-dosman.webp?v=2"
            alt="Logo SMA Negeri 1 Gianyar"
            width={400}
            height={400}
            fetchPriority="high"
            className="relative h-[clamp(88px,20vh,190px)] w-auto animate-float drop-shadow-[0_12px_28px_rgba(1,95,145,0.18)]"
          />
        </div>

        <p
          lang="ban"
          aria-label="SMA Negeri 1 Gianyar dalam Aksara Bali"
          className="font-bali font-normal text-brand-night text-[clamp(1.45rem,min(5.6vw,5.4vh),3.5rem)] leading-[1.2] whitespace-nowrap select-text animate-fade-up [animation-delay:150ms]"
        >
          {settings.aksaraBali ||
            '\u1B5E\u1B0F\u1B32\u1B44 \u1B0F\u1B2B\u1B44 \u1B05\u1B5E \u1B26\u1B42\u1B15\u1B42\u1B2D\u1B36 \u1B5E\u1B51\u1B5E \u1B15\u1B44\u1B2C\u1B1C\u1B03'}
        </p>

        <div className="ornament-divider-light animate-fade-up [animation-delay:250ms]">
          <span />
        </div>

        <div className="w-full max-w-full animate-fade-up [animation-delay:300ms]">
          <h1 className="font-display font-extrabold text-royal-gradient animate-shimmer leading-none tracking-[0.04em] whitespace-nowrap text-[clamp(1.65rem,min(8.2vw,11vh),6.5rem)] drop-shadow-[0_2px_10px_rgba(1,146,220,0.10)]">
            <span className="sr-only">SMA Negeri 1 Gianyar — </span>
            SMAN 1 GIANYAR
          </h1>
        </div>

        <p className="font-display font-semibold uppercase tracking-[0.35em] text-brand-blue-dark text-[clamp(0.8rem,2.2vh,1.25rem)] animate-fade-up [animation-delay:420ms]">
          Widya Wahana Bhakti
        </p>

        <p className="text-slate-700 font-medium text-[clamp(0.85rem,1.9vh,1rem)] [@media(max-height:560px)]:hidden animate-fade-up [animation-delay:520ms]">
          {settings.heroTagline || 'Learn, Innovate and Build The Future'}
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
            className="glass-light rounded-full px-7 py-3 text-sm sm:text-base font-bold text-brand-night shadow-sm hover:border-brand-gold-dark hover:bg-brand-gold/10 transition"
          >
            Warta Dosman
          </Link>
        </div>
      </div>

      {/* Indikator Gulir */}
      <a
        href="#konten"
        className="absolute bottom-[clamp(0.75rem,3vh,2rem)] left-1/2 -translate-x-1/2 flex flex-col items-center gap-1 text-xs sm:text-sm font-medium text-slate-600 hover:text-brand-blue-dark transition-colors"
      >
        <span className="[@media(max-height:560px)]:hidden">Gulir untuk menjelajah</span>
        <ChevronDown className="w-5 h-5 animate-bounce" />
      </a>
    </section>
  );
}
