'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  X,
  ZoomIn,
  Sparkles,
  BookOpen,
  Users,
  GraduationCap,
} from 'lucide-react';
import type { AppShortcutDTO, GalleryDTO, SiteSettingsMap, StatSlide } from '@/lib/data';

export function AppsCarousel({ apps }: { apps: AppShortcutDTO[] }) {
  const [startIdx, setStartIdx] = useState(0);
  const perView = 4;

  const next = () => setStartIdx((prev) => (prev + perView >= apps.length ? 0 : prev + 1));
  const prev = () => setStartIdx((prev) => (prev === 0 ? Math.max(0, apps.length - perView) : prev - 1));

  const visible = [];
  for (let i = 0; i < Math.min(perView, apps.length); i++) {
    visible.push(apps[(startIdx + i) % apps.length]);
  }

  return (
    <section className="py-12 bg-white">
      <div className="max-w-7xl mx-auto px-4">
        <div className="text-center mb-8">
          <span className="inline-block text-xs font-bold uppercase tracking-widest text-[#058fd3] bg-[#058fd3]/10 px-3 py-1 rounded-full mb-2">
            Aplikasi
          </span>
          <h2 className="text-2xl sm:text-3xl font-bold text-[#16163f]">
            Mendukung Pembelajaran di SMA Negeri 1 Gianyar
          </h2>
        </div>

        <div className="relative">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {visible.map((app) => {
              const isExt = app.targetUrl.startsWith('http');
              const card = (
                <div className="group h-full bg-white border border-slate-200 hover:border-[#058fd3] rounded-xl p-5 shadow-sm hover:shadow-md transition-all flex flex-col items-center text-center gap-3">
                  <div className="w-full h-24 flex items-center justify-center bg-slate-50 rounded-lg p-3 overflow-hidden">
                    <img
                      src={app.imageUrl}
                      alt={app.name}
                      className="max-h-full max-w-full object-contain group-hover:scale-105 transition-transform"
                    />
                  </div>
                  <div className="font-semibold text-sm text-[#16163f] group-hover:text-[#058fd3] inline-flex items-center gap-1">
                    <span>{app.name}</span>
                    {isExt && <ExternalLink className="w-3.5 h-3.5 opacity-60" />}
                  </div>
                </div>
              );

              return isExt ? (
                <a key={app.id} href={app.targetUrl} target="_blank" rel="noopener noreferrer">
                  {card}
                </a>
              ) : (
                <Link key={app.id} href={app.targetUrl}>
                  {card}
                </Link>
              );
            })}
          </div>

          {apps.length > perView && (
            <div className="flex items-center justify-center gap-3 mt-6">
              <button
                type="button"
                onClick={prev}
                aria-label="Sebelumnya"
                className="p-2 rounded-full border border-slate-300 hover:bg-[#058fd3] hover:text-white hover:border-[#058fd3] transition-colors"
              >
                <ChevronLeft className="w-5 h-5" />
              </button>
              <span className="text-xs text-slate-500 font-medium">
                Menampilkan {apps.length} layanan digital
              </span>
              <button
                type="button"
                onClick={next}
                aria-label="Berikutnya"
                className="p-2 rounded-full border border-slate-300 hover:bg-[#058fd3] hover:text-white hover:border-[#058fd3] transition-colors"
              >
                <ChevronRight className="w-5 h-5" />
              </button>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}

export function StatsSlider({ stats }: { stats: StatSlide[] }) {
  const [active, setActive] = useState(0);
  if (!stats.length) return null;
  const current = stats[active % stats.length];

  const icons = [BookOpen, Users, GraduationCap];
  const ActiveIcon = icons[active % icons.length];

  return (
    <section className="py-12 bg-white">
      <div className="max-w-7xl mx-auto px-4">
        <div className="relative rounded-2xl overflow-hidden shadow-lg border border-slate-200 min-h-[300px] flex items-center">
          <img
            src={current.bgImage || '/uploads/2022/09/Back.png'}
            alt={current.title}
            className="absolute inset-0 w-full h-full object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-[#16163f]/90 via-[#16163f]/80 to-[#058fd3]/75" />

          <div className="relative z-10 w-full p-6 sm:p-10 md:p-12 text-white flex flex-col md:flex-row items-start md:items-center justify-between gap-8">
            <div className="max-w-2xl space-y-4">
              <div className="inline-flex items-center gap-2 bg-white/15 px-3 py-1 rounded-full text-xs font-semibold text-[#d3b574]">
                <ActiveIcon className="w-4 h-4" />
                <span>Data Warga Sekolah</span>
              </div>
              <h3 className="text-3xl sm:text-4xl font-bold">{current.title}</h3>
              <p className="text-slate-200 text-sm sm:text-base">{current.subtitle}</p>
              <div className="flex flex-wrap gap-3 pt-1">
                {current.items.map((item, idx) => (
                  <span
                    key={idx}
                    className="bg-white/15 backdrop-blur-sm border border-white/25 px-4 py-2 rounded-lg text-sm font-semibold"
                  >
                    {item}
                  </span>
                ))}
              </div>
            </div>

            <div className="flex items-center gap-2 self-end md:self-center">
              <button
                type="button"
                onClick={() => setActive((prev) => (prev === 0 ? stats.length - 1 : prev - 1))}
                className="p-2.5 rounded-full bg-white/15 hover:bg-[#d3b574] hover:text-[#16163f] transition-colors"
                aria-label="Slide sebelumnya"
              >
                <ChevronLeft className="w-5 h-5" />
              </button>
              <div className="flex gap-1.5 px-2">
                {stats.map((_, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => setActive(idx)}
                    aria-label={`Slide ${idx + 1}`}
                    className={`h-2.5 rounded-full transition-all ${
                      idx === active ? 'w-7 bg-[#d3b574]' : 'w-2.5 bg-white/40'
                    }`}
                  />
                ))}
              </div>
              <button
                type="button"
                onClick={() => setActive((prev) => (prev + 1) % stats.length)}
                className="p-2.5 rounded-full bg-white/15 hover:bg-[#d3b574] hover:text-[#16163f] transition-colors"
                aria-label="Slide berikutnya"
              >
                <ChevronRight className="w-5 h-5" />
              </button>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

export function GallerySection({ galleries }: { galleries: GalleryDTO[] }) {
  const [lightbox, setLightbox] = useState<GalleryDTO | null>(null);

  // Group by album (TGM, SISPALA, dll)
  const albums = Array.from(new Set(galleries.map((g) => g.album)));

  return (
    <section className="py-12 bg-[#f8fafc] border-t border-slate-200">
      <div className="max-w-7xl mx-auto px-4 space-y-10">
        <div className="text-center">
          <span className="inline-block text-xs font-bold uppercase tracking-widest text-[#058fd3] bg-[#058fd3]/10 px-3 py-1 rounded-full mb-2">
            Galeri Kegiatan
          </span>
          <h2 className="text-2xl sm:text-3xl font-bold text-[#16163f]">
            Dokumentasi Ekstrakurikuler &amp; Aktivitas Siswa
          </h2>
        </div>

        {albums.map((album) => {
          const items = galleries.filter((g) => g.album === album);
          return (
            <div key={album} className="space-y-4">
              <div className="flex items-center justify-between border-b border-slate-200 pb-2">
                <h3 className="text-xl font-bold text-[#16163f] border-l-4 border-[#02d3c9] pl-3">
                  {album}
                </h3>
                <span className="text-xs text-slate-500">{items.length} foto</span>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
                {items.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setLightbox(item)}
                    className="group relative aspect-[4/3] rounded-xl overflow-hidden bg-slate-200 border border-slate-200 shadow-sm text-left"
                  >
                    <img
                      src={item.imageUrl}
                      alt={item.title}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity flex items-end justify-between p-3 text-white">
                      <span className="text-xs font-medium line-clamp-1">{item.title}</span>
                      <ZoomIn className="w-4 h-4 shrink-0" />
                    </div>
                  </button>
                ))}
              </div>
            </div>
          );
        })}
      </div>

      {/* Lightbox Modal */}
      {lightbox && (
        <div
          className="fixed inset-0 z-50 bg-black/85 flex items-center justify-center p-4"
          onClick={() => setLightbox(null)}
        >
          <div
            className="relative max-w-4xl w-full bg-white rounded-2xl overflow-hidden shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setLightbox(null)}
              className="absolute top-3 right-3 z-10 p-2 rounded-full bg-black/60 text-white hover:bg-red-600 transition-colors"
              aria-label="Tutup"
            >
              <X className="w-5 h-5" />
            </button>
            <img
              src={lightbox.imageUrl}
              alt={lightbox.title}
              className="w-full max-h-[75vh] object-contain bg-slate-900"
            />
            <div className="p-4 flex items-center justify-between">
              <div>
                <span className="text-xs font-bold text-[#058fd3] uppercase">{lightbox.album}</span>
                <h4 className="font-semibold text-[#16163f]">{lightbox.title}</h4>
              </div>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}

export function MaliniPopupModal({ settings }: { settings: SiteSettingsMap }) {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (settings.popupEnabled !== 'true') return;
    try {
      const dismissed = sessionStorage.getItem('dosman_malini_popup_dismissed');
      if (!dismissed) {
        const timer = setTimeout(() => setOpen(true), 800);
        return () => clearTimeout(timer);
      }
    } catch {
      // ignore storage errors
    }
  }, [settings.popupEnabled]);

  const close = () => {
    setOpen(false);
    try {
      sessionStorage.setItem('dosman_malini_popup_dismissed', '1');
    } catch {
      // ignore
    }
  };

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4 animate-fadeIn"
      onClick={close}
    >
      <div
        className="relative max-w-2xl w-full bg-white rounded-2xl overflow-hidden shadow-2xl border border-slate-200"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          onClick={close}
          aria-label="Tutup popup"
          className="absolute top-3 right-3 z-10 p-2 rounded-full bg-black/70 text-white hover:bg-[#FF003B] transition-colors"
        >
          <X className="w-5 h-5" />
        </button>

        {settings.popupImage && (
          <img
            src={settings.popupImage}
            alt={settings.popupTitle || 'Majalah Malini'}
            className="w-full max-h-[60vh] object-contain bg-slate-100"
          />
        )}

        <div className="p-5 flex flex-col sm:flex-row items-center justify-between gap-4 bg-white">
          <div className="flex items-center gap-2 text-[#16163f]">
            <Sparkles className="w-5 h-5 text-[#058fd3]" />
            <span className="font-bold text-base">
              {settings.popupTitle || 'Majalah Malini — SMAN 1 Gianyar'}
            </span>
          </div>
          <Link
            href={settings.popupLink || '/halaman/majalah-malini'}
            onClick={close}
            className="px-5 py-2.5 rounded-lg bg-[#058fd3] hover:bg-[#16163f] text-white text-sm font-bold transition-colors shrink-0"
          >
            BACA SELENGKAPNYA
          </Link>
        </div>
      </div>
    </div>
  );
}
