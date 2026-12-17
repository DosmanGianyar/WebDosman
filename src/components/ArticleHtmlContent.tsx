'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Images,
  Pause,
  Play,
  X,
  ZoomIn,
} from 'lucide-react';
import { splitHtmlWithSlideshows, type SlideshowConfig } from '@/lib/slideshow';
import { sanitizeRichHtml } from '@/lib/htmlSanitizer';

export function ArticleSlideshow({ config }: { config: SlideshowConfig }) {
  const { slides, autoplay, interval } = config;
  const [activeIdx, setActiveIdx] = useState(0);
  const [playing, setPlaying] = useState(autoplay);
  const [hovered, setHovered] = useState(false);
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const touchStartX = useRef<number | null>(null);

  const safeIdx = slides.length > 0 ? activeIdx % slides.length : 0;
  const current = slides[safeIdx];

  useEffect(() => {
    setPlaying(autoplay);
  }, [autoplay]);

  useEffect(() => {
    if (!playing || hovered || lightboxOpen || slides.length <= 1) return;
    const timer = window.setInterval(() => {
      setActiveIdx((prev) => (prev + 1) % slides.length);
    }, interval);
    return () => window.clearInterval(timer);
  }, [playing, hovered, lightboxOpen, slides.length, interval]);

  useEffect(() => {
    if (!lightboxOpen || slides.length === 0) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setLightboxOpen(false);
      } else if (e.key === 'ArrowLeft') {
        setActiveIdx((prev) => (prev - 1 + slides.length) % slides.length);
      } else if (e.key === 'ArrowRight') {
        setActiveIdx((prev) => (prev + 1) % slides.length);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [lightboxOpen, slides.length]);

  if (!current) return null;

  const goPrev = () => setActiveIdx((prev) => (prev - 1 + slides.length) % slides.length);
  const goNext = () => setActiveIdx((prev) => (prev + 1) % slides.length);

  return (
    <div
      className="my-5 rounded-2xl border border-slate-200 bg-white overflow-hidden shadow-sm"
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
    >
      {/* Stage */}
      <div
        className="relative bg-slate-950 flex items-center justify-center min-h-[260px] sm:min-h-[360px] max-h-[500px] overflow-hidden select-none"
        onTouchStart={(e) => {
          touchStartX.current = e.touches[0]?.clientX ?? null;
        }}
        onTouchEnd={(e) => {
          if (touchStartX.current === null || slides.length <= 1) return;
          const endX = e.changedTouches[0]?.clientX ?? touchStartX.current;
          const delta = endX - touchStartX.current;
          touchStartX.current = null;
          if (Math.abs(delta) >= 40) {
            if (delta > 0) goPrev();
            else goNext();
          }
        }}
      >
        {/* Ambient blurred background */}
        <img
          src={current.src}
          alt=""
          aria-hidden="true"
          className="absolute inset-0 w-full h-full object-cover blur-2xl scale-110 opacity-35 pointer-events-none"
        />

        {/* Active Slide */}
        <button
          type="button"
          onClick={() => setLightboxOpen(true)}
          className="relative z-10 w-full flex items-center justify-center p-2 sm:p-4 cursor-zoom-in focus:outline-none"
          title="Klik untuk memperbesar foto"
        >
          <img
            src={current.src}
            alt={current.caption || `Foto slide ${safeIdx + 1}`}
            className="max-h-[450px] max-w-full w-auto h-auto object-contain rounded-lg shadow-lg"
          />
        </button>

        {/* Top-left counter */}
        <div className="absolute top-3 left-3 z-20 inline-flex items-center gap-1.5 rounded-full bg-black/65 backdrop-blur-xs text-white px-3 py-1 text-xs font-bold">
          <Images className="w-3.5 h-3.5 text-sky-300" />
          <span>
            {safeIdx + 1} / {slides.length}
          </span>
        </div>

        {/* Top-right controls */}
        <div className="absolute top-3 right-3 z-20 flex items-center gap-1.5">
          {slides.length > 1 && (
            <button
              type="button"
              onClick={() => setPlaying((p) => !p)}
              aria-label={playing ? 'Jeda slideshow' : 'Putar slideshow'}
              title={playing ? 'Jeda slideshow' : 'Putar slideshow'}
              className="w-8 h-8 rounded-full bg-black/65 hover:bg-black/85 text-white flex items-center justify-center transition"
            >
              {playing ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
            </button>
          )}
          <button
            type="button"
            onClick={() => setLightboxOpen(true)}
            aria-label="Perbesar foto"
            title="Perbesar foto"
            className="w-8 h-8 rounded-full bg-black/65 hover:bg-black/85 text-white flex items-center justify-center transition"
          >
            <ZoomIn className="w-4 h-4" />
          </button>
        </div>

        {/* Prev / Next arrows */}
        {slides.length > 1 && (
          <>
            <button
              type="button"
              onClick={goPrev}
              aria-label="Slide sebelumnya"
              className="absolute left-3 top-1/2 -translate-y-1/2 z-20 w-10 h-10 rounded-full bg-white/90 hover:bg-[#058fd3] text-[#16163f] hover:text-white shadow-lg flex items-center justify-center transition"
            >
              <ChevronLeft className="w-5 h-5" />
            </button>
            <button
              type="button"
              onClick={goNext}
              aria-label="Slide berikutnya"
              className="absolute right-3 top-1/2 -translate-y-1/2 z-20 w-10 h-10 rounded-full bg-white/90 hover:bg-[#058fd3] text-[#16163f] hover:text-white shadow-lg flex items-center justify-center transition"
            >
              <ChevronRight className="w-5 h-5" />
            </button>
          </>
        )}
      </div>

      {/* Caption */}
      {current.caption && (
        <div className="px-4 py-2.5 bg-slate-50 border-t border-slate-200 text-xs sm:text-sm text-slate-700 font-medium text-center">
          {current.caption}
        </div>
      )}

      {/* Dots & Thumbnails */}
      {slides.length > 1 && (
        <div className="px-3 py-2.5 bg-white border-t border-slate-100 flex flex-col gap-2">
          <div className="flex items-center justify-center gap-1.5">
            {slides.map((_, idx) => (
              <button
                key={idx}
                type="button"
                onClick={() => setActiveIdx(idx)}
                aria-label={`Pilih slide ${idx + 1}`}
                className={`h-2 rounded-full transition-all ${
                  idx === safeIdx ? 'w-6 bg-[#058fd3]' : 'w-2 bg-slate-300 hover:bg-slate-400'
                }`}
              />
            ))}
          </div>

          <div className="flex items-center gap-2 overflow-x-auto pb-0.5">
            {slides.map((s, idx) => (
              <button
                key={`${s.src}-${idx}`}
                type="button"
                onClick={() => setActiveIdx(idx)}
                className={`relative shrink-0 w-16 h-12 rounded-lg overflow-hidden border-2 transition ${
                  idx === safeIdx
                    ? 'border-[#058fd3] ring-2 ring-[#058fd3]/25 opacity-100'
                    : 'border-slate-200 opacity-65 hover:opacity-100'
                }`}
              >
                <img
                  src={s.src}
                  alt={s.caption || `Thumbnail ${idx + 1}`}
                  className="w-full h-full object-cover"
                />
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Lightbox */}
      {lightboxOpen && (
        <div
          className="fixed inset-0 z-50 bg-[#061A2E]/90 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setLightboxOpen(false)}
        >
          <div
            className="relative max-w-5xl w-full bg-white rounded-2xl overflow-hidden shadow-2xl border border-slate-200"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setLightboxOpen(false)}
              className="absolute top-3.5 right-3.5 z-20 p-2 rounded-full bg-black/65 text-white hover:bg-red-600 transition-colors"
              aria-label="Tutup"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="relative bg-slate-950 flex items-center justify-center">
              <img
                src={current.src}
                alt={current.caption || `Foto slide ${safeIdx + 1}`}
                className="w-full max-h-[78vh] object-contain"
              />
              {slides.length > 1 && (
                <>
                  <button
                    type="button"
                    onClick={goPrev}
                    aria-label="Foto sebelumnya"
                    className="absolute left-3 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-white/90 text-[#16163f] hover:bg-[#058fd3] hover:text-white shadow-lg flex items-center justify-center transition"
                  >
                    <ChevronLeft className="w-5 h-5" />
                  </button>
                  <button
                    type="button"
                    onClick={goNext}
                    aria-label="Foto berikutnya"
                    className="absolute right-3 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-white/90 text-[#16163f] hover:bg-[#058fd3] hover:text-white shadow-lg flex items-center justify-center transition"
                  >
                    <ChevronRight className="w-5 h-5" />
                  </button>
                </>
              )}
            </div>

            <div className="px-5 py-3.5 flex items-center justify-between gap-4 bg-white border-t border-slate-200">
              <p className="text-sm font-semibold text-[#16163f] truncate">
                {current.caption || `Foto ${safeIdx + 1}`}
              </p>
              <span className="text-xs font-semibold text-slate-500 shrink-0">
                {safeIdx + 1} / {slides.length}
              </span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

interface ArticleHtmlContentProps {
  html: string;
  className?: string;
}

export default function ArticleHtmlContent({
  html,
  className = 'wp-content dosman-page-content',
}: ArticleHtmlContentProps) {
  const safeHtml = useMemo(() => sanitizeRichHtml(html), [html]);
  const segments = useMemo(() => splitHtmlWithSlideshows(safeHtml), [safeHtml]);
  const hasSlideshow = segments.some((seg) => seg.type === 'slideshow');

  if (!hasSlideshow) {
    return <div className={className} dangerouslySetInnerHTML={{ __html: safeHtml }} />;
  }

  return (
    <div className="space-y-4">
      {segments.map((seg, idx) =>
        seg.type === 'slideshow' ? (
          <ArticleSlideshow key={`slideshow-${idx}`} config={seg.config} />
        ) : (
          <div
            key={`html-${idx}`}
            className={className}
            dangerouslySetInnerHTML={{ __html: seg.html }}
          />
        )
      )}
    </div>
  );
}
