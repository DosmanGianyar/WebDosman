'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Check,
  Crop,
  FlipHorizontal,
  Loader2,
  RotateCcw,
  RotateCw,
  X,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';

export type CropAspectPreset = '16:9' | '4:3' | '1:1' | '3:4' | 'original';

interface ImageCropRotateModalProps {
  imageSrc: string;
  title?: string;
  subtitle?: string;
  defaultAspect?: CropAspectPreset;
  guideOverlay?: 'grid' | 'portrait';
  onClose: () => void;
  onApply: (editedFile: File) => Promise<void> | void;
}

const ASPECT_PRESETS: Array<{ id: CropAspectPreset; label: string }> = [
  { id: '16:9', label: '16:9 Cover' },
  { id: '4:3', label: '4:3 Galeri' },
  { id: '1:1', label: '1:1 Kotak' },
  { id: '3:4', label: '3:4 Potret' },
  { id: 'original', label: 'Asli (Tanpa Potong)' },
];

function computeViewport(
  aspect: CropAspectPreset,
  natW: number,
  natH: number,
  quarterTurns: number
): { viewW: number; viewH: number } {
  if (aspect === '16:9') return { viewW: 560, viewH: 315 };
  if (aspect === '4:3') return { viewW: 520, viewH: 390 };
  if (aspect === '1:1') return { viewW: 400, viewH: 400 };
  if (aspect === '3:4') return { viewW: 345, viewH: 460 };

  const swapped = quarterTurns % 180 !== 0;
  const rotW = Math.max(1, swapped ? natH : natW);
  const rotH = Math.max(1, swapped ? natW : natH);
  const fit = Math.min(560 / rotW, 400 / rotH);
  return {
    viewW: Math.max(200, Math.round(rotW * fit)),
    viewH: Math.max(200, Math.round(rotH * fit)),
  };
}

function computeBaseScale(
  aspect: CropAspectPreset,
  fineAngle: number,
  natW: number,
  natH: number,
  viewW: number,
  viewH: number,
  rad: number
): number {
  const boundW = Math.max(1, Math.abs(natW * Math.cos(rad)) + Math.abs(natH * Math.sin(rad)));
  const boundH = Math.max(1, Math.abs(natW * Math.sin(rad)) + Math.abs(natH * Math.cos(rad)));
  if (aspect === 'original' && fineAngle === 0) {
    return Math.min(viewW / boundW, viewH / boundH);
  }
  return Math.max(viewW / boundW, viewH / boundH);
}

/** Modal editor gambar interaktif: rotate 90°/halus, balik horizontal, zoom, geser, dan crop presisi. */
export default function ImageCropRotateModal({
  imageSrc,
  title = 'Rotate & Crop Gambar',
  subtitle = 'Putar, zoom in/out, geser posisi gambar dengan mouse/sentuhan, lalu simpan.',
  defaultAspect = '16:9',
  guideOverlay = 'grid',
  onClose,
  onApply,
}: ImageCropRotateModalProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const imgRef = useRef<HTMLImageElement | null>(null);
  const dragRef = useRef<{
    pointerId: number;
    startX: number;
    startY: number;
    origOffsetX: number;
    origOffsetY: number;
  } | null>(null);

  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [natSize, setNatSize] = useState<{ w: number; h: number }>({ w: 1200, h: 900 });

  const [aspect, setAspect] = useState<CropAspectPreset>(defaultAspect);
  const [quarterTurns, setQuarterTurns] = useState<number>(0);
  const [fineAngle, setFineAngle] = useState<number>(0);
  const [flipH, setFlipH] = useState<boolean>(false);
  const [zoom, setZoom] = useState<number>(1);
  const [offset, setOffset] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [applying, setApplying] = useState(false);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setLoadError('');
    imgRef.current = null;

    const el = new Image();
    const trimmed = String(imageSrc || '').trim();
    if (/^https?:\/\//i.test(trimmed)) {
      try {
        const parsed = new URL(trimmed);
        if (typeof window !== 'undefined' && parsed.origin !== window.location.origin) {
          el.crossOrigin = 'anonymous';
        }
      } catch {
        // ignore URL parse error
      }
    }

    el.onload = () => {
      if (!active) return;
      const w = el.naturalWidth || el.width;
      const h = el.naturalHeight || el.height;
      if (!w || !h) {
        setLoadError('Ukuran gambar tidak valid.');
        setLoading(false);
        return;
      }
      imgRef.current = el;
      setNatSize({ w, h });
      setLoading(false);
    };

    el.onerror = () => {
      if (!active) return;
      setLoadError(
        'Gagal memuat gambar. Jika gambar berasal dari URL luar, unduh lalu upload ulang dari perangkat Anda.'
      );
      setLoading(false);
    };

    el.src = trimmed;
    return () => {
      active = false;
    };
  }, [imageSrc]);

  const viewport = useMemo(
    () => computeViewport(aspect, natSize.w, natSize.h, quarterTurns),
    [aspect, natSize.w, natSize.h, quarterTurns]
  );

  const totalDeg = quarterTurns + fineAngle;
  const rad = (totalDeg * Math.PI) / 180;
  const baseScale = useMemo(
    () =>
      computeBaseScale(
        aspect,
        fineAngle,
        natSize.w,
        natSize.h,
        viewport.viewW,
        viewport.viewH,
        rad
      ),
    [aspect, fineAngle, natSize.w, natSize.h, viewport.viewW, viewport.viewH, rad]
  );

  // Render preview WYSIWYG di canvas
  useEffect(() => {
    const canvas = canvasRef.current;
    const img = imgRef.current;
    if (!canvas || !img || loading || loadError) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const { viewW, viewH } = viewport;
    ctx.clearRect(0, 0, viewW, viewH);
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(0, 0, viewW, viewH);

    ctx.save();
    ctx.translate(viewW / 2 + offset.x, viewH / 2 + offset.y);
    ctx.rotate(rad);
    ctx.scale(flipH ? -1 : 1, 1);
    const drawScale = baseScale * zoom;
    const drawW = natSize.w * drawScale;
    const drawH = natSize.h * drawScale;
    ctx.drawImage(img, -drawW / 2, -drawH / 2, drawW, drawH);
    ctx.restore();

    // Grid Rule-of-Thirds & panduan posisi wajah (khusus pas foto)
    ctx.save();
    ctx.strokeStyle =
      guideOverlay === 'portrait'
        ? 'rgba(255, 255, 255, 0.18)'
        : 'rgba(255, 255, 255, 0.28)';
    ctx.lineWidth = 1;
    for (const frac of [1 / 3, 2 / 3]) {
      const x = Math.round(viewW * frac) + 0.5;
      const y = Math.round(viewH * frac) + 0.5;
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, viewH);
      ctx.stroke();

      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(viewW, y);
      ctx.stroke();
    }

    if (guideOverlay === 'portrait') {
      const cx = viewW / 2;
      const headCy = viewH * 0.37;
      const headRx = Math.min(viewW, viewH) * 0.24;
      const headRy = Math.min(viewW, viewH) * 0.3;

      const drawPortraitGuide = (strokeStyle: string, lineWidth: number, dash: number[]) => {
        ctx.save();
        ctx.strokeStyle = strokeStyle;
        ctx.lineWidth = lineWidth;
        ctx.setLineDash(dash);

        // Panduan oval wajah
        ctx.beginPath();
        ctx.ellipse(cx, headCy, headRx, headRy, 0, 0, Math.PI * 2);
        ctx.stroke();

        // Panduan lengkung bahu
        ctx.beginPath();
        ctx.ellipse(cx, viewH * 0.99, viewW * 0.42, viewH * 0.28, 0, Math.PI * 1.12, Math.PI * 1.88);
        ctx.stroke();

        // Garis bantu tinggi mata (samping kiri & kanan)
        ctx.setLineDash([]);
        const eyeY = Math.round(headCy - headRy * 0.06) + 0.5;
        ctx.beginPath();
        ctx.moveTo(cx - headRx - 14, eyeY);
        ctx.lineTo(cx - headRx - 4, eyeY);
        ctx.moveTo(cx + headRx + 4, eyeY);
        ctx.lineTo(cx + headRx + 14, eyeY);
        ctx.stroke();
        ctx.restore();
      };

      // Bayangan tipis gelap + garis putih putus-putus agar jelas di latar terang maupun gelap
      drawPortraitGuide('rgba(15, 23, 42, 0.55)', 3, [6, 5]);
      drawPortraitGuide('rgba(255, 255, 255, 0.82)', 1.5, [6, 5]);
    }
    ctx.restore();
  }, [loading, loadError, viewport, natSize.w, natSize.h, offset, rad, flipH, baseScale, zoom, guideOverlay]);

  // Zoom via scroll mouse non-passive agar halaman di belakang tidak ikut bergulir
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      const delta = e.deltaY < 0 ? 0.1 : -0.1;
      setZoom((prev) => Math.min(3.5, Math.max(1, Number((prev + delta).toFixed(2)))));
    };
    canvas.addEventListener('wheel', onWheel, { passive: false });
    return () => canvas.removeEventListener('wheel', onWheel);
  }, [loading, loadError]);

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas || loading || loadError) return;
    canvas.setPointerCapture(e.pointerId);
    dragRef.current = {
      pointerId: e.pointerId,
      startX: e.clientX,
      startY: e.clientY,
      origOffsetX: offset.x,
      origOffsetY: offset.y,
    };
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const drag = dragRef.current;
    const canvas = canvasRef.current;
    if (!drag || !canvas || drag.pointerId !== e.pointerId) return;
    const rect = canvas.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    const scaleX = viewport.viewW / rect.width;
    const scaleY = viewport.viewH / rect.height;
    setOffset({
      x: drag.origOffsetX + (e.clientX - drag.startX) * scaleX,
      y: drag.origOffsetY + (e.clientY - drag.startY) * scaleY,
    });
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const drag = dragRef.current;
    const canvas = canvasRef.current;
    if (!drag || drag.pointerId !== e.pointerId) return;
    if (canvas && canvas.hasPointerCapture(e.pointerId)) {
      canvas.releasePointerCapture(e.pointerId);
    }
    dragRef.current = null;
  };

  const handleReset = () => {
    setAspect(defaultAspect);
    setQuarterTurns(0);
    setFineAngle(0);
    setFlipH(false);
    setZoom(1);
    setOffset({ x: 0, y: 0 });
  };

  const handleApply = async () => {
    const img = imgRef.current;
    if (!img || applying || loading || loadError) return;
    setApplying(true);
    setLoadError('');
    try {
      const { viewW, viewH } = viewport;
      const targetMax = Math.min(
        1600,
        Math.max(Math.max(viewW, viewH) * 2, Math.round(Math.max(natSize.w, natSize.h)))
      );
      const outScale = targetMax / Math.max(viewW, viewH);
      const outW = Math.max(1, Math.round(viewW * outScale));
      const outH = Math.max(1, Math.round(viewH * outScale));

      const outCanvas = document.createElement('canvas');
      outCanvas.width = outW;
      outCanvas.height = outH;
      const ctx = outCanvas.getContext('2d');
      if (!ctx) throw new Error('Canvas tidak tersedia di browser.');

      ctx.fillStyle = '#0f172a';
      ctx.fillRect(0, 0, outW, outH);

      ctx.save();
      ctx.translate(outW / 2 + offset.x * outScale, outH / 2 + offset.y * outScale);
      ctx.rotate(rad);
      ctx.scale(flipH ? -1 : 1, 1);
      const drawScale = baseScale * zoom * outScale;
      const drawW = natSize.w * drawScale;
      const drawH = natSize.h * drawScale;
      ctx.drawImage(img, -drawW / 2, -drawH / 2, drawW, drawH);
      ctx.restore();

      const toBlob = (type: string) =>
        new Promise<Blob | null>((resolve, reject) => {
          try {
            outCanvas.toBlob(resolve, type, 0.9);
          } catch (err) {
            reject(err);
          }
        });

      let blob = await toBlob('image/webp');
      let ext = 'webp';
      if (!blob || blob.type !== 'image/webp') {
        blob = await toBlob('image/jpeg');
        ext = 'jpg';
      }
      if (!blob) throw new Error('Gagal mengekspor hasil edit gambar.');

      const editedFile = new File([blob], `edited-${Date.now()}.${ext}`, {
        type: blob.type,
        lastModified: Date.now(),
      });
      await onApply(editedFile);
    } catch (err) {
      const isSecurity =
        err instanceof DOMException && err.name === 'SecurityError';
      setLoadError(
        isSecurity
          ? 'Gambar dari domain eksternal dibatasi browser (CORS). Unduh gambar lalu upload ulang dari perangkat Anda.'
          : err instanceof Error
            ? err.message
            : 'Gagal memproses hasil edit gambar.'
      );
    } finally {
      setApplying(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-[60] bg-slate-950/80 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4"
      onClick={() => !applying && onClose()}
    >
      <div
        role="dialog"
        aria-modal="true"
        className="w-full max-w-3xl max-h-[94vh] flex flex-col bg-white rounded-2xl shadow-2xl border border-slate-200 overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-4 sm:px-5 py-3.5 bg-[#16163f] text-white flex items-center justify-between gap-3">
          <div className="flex items-center gap-2 min-w-0">
            <Crop className="w-4 h-4 text-[#38bdf8] shrink-0" />
            <div className="min-w-0">
              <h3 className="text-sm font-bold truncate">{title}</h3>
              <p className="text-[11px] text-slate-300 truncate">{subtitle}</p>
            </div>
          </div>
          {!applying && (
            <button
              type="button"
              onClick={onClose}
              aria-label="Tutup editor gambar"
              className="p-1.5 rounded-lg text-slate-300 hover:text-white hover:bg-white/10 shrink-0"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-4">
          {/* Canvas Area */}
          <div className="rounded-xl bg-slate-900 border border-slate-800 p-3 flex items-center justify-center min-h-[260px]">
            {loading ? (
              <div className="flex flex-col items-center gap-2 text-slate-300 text-xs py-12">
                <Loader2 className="w-6 h-6 animate-spin text-[#38bdf8]" />
                <span>Memuat gambar...</span>
              </div>
            ) : loadError ? (
              <div className="max-w-md text-center space-y-2 py-8 px-4">
                <p className="text-xs font-medium text-rose-300">{loadError}</p>
              </div>
            ) : (
              <canvas
                ref={canvasRef}
                width={viewport.viewW}
                height={viewport.viewH}
                onPointerDown={handlePointerDown}
                onPointerMove={handlePointerMove}
                onPointerUp={handlePointerUp}
                onPointerCancel={handlePointerUp}
                className="max-w-full max-h-[44vh] w-auto h-auto rounded-lg border border-white/20 shadow-lg cursor-grab active:cursor-grabbing touch-none select-none"
              />
            )}
          </div>

          {/* Kontrol Toolbar */}
          <div className="space-y-3 rounded-xl border border-slate-200 bg-slate-50/70 p-3.5">
            {/* Baris 1: Rasio Crop */}
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-[11px] font-bold text-slate-600 mr-1">Rasio Crop:</span>
              {ASPECT_PRESETS.map((preset) => {
                const active = aspect === preset.id;
                return (
                  <button
                    key={preset.id}
                    type="button"
                    disabled={applying || loading}
                    onClick={() => {
                      setAspect(preset.id);
                      setOffset({ x: 0, y: 0 });
                    }}
                    className={`px-2.5 py-1 rounded-full text-[11px] font-bold border transition-colors disabled:opacity-50 ${
                      active
                        ? 'bg-[#058fd3] text-white border-[#058fd3]'
                        : 'bg-white text-slate-700 border-slate-200 hover:border-sky-300'
                    }`}
                  >
                    {preset.label}
                  </button>
                );
              })}
            </div>

            {/* Baris 2: Rotate & Flip */}
            <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-slate-200/80">
              <button
                type="button"
                disabled={applying || loading}
                onClick={() => {
                  setQuarterTurns((q) => (q + 270) % 360);
                  setOffset({ x: 0, y: 0 });
                }}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-white hover:bg-sky-50 border border-slate-200 text-xs font-semibold text-slate-700 disabled:opacity-50"
              >
                <RotateCcw className="w-3.5 h-3.5 text-[#058fd3]" />
                <span>Putar Kiri 90°</span>
              </button>

              <button
                type="button"
                disabled={applying || loading}
                onClick={() => {
                  setQuarterTurns((q) => (q + 90) % 360);
                  setOffset({ x: 0, y: 0 });
                }}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-white hover:bg-sky-50 border border-slate-200 text-xs font-semibold text-slate-700 disabled:opacity-50"
              >
                <RotateCw className="w-3.5 h-3.5 text-[#058fd3]" />
                <span>Putar Kanan 90°</span>
              </button>

              <button
                type="button"
                disabled={applying || loading}
                onClick={() => setFlipH((f) => !f)}
                className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border text-xs font-semibold disabled:opacity-50 ${
                  flipH
                    ? 'bg-sky-50 border-[#058fd3] text-[#015F91]'
                    : 'bg-white border-slate-200 text-slate-700 hover:bg-sky-50'
                }`}
              >
                <FlipHorizontal className="w-3.5 h-3.5" />
                <span>Balik</span>
              </button>

              <button
                type="button"
                disabled={applying || loading}
                onClick={handleReset}
                className="ml-auto px-2.5 py-1.5 rounded-lg text-xs font-semibold text-slate-500 hover:text-slate-800 hover:bg-slate-200/60 disabled:opacity-50"
              >
                Reset
              </button>
            </div>

            {/* Baris 3: Zoom & Putar Halus */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 border-t border-slate-200/80">
              <div className="flex items-center gap-2">
                <span className="text-[11px] font-semibold text-slate-600 w-16 shrink-0">
                  Zoom ({Math.round(zoom * 100)}%)
                </span>
                <button
                  type="button"
                  disabled={applying || loading || zoom <= 1}
                  onClick={() =>
                    setZoom((z) => Math.max(1, Number((z - 0.15).toFixed(2))))
                  }
                  aria-label="Perkecil"
                  className="p-1 rounded-md border border-slate-200 bg-white text-slate-700 hover:bg-slate-100 disabled:opacity-40"
                >
                  <ZoomOut className="w-3.5 h-3.5" />
                </button>
                <input
                  type="range"
                  min={1}
                  max={3.5}
                  step={0.05}
                  value={zoom}
                  disabled={applying || loading}
                  onChange={(e) => setZoom(Number(e.target.value))}
                  aria-label="Zoom gambar"
                  className="flex-1 accent-[#058fd3]"
                />
                <button
                  type="button"
                  disabled={applying || loading || zoom >= 3.5}
                  onClick={() =>
                    setZoom((z) => Math.min(3.5, Number((z + 0.15).toFixed(2))))
                  }
                  aria-label="Perbesar"
                  className="p-1 rounded-md border border-slate-200 bg-white text-slate-700 hover:bg-slate-100 disabled:opacity-40"
                >
                  <ZoomIn className="w-3.5 h-3.5" />
                </button>
              </div>

              <div className="flex items-center gap-2">
                <span className="text-[11px] font-semibold text-slate-600 w-24 shrink-0">
                  Putar Halus ({fineAngle > 0 ? `+${fineAngle}°` : `${fineAngle}°`})
                </span>
                <input
                  type="range"
                  min={-45}
                  max={45}
                  step={1}
                  value={fineAngle}
                  disabled={applying || loading}
                  onChange={(e) => setFineAngle(Number(e.target.value))}
                  aria-label="Putar halus"
                  className="flex-1 accent-[#058fd3]"
                />
              </div>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="px-4 sm:px-5 py-3.5 bg-slate-50 border-t border-slate-200 flex items-center justify-between gap-3">
          <span className="text-[11px] text-slate-500">
            Hasil disimpan otomatis sebagai WebP ringan ke server.
          </span>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              disabled={applying}
              onClick={onClose}
              className="px-4 py-2 rounded-lg border border-slate-300 bg-white text-xs font-semibold text-slate-700 hover:bg-slate-100 disabled:opacity-50"
            >
              Batal
            </button>
            <button
              type="button"
              disabled={applying || loading || Boolean(loadError)}
              onClick={() => void handleApply()}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#058fd3] hover:bg-[#16163f] text-white text-xs font-bold disabled:opacity-50"
            >
              {applying ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <Check className="w-3.5 h-3.5" />
              )}
              <span>{applying ? 'Memproses & Unggah...' : 'Terapkan & Simpan'}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
