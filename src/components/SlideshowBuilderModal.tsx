'use client';

import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Images,
  Link2,
  Loader2,
  Plus,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import {
  isSafeSlideUrl,
  normalizeInterval,
  type SlideshowConfig,
  type SlideshowSlide,
} from '@/lib/slideshow';

interface SlideshowBuilderModalProps {
  open: boolean;
  initialConfig?: SlideshowConfig | null;
  maxSlides?: number | null;
  onClose: () => void;
  onSave: (config: SlideshowConfig) => void;
  onUploadImage: (file: File) => Promise<string | null>;
}

export default function SlideshowBuilderModal({
  open,
  initialConfig,
  maxSlides = null,
  onClose,
  onSave,
  onUploadImage,
}: SlideshowBuilderModalProps) {
  const fileRef = useRef<HTMLInputElement | null>(null);
  const [slides, setSlides] = useState<SlideshowSlide[]>([]);
  const [autoplay, setAutoplay] = useState(true);
  const [intervalMs, setIntervalMs] = useState(4000);
  const [uploading, setUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState('');
  const [urlInput, setUrlInput] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    if (!open) return;
    setSlides(initialConfig?.slides ? initialConfig.slides.map((s) => ({ ...s })) : []);
    setAutoplay(initialConfig?.autoplay ?? true);
    setIntervalMs(normalizeInterval(initialConfig?.interval ?? 4000));
    setUrlInput('');
    setErrorMsg('');
    setUploading(false);
    setUploadProgress('');
  }, [open, initialConfig]);

  if (!open) return null;

  const remainingSlots = maxSlides != null ? maxSlides - slides.length : null;
  const quotaExceeded = maxSlides != null && slides.length > maxSlides;
  const quotaFull = remainingSlots !== null && remainingSlots <= 0;

  const handleFilesSelected = async (files: FileList | null) => {
    if (!files || files.length === 0) return;
    let list = Array.from(files);
    let partialWarning = '';

    if (maxSlides != null && remainingSlots !== null) {
      if (remainingSlots <= 0) {
        setErrorMsg(
          `Batas maksimal foto artikel tercapai (${maxSlides} foto tersedia untuk slideshow ini). Hapus foto lain terlebih dahulu.`
        );
        return;
      }
      if (list.length > remainingSlots) {
        list = list.slice(0, remainingSlots);
        partialWarning = `Hanya ${remainingSlots} foto pertama yang diunggah karena batas maksimal 10 foto per artikel (sisa kuota untuk slideshow ini: ${maxSlides} foto).`;
      }
    }

    setErrorMsg(partialWarning);
    setUploading(true);
    try {
      const added: SlideshowSlide[] = [];
      for (let i = 0; i < list.length; i++) {
        const f = list[i];
        setUploadProgress(`Mengunggah ${i + 1} / ${list.length} foto...`);
        const url = await onUploadImage(f);
        if (url && isSafeSlideUrl(url)) {
          added.push({ src: url });
        }
      }
      if (added.length > 0) {
        setSlides((prev) => [...prev, ...added]);
      } else if (!partialWarning) {
        setErrorMsg('Gagal mengunggah foto yang dipilih.');
      }
    } finally {
      setUploading(false);
      setUploadProgress('');
    }
  };

  const handleAddUrl = () => {
    const trimmed = urlInput.trim();
    if (!trimmed) return;
    if (maxSlides != null && slides.length >= maxSlides) {
      setErrorMsg(
        `Batas maksimal foto artikel tercapai (${maxSlides} foto tersedia untuk slideshow ini). Hapus foto lain terlebih dahulu.`
      );
      return;
    }
    if (!isSafeSlideUrl(trimmed)) {
      setErrorMsg('Alamat foto harus diawali https://, http://, atau /uploads/...');
      return;
    }
    setErrorMsg('');
    setSlides((prev) => [...prev, { src: trimmed }]);
    setUrlInput('');
  };

  const moveSlide = (index: number, delta: -1 | 1) => {
    const target = index + delta;
    if (target < 0 || target >= slides.length) return;
    setSlides((prev) => {
      const next = [...prev];
      const [item] = next.splice(index, 1);
      next.splice(target, 0, item);
      return next;
    });
  };

  const updateCaption = (index: number, caption: string) => {
    setSlides((prev) =>
      prev.map((item, idx) => (idx === index ? { ...item, caption } : item))
    );
  };

  const removeSlide = (index: number) => {
    setSlides((prev) => prev.filter((_, idx) => idx !== index));
  };

  const handleSave = () => {
    if (slides.length === 0) {
      setErrorMsg('Tambahkan minimal 1 foto untuk slideshow.');
      return;
    }
    const cleaned = slides
      .filter((s) => isSafeSlideUrl(s.src))
      .map((s) => {
        const cap = (s.caption || '').trim();
        return cap ? { src: s.src.trim(), caption: cap } : { src: s.src.trim() };
      });
    if (cleaned.length === 0) {
      setErrorMsg('Tidak ada URL foto valid.');
      return;
    }
    if (maxSlides != null && cleaned.length > maxSlides) {
      setErrorMsg(
        `Jumlah foto slideshow (${cleaned.length}) melebihi sisa batas foto artikel (${maxSlides} foto). Hapus ${cleaned.length - maxSlides} foto terlebih dahulu.`
      );
      return;
    }
    onSave({
      slides: cleaned,
      autoplay,
      interval: normalizeInterval(intervalMs),
    });
    onClose();
  };

  const isEditing = Boolean(initialConfig);

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-900/65 backdrop-blur-xs flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-3xl max-h-[90vh] flex flex-col rounded-2xl bg-white shadow-2xl border border-slate-200 overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between gap-3 bg-slate-50">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-[#058fd3]/15 text-[#058fd3] flex items-center justify-center">
              <Images className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-[#16163f]">
                {isEditing ? 'Edit Foto Slideshow' : 'Buat Foto Slideshow di Artikel'}
              </h3>
              <p className="text-xs text-slate-500">
                Pilih beberapa foto sekaligus, atur urutan &amp; keterangan tiap foto.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-200/70 transition"
            aria-label="Tutup modal"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="p-5 overflow-y-auto space-y-5 flex-1">
          {/* Upload & URL bar */}
          <div className="rounded-xl border border-dashed border-[#058fd3]/50 bg-[#F4F9FF] p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="text-xs font-bold text-[#16163f]">
                  Unggah Foto Slideshow (Bisa pilih banyak foto sekaligus)
                </p>
                <p className="text-[11px] text-slate-500 mt-0.5">
                  Format JPG, PNG, atau WebP &bull; Otomatis dikompres agar ringan dimuat.
                  {maxSlides != null && (
                    <span className={quotaFull ? ' font-semibold text-amber-700' : ' font-semibold text-[#015F91]'}>
                      {' '}
                      &bull; Sisa kuota untuk slideshow ini: {Math.max(0, remainingSlots ?? 0)} dari maks. {maxSlides} foto.
                    </span>
                  )}
                </p>
              </div>
              <button
                type="button"
                onClick={() => fileRef.current?.click()}
                disabled={uploading || quotaFull}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#058fd3] hover:bg-[#015F91] text-white text-xs font-bold shadow-xs transition disabled:opacity-60"
              >
                {uploading ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>{uploadProgress || 'Mengunggah...'}</span>
                  </>
                ) : (
                  <>
                    <Upload className="w-4 h-4" />
                    <span>Pilih Foto (Multi)</span>
                  </>
                )}
              </button>
              <input
                ref={fileRef}
                type="file"
                accept="image/*"
                multiple
                className="hidden"
                onChange={(e) => {
                  const files = e.target.files;
                  void handleFilesSelected(files);
                  e.target.value = '';
                }}
              />
            </div>

            <div className="flex items-center gap-2 pt-2 border-t border-sky-200/70">
              <Link2 className="w-4 h-4 text-slate-400 shrink-0" />
              <input
                type="text"
                value={urlInput}
                onChange={(e) => setUrlInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    handleAddUrl();
                  }
                }}
                placeholder="Atau tempel URL gambar (https://... atau /uploads/...)"
                className="flex-1 text-xs border border-slate-300 rounded-lg px-3 py-1.5 bg-white focus:outline-none focus:border-[#058fd3]"
              />
              <button
                type="button"
                onClick={handleAddUrl}
                disabled={quotaFull}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700 disabled:opacity-50"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Tambah URL</span>
              </button>
            </div>
          </div>

          {errorMsg && (
            <div className="rounded-xl bg-red-50 border border-red-200 px-3.5 py-2.5 text-xs font-semibold text-red-700">
              {errorMsg}
            </div>
          )}

          {/* Slide list */}
          {slides.length === 0 ? (
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-8 text-center text-xs text-slate-500">
              Belum ada foto di slideshow ini. Klik <strong>Pilih Foto (Multi)</strong> di atas untuk menambahkan beberapa foto sekaligus.
            </div>
          ) : (
            <div className="space-y-2.5">
              <div className="flex items-center justify-between text-xs">
                <span className={`font-bold ${quotaExceeded ? 'text-red-600' : 'text-[#16163f]'}`}>
                  {maxSlides != null
                    ? `Daftar Slide (${slides.length}/${maxSlides} Foto)`
                    : `Daftar Slide (${slides.length} Foto)`}
                </span>
                {slides.length === 1 && (
                  <span className="text-[11px] text-amber-700 bg-amber-50 border border-amber-200 px-2.5 py-0.5 rounded-full">
                    Tip: Tambahkan minimal 2 foto agar efek slideshow terlihat maksimal
                  </span>
                )}
              </div>

              <div className="space-y-2">
                {slides.map((slide, idx) => (
                  <div
                    key={`${slide.src}-${idx}`}
                    className="flex items-center gap-3 rounded-xl border border-slate-200 bg-white p-2.5 shadow-2xs"
                  >
                    <span className="w-7 h-7 rounded-lg bg-slate-100 text-slate-700 text-xs font-bold flex items-center justify-center shrink-0">
                      #{idx + 1}
                    </span>

                    <img
                      src={slide.src}
                      alt={slide.caption || `Slide ${idx + 1}`}
                      className="w-20 h-14 rounded-lg object-cover border border-slate-200 bg-slate-100 shrink-0"
                    />

                    <div className="flex-1 min-w-0 space-y-1">
                      <input
                        type="text"
                        value={slide.caption ?? ''}
                        onChange={(e) => updateCaption(idx, e.target.value)}
                        maxLength={200}
                        placeholder="Keterangan / caption foto (opsional)..."
                        className="w-full text-xs border border-slate-200 rounded-lg px-2.5 py-1.5 focus:outline-none focus:border-[#058fd3]"
                      />
                      <p className="text-[10.5px] text-slate-400 truncate">{slide.src}</p>
                    </div>

                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => moveSlide(idx, -1)}
                        disabled={idx === 0}
                        title="Geser ke atas"
                        className="p-1.5 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-100 disabled:opacity-30"
                      >
                        <ArrowUp className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => moveSlide(idx, 1)}
                        disabled={idx === slides.length - 1}
                        title="Geser ke bawah"
                        className="p-1.5 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-100 disabled:opacity-30"
                      >
                        <ArrowDown className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => removeSlide(idx)}
                        title="Hapus foto dari slide"
                        className="p-1.5 rounded-lg border border-red-200 bg-red-50 text-red-600 hover:bg-red-100"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Settings */}
          <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3.5 flex flex-wrap items-center justify-between gap-4">
            <label className="inline-flex items-center gap-2 text-xs font-semibold text-slate-700 cursor-pointer">
              <input
                type="checkbox"
                checked={autoplay}
                onChange={(e) => setAutoplay(e.target.checked)}
                className="rounded border-slate-300 text-[#058fd3] focus:ring-[#058fd3]"
              />
              <span>Putar Otomatis (Autoplay saat halaman dibuka)</span>
            </label>

            <div className="flex items-center gap-2">
              <span className="text-xs font-semibold text-slate-600">Kecepatan Slide:</span>
              <select
                value={intervalMs}
                onChange={(e) => setIntervalMs(Number(e.target.value))}
                disabled={!autoplay}
                className="text-xs border border-slate-300 rounded-lg px-2.5 py-1.5 bg-white disabled:opacity-50"
              >
                <option value={3000}>3 detik</option>
                <option value={4000}>4 detik</option>
                <option value={5000}>5 detik</option>
                <option value={7000}>7 detik</option>
              </select>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="px-5 py-3.5 border-t border-slate-200 bg-slate-50 flex items-center justify-end gap-2.5">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-xl border border-slate-300 bg-white hover:bg-slate-100 text-xs font-semibold text-slate-700"
          >
            Batal
          </button>
          <button
            type="button"
            onClick={handleSave}
            disabled={uploading || slides.length === 0 || quotaExceeded}
            className="px-5 py-2 rounded-xl bg-[#058fd3] hover:bg-[#015F91] text-white text-xs font-bold shadow-xs transition disabled:opacity-50"
          >
            {isEditing ? 'Simpan Perubahan Slideshow' : 'Sisipkan Slideshow ke Artikel'}
          </button>
        </div>
      </div>
    </div>
  );
}
