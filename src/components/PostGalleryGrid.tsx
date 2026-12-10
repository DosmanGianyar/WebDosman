'use client';

import React, { useEffect, useState } from 'react';
import { Camera, ChevronLeft, ChevronRight, X, ZoomIn } from 'lucide-react';
import type { GalleryDTO } from '@/lib/data';

interface PostGalleryGridProps {
  items: GalleryDTO[];
  postTitle: string;
}

export default function PostGalleryGrid({ items, postTitle }: PostGalleryGridProps) {
  const [lightboxIdx, setLightboxIdx] = useState<number | null>(null);

  useEffect(() => {
    if (lightboxIdx === null || items.length === 0) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setLightboxIdx(null);
      } else if (e.key === 'ArrowLeft') {
        setLightboxIdx((prev) =>
          prev === null ? null : (prev - 1 + items.length) % items.length
        );
      } else if (e.key === 'ArrowRight') {
        setLightboxIdx((prev) => (prev === null ? null : (prev + 1) % items.length));
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [lightboxIdx, items.length]);

  if (items.length === 0) return null;

  const activeItem = lightboxIdx !== null ? items[lightboxIdx] : null;

  return (
    <section className="pt-8 border-t border-slate-200 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="space-y-1">
          <div className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#058fd3]">
            <Camera className="w-4 h-4" />
            <span>Dokumentasi Foto Kegiatan</span>
          </div>
          <h2 className="text-lg sm:text-xl font-bold text-[#16163f]">
            Galeri Terkait Artikel ({items.length} Foto)
          </h2>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {items.map((item, idx) => (
          <button
            key={item.id}
            type="button"
            onClick={() => setLightboxIdx(idx)}
            className="group rounded-xl border border-slate-200 bg-slate-50 overflow-hidden text-left shadow-sm hover:shadow-md hover:border-[#058fd3]/50 transition-all flex flex-col"
          >
            <div className="relative aspect-[4/3] w-full bg-slate-100 overflow-hidden">
              <img
                src={item.imageUrl}
                alt={item.title || postTitle}
                className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/45 via-transparent to-transparent opacity-60 group-hover:opacity-85 transition-opacity" />
              <div className="absolute bottom-2.5 right-2.5 w-8 h-8 rounded-full bg-white/90 text-[#16163f] flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity shadow">
                <ZoomIn className="w-4 h-4" />
              </div>
            </div>
            <div className="p-3 bg-white flex-1 flex flex-col justify-between gap-1">
              <p className="text-xs font-semibold text-[#16163f] line-clamp-2 group-hover:text-[#058fd3]">
                {item.title}
              </p>
              <span className="text-[11px] text-slate-400">
                {item.album} • {item.year}
              </span>
            </div>
          </button>
        ))}
      </div>

      {activeItem && lightboxIdx !== null && (
        <div
          className="fixed inset-0 z-50 bg-[#061A2E]/85 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setLightboxIdx(null)}
        >
          <div
            className="relative max-w-4xl w-full bg-white rounded-2xl overflow-hidden shadow-2xl border border-slate-200"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setLightboxIdx(null)}
              className="absolute top-3.5 right-3.5 z-20 p-2 rounded-full bg-black/65 text-white hover:bg-red-600 transition-colors"
              aria-label="Tutup"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="relative bg-slate-950 flex items-center justify-center">
              <img
                src={activeItem.imageUrl}
                alt={activeItem.title}
                className="w-full max-h-[75vh] object-contain"
              />
              {items.length > 1 && (
                <>
                  <button
                    type="button"
                    onClick={() =>
                      setLightboxIdx((prev) =>
                        prev === null ? 0 : (prev - 1 + items.length) % items.length
                      )
                    }
                    aria-label="Foto sebelumnya"
                    className="absolute left-3 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-white/90 text-[#16163f] hover:bg-[#058fd3] hover:text-white shadow-lg flex items-center justify-center transition"
                  >
                    <ChevronLeft className="w-5 h-5" />
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      setLightboxIdx((prev) =>
                        prev === null ? 0 : (prev + 1) % items.length
                      )
                    }
                    aria-label="Foto berikutnya"
                    className="absolute right-3 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-white/90 text-[#16163f] hover:bg-[#058fd3] hover:text-white shadow-lg flex items-center justify-center transition"
                  >
                    <ChevronRight className="w-5 h-5" />
                  </button>
                </>
              )}
            </div>

            <div className="p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-2 bg-white border-t border-slate-100">
              <div className="space-y-0.5">
                <div className="flex items-center gap-2">
                  <span className="text-[11px] font-bold text-[#058fd3] bg-[#058fd3]/10 px-2.5 py-0.5 rounded-full">
                    {activeItem.album}
                  </span>
                  <span className="text-[11px] font-bold text-amber-700">
                    Tahun {activeItem.year}
                  </span>
                </div>
                <h3 className="font-bold text-[#16163f] text-sm sm:text-base">{activeItem.title}</h3>
              </div>
              <span className="text-xs font-semibold text-slate-500 tabular-nums">
                Foto {lightboxIdx + 1} dari {items.length}
              </span>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
