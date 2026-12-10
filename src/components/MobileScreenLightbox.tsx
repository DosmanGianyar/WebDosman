'use client';

import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { ChevronLeft, ChevronRight, X } from 'lucide-react';

export interface LightboxSlideItem {
  id: string;
  title: string;
  badge: string;
  badgeClass: string;
  image: string;
}

interface MobileScreenLightboxProps {
  slides: LightboxSlideItem[];
  activeIndex: number | null;
  onClose: () => void;
  onChangeIndex: (nextIndex: number) => void;
  maxWidthClass?: string;
}

export default function MobileScreenLightbox({
  slides,
  activeIndex,
  onClose,
  onChangeIndex,
  maxWidthClass = 'max-w-md',
}: MobileScreenLightboxProps) {
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  const isOpen = activeIndex !== null && slides[activeIndex] !== undefined;

  useEffect(() => {
    if (!isOpen || activeIndex === null) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      } else if (e.key === 'ArrowLeft') {
        onChangeIndex(activeIndex === 0 ? slides.length - 1 : activeIndex - 1);
      } else if (e.key === 'ArrowRight') {
        onChangeIndex((activeIndex + 1) % slides.length);
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [isOpen, activeIndex, slides.length, onClose, onChangeIndex]);

  if (!mounted || !isOpen || activeIndex === null) return null;

  const slide = slides[activeIndex];
  const goPrev = () => onChangeIndex(activeIndex === 0 ? slides.length - 1 : activeIndex - 1);
  const goNext = () => onChangeIndex((activeIndex + 1) % slides.length);

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`Pratinjau ${slide.title}`}
      className="fixed inset-0 z-[9999] bg-brand-ink/85 backdrop-blur-sm flex items-center justify-center p-4 sm:p-6 overflow-y-auto"
      onClick={onClose}
    >
      <div
        className={`relative w-full ${maxWidthClass} mx-auto my-auto bg-white rounded-3xl overflow-hidden shadow-2xl border border-slate-200`}
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          onClick={onClose}
          aria-label="Tutup pratinjau"
          className="absolute top-3 right-3 z-20 p-2 rounded-full bg-brand-night/85 text-white hover:bg-brand-red transition-colors shadow-md"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="relative bg-slate-100 px-12 py-5 flex items-center justify-center">
          <button
            type="button"
            onClick={goPrev}
            aria-label="Gambar sebelumnya"
            className="absolute left-3 top-1/2 -translate-y-1/2 z-10 p-2 rounded-full bg-white/95 border border-slate-200 text-brand-night hover:border-brand-blue hover:text-brand-blue transition-colors shadow-md"
          >
            <ChevronLeft className="w-5 h-5" />
          </button>

          <img
            src={slide.image}
            alt={slide.title}
            className="max-h-[72vh] w-auto mx-auto block rounded-2xl shadow-lg object-contain"
          />

          <button
            type="button"
            onClick={goNext}
            aria-label="Gambar berikutnya"
            className="absolute right-3 top-1/2 -translate-y-1/2 z-10 p-2 rounded-full bg-white/95 border border-slate-200 text-brand-night hover:border-brand-blue hover:text-brand-blue transition-colors shadow-md"
          >
            <ChevronRight className="w-5 h-5" />
          </button>
        </div>

        <div className="p-4 bg-white border-t border-slate-100 text-center space-y-1">
          <div className="flex items-center justify-center gap-2">
            <span
              className={`inline-block text-[10.5px] font-bold px-2.5 py-0.5 rounded-full border ${slide.badgeClass}`}
            >
              {slide.badge}
            </span>
            <span className="text-xs font-semibold text-slate-400">
              {activeIndex + 1} / {slides.length}
            </span>
          </div>
          <h4 className="font-bold text-brand-night text-sm sm:text-base">
            {slide.title}
          </h4>
        </div>
      </div>
    </div>,
    document.body
  );
}
