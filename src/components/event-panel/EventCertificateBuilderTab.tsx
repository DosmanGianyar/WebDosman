'use client';

import React, { useState } from 'react';
import {
  Award,
  Upload,
  Save,
  Eye,
  Plus,
  Trash2,
  Loader2,
  QrCode,
  Star,
} from 'lucide-react';
import {
  DEFAULT_CERTIFICATE_LAYOUT,
  type CertificateFieldPlacement,
  type CertificateLayoutConfig,
} from '@/lib/competitionEvents';
import { swalConfirm, swalError, swalToast } from '@/lib/swal';
import type {
  CertificateTemplateDTO,
  EventDetailDTO,
} from '@/components/event-panel/types';

const SAMPLE_VALUES: Record<CertificateFieldPlacement['key'], string> = {
  NO_SERTIFIKAT: '001/MACDOS-KIM/SMAN1GYR/2026',
  NAMA: 'I Putu Contoh Peserta',
  NISN: '0091234567',
  NAMA_TIM: 'Tim Garuda Dosman',
  ASAL_SEKOLAH: 'SMP Negeri 1 Gianyar',
  CABANG_LOMBA: 'Olimpiade Kimia',
  PREDIKAT: 'Juara I',
  TANGGAL: 'Gianyar, 24 Oktober 2026',
};

export default function EventCertificateBuilderTab({
  event,
  templates,
  onTemplatesChange,
  onEventUpdated,
}: {
  event: EventDetailDTO;
  templates: CertificateTemplateDTO[];
  onTemplatesChange: (next: CertificateTemplateDTO[]) => void;
  onEventUpdated: (next: EventDetailDTO) => void;
}) {
  const [activeId, setActiveId] = useState<number>(templates[0]?.id || 0);
  const current = templates.find((t) => t.id === activeId) || templates[0] || null;

  const [name, setName] = useState(current?.name || `Template Utama ${event.name}`);
  const [targetType, setTargetType] = useState<'all' | 'peserta' | 'juara'>(
    current?.targetType || 'all'
  );
  const [orientation, setOrientation] = useState<'landscape' | 'portrait'>(
    current?.orientation || 'landscape'
  );
  const [backgroundUrl, setBackgroundUrl] = useState(current?.backgroundUrl || '');
  const [numberPrefix, setNumberPrefix] = useState(
    current?.numberPrefix || event.slug.toUpperCase()
  );
  const [issueDateText, setIssueDateText] = useState(current?.issueDateText || '');
  const [isDefault, setIsDefault] = useState(current?.isDefault ?? true);
  const [layout, setLayout] = useState<CertificateLayoutConfig>(
    current?.layout || DEFAULT_CERTIFICATE_LAYOUT
  );

  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [previewing, setPreviewing] = useState(false);

  const selectTemplate = (t: CertificateTemplateDTO) => {
    setActiveId(t.id);
    setName(t.name);
    setTargetType(t.targetType);
    setOrientation(t.orientation);
    setBackgroundUrl(t.backgroundUrl);
    setNumberPrefix(t.numberPrefix);
    setIssueDateText(t.issueDateText);
    setIsDefault(t.isDefault);
    setLayout(t.layout);
  };

  const reloadTemplates = async (preferId?: number) => {
    const res = await fetch(`/api/event-panel/${event.slug}/certificates`, { cache: 'no-store' });
    const data = await res.json();
    if (res.ok && Array.isArray(data.templates)) {
      onTemplatesChange(data.templates);
      const target =
        data.templates.find((x: CertificateTemplateDTO) => x.id === preferId) ||
        data.templates[0];
      if (target) selectTemplate(target);
    }
  };

  const handleCreateTemplate = async () => {
    try {
      const res = await fetch(`/api/event-panel/${event.slug}/certificates`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: `Template Sertifikat ${templates.length + 1}`,
          targetType: 'juara',
          orientation: 'landscape',
          numberPrefix: event.slug.toUpperCase().slice(0, 12),
          layout: DEFAULT_CERTIFICATE_LAYOUT,
          isDefault: templates.length === 0,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Gagal membuat template');
      swalToast('Template baru dibuat');
      await reloadTemplates(data.template.id);
    } catch (err) {
      swalError(err instanceof Error ? err.message : 'Gagal membuat template');
    }
  };

  const handleUploadBg = async (file: File) => {
    setUploading(true);
    try {
      const fd = new FormData();
      fd.append('file', file);
      fd.append('category', 'certificates');
      const res = await fetch(`/api/event-panel/${event.slug}/upload`, {
        method: 'POST',
        body: fd,
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Gagal mengunggah gambar latar');
      setBackgroundUrl(data.url);
      swalToast('Desain latar sertifikat berhasil diunggah');
    } catch (err) {
      swalError(err instanceof Error ? err.message : 'Gagal unggah');
    } finally {
      setUploading(false);
    }
  };

  const handleSave = async () => {
    if (!current) {
      await handleCreateTemplate();
      return;
    }
    setSaving(true);
    try {
      const res = await fetch(`/api/event-panel/${event.slug}/certificates/${current.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name,
          targetType,
          orientation,
          backgroundUrl,
          numberPrefix,
          issueDateText,
          isDefault,
          layout,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Gagal menyimpan template');
      swalToast('Template sertifikat disimpan');
      await reloadTemplates(current.id);
    } catch (err) {
      swalError(err instanceof Error ? err.message : 'Gagal menyimpan template');
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteTemplate = async () => {
    if (!current) return;
    const ok = await swalConfirm({
      title: `Hapus template "${current.name}"?`,
      variant: 'danger',
      confirmText: 'Ya, Hapus',
    });
    if (!ok) return;
    try {
      const res = await fetch(`/api/event-panel/${event.slug}/certificates/${current.id}`, {
        method: 'DELETE',
      });
      if (!res.ok) throw new Error('Gagal menghapus template');
      swalToast('Template dihapus');
      await reloadTemplates();
    } catch (err) {
      swalError(err instanceof Error ? err.message : 'Gagal menghapus');
    }
  };

  const handlePreviewPdf = async () => {
    setPreviewing(true);
    try {
      const res = await fetch(`/api/event-panel/${event.slug}/certificates/preview`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          backgroundUrl,
          orientation,
          numberPrefix,
          issueDateText,
          layout,
        }),
      });
      if (!res.ok) throw new Error('Gagal membuat preview PDF');
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      window.open(url, '_blank');
    } catch (err) {
      swalError(err instanceof Error ? err.message : 'Gagal preview PDF');
    } finally {
      setPreviewing(false);
    }
  };

  const handleToggleDownloadEnabled = async (nextVal: boolean) => {
    try {
      const res = await fetch(`/api/event-panel/${event.slug}/settings`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ certificateDownloadEnabled: nextVal }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Gagal mengubah saklar unduh');
      onEventUpdated(data.event);
      swalToast(
        nextVal
          ? 'Peserta kini dapat mengunduh E-Sertifikat via NISN'
          : 'Unduh E-Sertifikat mandiri ditutup'
      );
    } catch (err) {
      swalError(err instanceof Error ? err.message : 'Gagal menyimpan');
    }
  };

  const updateField = (idx: number, patch: Partial<CertificateFieldPlacement>) => {
    setLayout((prev) => ({
      ...prev,
      fields: prev.fields.map((f, i) => (i === idx ? { ...f, ...patch } : f)),
    }));
  };

  return (
    <div className="space-y-6">
      {/* Saklar Distribusi & Pilih Template */}
      <div className="rounded-2xl bg-white border border-slate-200 p-4 flex flex-wrap items-center justify-between gap-3 shadow-sm">
        <div className="flex flex-wrap items-center gap-2">
          {templates.map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => selectTemplate(t)}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold border transition ${
                current?.id === t.id
                  ? 'bg-brand-night text-white border-brand-night'
                  : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
              }`}
            >
              {t.isDefault && <Star className="w-3.5 h-3.5 text-brand-gold-light" />}
              {t.name}
            </button>
          ))}
          <button
            type="button"
            onClick={handleCreateTemplate}
            className="inline-flex items-center gap-1 px-3 py-2 rounded-xl border border-dashed border-slate-300 text-xs font-bold text-brand-blue hover:bg-sky-50"
          >
            <Plus className="w-3.5 h-3.5" /> Template Baru
          </button>
        </div>

        <label className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-sky-50 border border-sky-200 text-xs font-bold text-sky-950 cursor-pointer">
          <input
            type="checkbox"
            checked={event.certificateDownloadEnabled}
            onChange={(e) => handleToggleDownloadEnabled(e.target.checked)}
            className="rounded border-slate-300"
          />
          Izinkan Peserta Unduh E-Sertifikat via NISN
        </label>
      </div>

      {/* Editor Visual + Pengaturan Koordinat */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
        {/* Kolom Kiri: Live Visual Canvas Preview */}
        <div className="xl:col-span-7 space-y-4">
          <div className="rounded-2xl bg-white border border-slate-200 p-5 shadow-sm space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="font-bold text-sm text-slate-900 flex items-center gap-2">
                <Award className="w-4 h-4 text-brand-blue" /> Pratinjau Posisi Teks &amp; QR
                (A4 {orientation === 'landscape' ? 'Landscape' : 'Portrait'})
              </h3>
              <div className="flex items-center gap-2">
                <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-xs font-bold cursor-pointer">
                  {uploading ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <Upload className="w-3.5 h-3.5" />
                  )}
                  Unggah Background
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      if (f) handleUploadBg(f);
                    }}
                  />
                </label>
                <button
                  type="button"
                  onClick={handlePreviewPdf}
                  disabled={previewing}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-600 text-slate-950 text-xs font-bold disabled:opacity-60"
                >
                  {previewing ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <Eye className="w-3.5 h-3.5" />
                  )}
                  Test PDF Asli
                </button>
              </div>
            </div>

            {/* Kanvas Preview Rasio A4 */}
            <div
              className={`relative w-full rounded-xl overflow-hidden border-2 border-slate-300 bg-[#fdfcf7] shadow-inner select-none ${
                orientation === 'landscape' ? 'aspect-[297/210]' : 'aspect-[210/297] max-w-md mx-auto'
              }`}
            >
              {backgroundUrl ? (
                <img
                  src={backgroundUrl}
                  alt="Background Sertifikat"
                  className="absolute inset-0 w-full h-full object-fill pointer-events-none"
                />
              ) : (
                <div className="absolute inset-4 border-2 border-brand-night/70 rounded flex flex-col items-center pt-6 pointer-events-none">
                  <div className="text-xs sm:text-base font-serif font-bold text-brand-night tracking-wider">
                    SERTIFIKAT PENGHARGAAN
                  </div>
                  <div className="text-[10px] sm:text-xs font-bold text-amber-700 mt-0.5">
                    {event.name.toUpperCase()}
                  </div>
                </div>
              )}

              {/* Overlay Field Teks */}
              {layout.fields
                .filter((f) => f.enabled)
                .map((f) => {
                  let text = `${f.prefix || ''}${SAMPLE_VALUES[f.key]}`;
                  if (f.uppercase) text = text.toUpperCase();
                  const translateX =
                    f.align === 'center' ? '-50%' : f.align === 'right' ? '-100%' : '0%';
                  return (
                    <div
                      key={f.key}
                      style={{
                        left: `${f.xPct}%`,
                        top: `${f.yPct}%`,
                        transform: `translate(${translateX}, -50%)`,
                        color: f.color,
                        fontSize: `${Math.max(8, Math.round(f.fontSize * 0.55))}px`,
                        fontFamily: f.fontStyle.startsWith('serif') ? 'Georgia, serif' : 'inherit',
                        fontWeight: f.fontStyle.endsWith('bold') ? 700 : 400,
                      }}
                      className="absolute whitespace-nowrap px-1 border border-dashed border-sky-400/50 bg-white/30 rounded"
                    >
                      {text}
                    </div>
                  );
                })}

              {/* Overlay QR Code */}
              {layout.qr.enabled && (
                <div
                  style={{
                    left: `${layout.qr.xPct}%`,
                    top: `${layout.qr.yPct}%`,
                    transform: 'translate(-50%, -50%)',
                  }}
                  className="absolute bg-white border border-slate-300 rounded p-1.5 shadow-sm flex flex-col items-center"
                >
                  <QrCode className="w-7 h-7 sm:w-9 sm:h-9 text-slate-800" />
                  {layout.qr.showCaption && (
                    <span className="text-[7px] text-slate-600 leading-none mt-0.5">
                      Scan verifikasi
                    </span>
                  )}
                </div>
              )}
            </div>

            {/* Meta Template */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Nama Template</label>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs sm:text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Prefix Nomor Sertifikat
                </label>
                <input
                  type="text"
                  value={numberPrefix}
                  onChange={(e) => setNumberPrefix(e.target.value)}
                  placeholder="MACDOS"
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs sm:text-sm font-mono"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Teks Tanggal di Sertifikat
                </label>
                <input
                  type="text"
                  value={issueDateText}
                  onChange={(e) => setIssueDateText(e.target.value)}
                  placeholder="Gianyar, 24 Oktober 2026"
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs sm:text-sm"
                />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Orientasi</label>
                  <select
                    value={orientation}
                    onChange={(e) => setOrientation(e.target.value as 'landscape' | 'portrait')}
                    className="w-full rounded-xl border border-slate-300 px-2.5 py-2 text-xs bg-white"
                  >
                    <option value="landscape">Landscape</option>
                    <option value="portrait">Portrait</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Target</label>
                  <select
                    value={targetType}
                    onChange={(e) =>
                      setTargetType(e.target.value as 'all' | 'peserta' | 'juara')
                    }
                    className="w-full rounded-xl border border-slate-300 px-2.5 py-2 text-xs bg-white"
                  >
                    <option value="all">Semua</option>
                    <option value="peserta">Peserta</option>
                    <option value="juara">Juara</option>
                  </select>
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-100">
              <label className="inline-flex items-center gap-2 text-xs font-bold text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={isDefault}
                  onChange={(e) => setIsDefault(e.target.checked)}
                  className="rounded border-slate-300"
                />
                Jadikan Template Default
              </label>
              <div className="flex items-center gap-2">
                {templates.length > 1 && current && (
                  <button
                    type="button"
                    onClick={handleDeleteTemplate}
                    className="inline-flex items-center gap-1 px-3 py-2 rounded-xl border border-rose-200 text-rose-600 text-xs font-bold hover:bg-rose-50"
                  >
                    <Trash2 className="w-3.5 h-3.5" /> Hapus
                  </button>
                )}
                <button
                  type="button"
                  onClick={handleSave}
                  disabled={saving}
                  className="inline-flex items-center gap-1.5 px-5 py-2 rounded-xl bg-brand-blue hover:bg-brand-blue-dark text-white text-xs font-bold shadow disabled:opacity-60"
                >
                  {saving ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <Save className="w-4 h-4" />
                  )}
                  Simpan Template
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Kolom Kanan: Kontrol Posisi Per Field & QR */}
        <div className="xl:col-span-5 space-y-3 max-h-[820px] overflow-y-auto pr-1">
          {layout.fields.map((f, idx) => (
            <div
              key={f.key}
              className={`rounded-xl bg-white border p-3.5 space-y-2.5 ${
                f.enabled ? 'border-slate-200' : 'border-slate-100 opacity-65'
              }`}
            >
              <div className="flex items-center justify-between">
                <label className="inline-flex items-center gap-2 text-xs font-bold text-slate-900 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={f.enabled}
                    onChange={(e) => updateField(idx, { enabled: e.target.checked })}
                    className="rounded border-slate-300"
                  />
                  {f.label} <span className="font-mono text-[10px] text-slate-400">({f.key})</span>
                </label>
                <input
                  type="color"
                  value={f.color}
                  onChange={(e) => updateField(idx, { color: e.target.value })}
                  className="w-7 h-6 rounded border border-slate-200 cursor-pointer"
                />
              </div>

              {f.enabled && (
                <div className="grid grid-cols-3 gap-2 text-xs">
                  <div>
                    <span className="text-[10px] text-slate-500">X (%)</span>
                    <input
                      type="number"
                      min={0}
                      max={100}
                      value={f.xPct}
                      onChange={(e) => updateField(idx, { xPct: Number(e.target.value) })}
                      className="w-full rounded-lg border border-slate-300 px-2 py-1"
                    />
                  </div>
                  <div>
                    <span className="text-[10px] text-slate-500">Y (%)</span>
                    <input
                      type="number"
                      min={0}
                      max={100}
                      value={f.yPct}
                      onChange={(e) => updateField(idx, { yPct: Number(e.target.value) })}
                      className="w-full rounded-lg border border-slate-300 px-2 py-1"
                    />
                  </div>
                  <div>
                    <span className="text-[10px] text-slate-500">Font (pt)</span>
                    <input
                      type="number"
                      min={8}
                      max={64}
                      value={f.fontSize}
                      onChange={(e) => updateField(idx, { fontSize: Number(e.target.value) })}
                      className="w-full rounded-lg border border-slate-300 px-2 py-1"
                    />
                  </div>
                  <div>
                    <span className="text-[10px] text-slate-500">Gaya Font</span>
                    <select
                      value={f.fontStyle}
                      onChange={(e) =>
                        updateField(idx, {
                          fontStyle: e.target.value as CertificateFieldPlacement['fontStyle'],
                        })
                      }
                      className="w-full rounded-lg border border-slate-300 px-1.5 py-1 bg-white"
                    >
                      <option value="sans">Sans</option>
                      <option value="sans_bold">Sans Bold</option>
                      <option value="serif">Serif</option>
                      <option value="serif_bold">Serif Bold</option>
                    </select>
                  </div>
                  <div>
                    <span className="text-[10px] text-slate-500">Rata</span>
                    <select
                      value={f.align}
                      onChange={(e) =>
                        updateField(idx, {
                          align: e.target.value as 'left' | 'center' | 'right',
                        })
                      }
                      className="w-full rounded-lg border border-slate-300 px-1.5 py-1 bg-white"
                    >
                      <option value="left">Kiri</option>
                      <option value="center">Tengah</option>
                      <option value="right">Kanan</option>
                    </select>
                  </div>
                  <div>
                    <span className="text-[10px] text-slate-500">Awalan Teks</span>
                    <input
                      type="text"
                      value={f.prefix || ''}
                      onChange={(e) => updateField(idx, { prefix: e.target.value })}
                      placeholder="Opsional"
                      className="w-full rounded-lg border border-slate-300 px-2 py-1"
                    />
                  </div>
                </div>
              )}
            </div>
          ))}

          {/* Kontrol QR Code */}
          <div className="rounded-xl bg-white border border-slate-200 p-3.5 space-y-2.5">
            <label className="inline-flex items-center gap-2 text-xs font-bold text-slate-900 cursor-pointer">
              <input
                type="checkbox"
                checked={layout.qr.enabled}
                onChange={(e) =>
                  setLayout((p) => ({ ...p, qr: { ...p.qr, enabled: e.target.checked } }))
                }
                className="rounded border-slate-300"
              />
              <QrCode className="w-3.5 h-3.5 text-brand-blue" /> Tampilkan QR Code Verifikasi
            </label>
            {layout.qr.enabled && (
              <div className="grid grid-cols-3 gap-2 text-xs">
                <div>
                  <span className="text-[10px] text-slate-500">X (%)</span>
                  <input
                    type="number"
                    min={5}
                    max={95}
                    value={layout.qr.xPct}
                    onChange={(e) =>
                      setLayout((p) => ({ ...p, qr: { ...p.qr, xPct: Number(e.target.value) } }))
                    }
                    className="w-full rounded-lg border border-slate-300 px-2 py-1"
                  />
                </div>
                <div>
                  <span className="text-[10px] text-slate-500">Y (%)</span>
                  <input
                    type="number"
                    min={5}
                    max={95}
                    value={layout.qr.yPct}
                    onChange={(e) =>
                      setLayout((p) => ({ ...p, qr: { ...p.qr, yPct: Number(e.target.value) } }))
                    }
                    className="w-full rounded-lg border border-slate-300 px-2 py-1"
                  />
                </div>
                <div>
                  <span className="text-[10px] text-slate-500">Ukuran (mm)</span>
                  <input
                    type="number"
                    min={12}
                    max={45}
                    value={layout.qr.sizeMm}
                    onChange={(e) =>
                      setLayout((p) => ({ ...p, qr: { ...p.qr, sizeMm: Number(e.target.value) } }))
                    }
                    className="w-full rounded-lg border border-slate-300 px-2 py-1"
                  />
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
