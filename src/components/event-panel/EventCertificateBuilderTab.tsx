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
  ShieldCheck,
  Palette,
  FileBadge,
  RotateCcw,
} from 'lucide-react';
import {
  DEFAULT_CERTIFICATE_LAYOUT,
  DEFAULT_PIAGAM_META,
  type CertificateFieldPlacement,
  type CertificateLayoutConfig,
  type CertificatePiagamMeta,
  type CertificateThemeAccent,
} from '@/lib/competitionEvents';
import { swalConfirm, swalError, swalToast } from '@/lib/swal';
import type {
  CertificateTemplateDTO,
  EventDetailDTO,
} from '@/components/event-panel/types';

const SAMPLE_VALUES: Record<CertificateFieldPlacement['key'], string> = {
  NO_SERTIFIKAT: 'B.10.800.1.12.8/2221/SMAN 1 GIANYAR/DIKPORA',
  NAMA: 'Kadek Siska Putri Rahmayani',
  NISN: '0091234567',
  NAMA_TIM: 'Tim Garuda Dosman',
  ASAL_SEKOLAH: 'SMP Negeri 1 Gianyar',
  CABANG_LOMBA: 'Lomba Debat Bahasa Indonesia',
  PREDIKAT: 'Peserta',
  TANGGAL: '27 April 2027',
};

const THEME_OPTIONS: Array<{
  id: CertificateThemeAccent;
  label: string;
  primaryHex: string;
  goldHex: string;
  bgHex: string;
}> = [
  {
    id: 'navy_gold',
    label: 'Royal Navy & Emas',
    primaryHex: '#0e2549',
    goldHex: '#bf8f2b',
    bgHex: '#fcfbf7',
  },
  {
    id: 'crimson_gold',
    label: 'Marun Bali & Emas',
    primaryHex: '#6e1424',
    goldHex: '#c2912e',
    bgHex: '#fdfbf8',
  },
  {
    id: 'emerald_gold',
    label: 'Zamrud & Emas',
    primaryHex: '#0d4233',
    goldHex: '#bf8f2b',
    bgHex: '#fbfdfb',
  },
];

function ensureFullLayout(raw?: CertificateLayoutConfig): CertificateLayoutConfig {
  if (!raw) return structuredClone(DEFAULT_CERTIFICATE_LAYOUT);
  return {
    fields: raw.fields || DEFAULT_CERTIFICATE_LAYOUT.fields,
    qr: raw.qr || DEFAULT_CERTIFICATE_LAYOUT.qr,
    meta: { ...DEFAULT_PIAGAM_META, ...(raw.meta || {}) },
  };
}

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

  const [name, setName] = useState(current?.name || `Piagam Penghargaan ${event.name}`);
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
  const [layout, setLayout] = useState<CertificateLayoutConfig>(() =>
    ensureFullLayout(current?.layout)
  );

  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [uploadingWatermark, setUploadingWatermark] = useState(false);
  const [previewing, setPreviewing] = useState(false);

  const meta = layout.meta || DEFAULT_PIAGAM_META;
  const activeTheme =
    THEME_OPTIONS.find((t) => t.id === meta.themeAccent) || THEME_OPTIONS[0];
  const isCustomBg = Boolean(backgroundUrl.trim());

  const updateMeta = (patch: Partial<CertificatePiagamMeta>) => {
    setLayout((prev) => ({
      ...prev,
      meta: { ...DEFAULT_PIAGAM_META, ...(prev.meta || {}), ...patch },
    }));
  };

  const selectTemplate = (t: CertificateTemplateDTO) => {
    setActiveId(t.id);
    setName(t.name);
    setTargetType(t.targetType);
    setOrientation(t.orientation);
    setBackgroundUrl(t.backgroundUrl);
    setNumberPrefix(t.numberPrefix);
    setIssueDateText(t.issueDateText);
    setIsDefault(t.isDefault);
    setLayout(ensureFullLayout(t.layout));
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
      const nextLayout: CertificateLayoutConfig = {
        ...structuredClone(DEFAULT_CERTIFICATE_LAYOUT),
        meta: {
          ...DEFAULT_PIAGAM_META,
          eventDisplayTitle: `${event.name.toUpperCase()} ${event.year}`,
          signerName: meta.signerName,
          signerNip: meta.signerNip,
          letterNumber: meta.letterNumber,
        },
      };
      const res = await fetch(`/api/event-panel/${event.slug}/certificates`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name:
            templates.length === 0
              ? `Piagam Penghargaan ${event.name}`
              : `Template Piagam ${templates.length + 1}`,
          targetType: templates.length === 0 ? 'all' : 'juara',
          orientation: 'landscape',
          numberPrefix: event.slug.toUpperCase().slice(0, 12),
          issueDateText,
          layout: nextLayout,
          isDefault: templates.length === 0,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Gagal membuat template');
      swalToast('Template piagam kegiatan berhasil dibuat');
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
      swalToast('Desain latar kustom berhasil diunggah');
    } catch (err) {
      swalError(err instanceof Error ? err.message : 'Gagal unggah');
    } finally {
      setUploading(false);
    }
  };

  const handleUploadWatermark = async (file: File) => {
    setUploadingWatermark(true);
    try {
      const fd = new FormData();
      fd.append('file', file);
      fd.append('category', 'certificates');
      const res = await fetch(`/api/event-panel/${event.slug}/upload`, {
        method: 'POST',
        body: fd,
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Gagal mengunggah logo watermark');
      updateMeta({ watermarkUrl: data.url, watermarkEnabled: true });
      swalToast('Logo watermark berhasil diunggah! Klik Simpan Template untuk menerapkan.');
    } catch (err) {
      swalError(err instanceof Error ? err.message : 'Gagal unggah logo watermark');
    } finally {
      setUploadingWatermark(false);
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
      swalToast('Template piagam kegiatan berhasil disimpan');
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
      icon: 'warning',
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

  const previewLetterNo = meta.letterNumber.trim()
    ? meta.letterNumber.trim()
    : `001/${(numberPrefix || event.slug.toUpperCase()).slice(0, 12)}/SMAN1GYR/${event.year}`;
  const previewEventTitle = (
    meta.eventDisplayTitle.trim() || `${event.name} ${event.year}`
  ).toUpperCase();
  const previewDate = issueDateText.trim() || SAMPLE_VALUES.TANGGAL;

  return (
    <div className="space-y-6">
      {/* Info isolasi template per kegiatan & Saklar Distribusi */}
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
            <Plus className="w-3.5 h-3.5" /> Tambah Template (mis. Khusus Juara)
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

      {/* Editor Visual + Pengaturan Piagam & TTE */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
        {/* Kolom Kiri: Live Visual Preview + Aksi Cepat */}
        <div className="xl:col-span-7 space-y-4">
          <div className="rounded-2xl bg-white border border-slate-200 p-5 shadow-sm space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="font-bold text-sm text-slate-900 flex items-center gap-2">
                  <Award className="w-4 h-4 text-brand-blue" /> Pratinjau Piagam Penghargaan
                  (A4 {orientation === 'landscape' ? 'Landscape' : 'Portrait'})
                </h3>
                <p className="text-[11px] text-slate-500 mt-0.5">
                  Template ini khusus milik kegiatan <strong>{event.name}</strong>. Nama peserta &amp;
                  asal sekolah terisi otomatis dari data pendaftaran.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                {isCustomBg && (
                  <button
                    type="button"
                    onClick={() => setBackgroundUrl('')}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-xs font-bold text-slate-700"
                    title="Kembali ke Desain Piagam Resmi DOSMAN (Kop SIMAK)"
                  >
                    <RotateCcw className="w-3.5 h-3.5" /> Pakai Desain Resmi
                  </button>
                )}
                <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-xs font-bold cursor-pointer">
                  {uploading ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <Upload className="w-3.5 h-3.5" />
                  )}
                  {isCustomBg ? 'Ganti BG Kustom' : 'Upload BG Kustom'}
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      if (f) handleUploadBg(f);
                      e.target.value = '';
                    }}
                  />
                </label>
                <button
                  type="button"
                  onClick={handlePreviewPdf}
                  disabled={previewing}
                  className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-600 text-slate-950 text-xs font-bold shadow-sm disabled:opacity-60"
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
            {!isCustomBg ? (
              <div
                style={{
                  backgroundColor: activeTheme.bgHex,
                  borderColor: activeTheme.primaryHex,
                }}
                className={`relative w-full rounded-xl overflow-hidden border-[8px] shadow-inner select-none ${
                  orientation === 'landscape'
                    ? 'aspect-[297/210]'
                    : 'aspect-[210/297] max-w-md mx-auto'
                }`}
              >
                {/* Bingkai Emas Dalam */}
                <div
                  style={{ borderColor: activeTheme.goldHex }}
                  className="absolute inset-1.5 border-2 pointer-events-none"
                />
                <div
                  style={{ borderColor: activeTheme.primaryHex }}
                  className="absolute inset-2.5 border opacity-45 pointer-events-none"
                />

                {/* Aksen Pita Sudut Kanan Atas & Kiri Bawah */}
                <div
                  aria-hidden="true"
                  style={{
                    background: `linear-gradient(225deg, ${activeTheme.primaryHex} 0%, ${activeTheme.primaryHex} 42%, ${activeTheme.goldHex} 42%, ${activeTheme.goldHex} 54%, ${activeTheme.primaryHex} 54%, ${activeTheme.primaryHex} 62%, transparent 62%)`,
                  }}
                  className="absolute top-0 right-0 w-14 h-14 sm:w-20 sm:h-20 pointer-events-none"
                />
                <div
                  aria-hidden="true"
                  style={{
                    background: `linear-gradient(45deg, ${activeTheme.primaryHex} 0%, ${activeTheme.primaryHex} 42%, ${activeTheme.goldHex} 42%, ${activeTheme.goldHex} 54%, ${activeTheme.primaryHex} 54%, ${activeTheme.primaryHex} 62%, transparent 62%)`,
                  }}
                  className="absolute bottom-0 left-0 w-14 h-14 sm:w-20 sm:h-20 pointer-events-none"
                />

                {/* Watermark Logo Tengah (Logo OSIS / Kegiatan / Sekolah) */}
                {meta.watermarkEnabled !== false && (
                  <img
                    src={meta.watermarkUrl || '/images/logo-dosman.webp'}
                    alt=""
                    aria-hidden="true"
                    style={{ opacity: meta.watermarkOpacity ?? 0.08 }}
                    className="absolute left-1/2 top-[52%] -translate-x-1/2 -translate-y-1/2 w-28 sm:w-36 max-h-[38%] object-contain pointer-events-none"
                  />
                )}

                {/* Konten Piagam Resmi */}
                <div className="relative h-full flex flex-col justify-between px-6 sm:px-9 py-3.5 sm:py-5 text-center">
                  {/* Kop SIMAK (Ukuran Besar & Tegas) */}
                  <div className="flex flex-col items-center">
                    {meta.showSchoolKop && (
                      <img
                        src="/images/kop-surat-sman1-gianyar.png"
                        alt="Kop Surat SMA Negeri 1 Gianyar"
                        className="w-[78%] h-auto object-contain mb-1.5 mix-blend-multiply"
                      />
                    )}
                    <div
                      style={{ color: activeTheme.primaryHex }}
                      className="font-serif font-extrabold text-sm sm:text-xl tracking-wide leading-tight"
                    >
                      {(meta.titleText || 'PIAGAM PENGHARGAAN').toUpperCase()}
                    </div>
                    <div className="text-[8px] sm:text-[10px] font-bold text-slate-700 mt-0.5 truncate max-w-[90%]">
                      {/^(no\.?|nomor)/i.test(previewLetterNo)
                        ? previewLetterNo
                        : `Nomor : ${previewLetterNo}`}
                    </div>
                  </div>

                  {/* Isi Tengah */}
                  <div className="space-y-0.5 sm:space-y-1 my-auto py-1">
                    <div className="font-serif italic text-[8px] sm:text-[10px] text-slate-600">
                      Diberikan dengan hormat kepada :
                    </div>
                    <div
                      style={{ color: activeTheme.primaryHex }}
                      className="font-serif font-extrabold text-sm sm:text-xl leading-tight"
                    >
                      {SAMPLE_VALUES.NAMA}
                    </div>
                    <div
                      style={{ backgroundColor: activeTheme.goldHex }}
                      className="h-[1px] w-32 sm:w-48 mx-auto"
                    />
                    <div className="text-[9px] sm:text-xs font-bold text-slate-800">
                      {SAMPLE_VALUES.ASAL_SEKOLAH}
                    </div>
                    <div className="font-serif italic text-[8px] sm:text-[10px] text-slate-600 pt-0.5">
                      Sebagai :
                    </div>
                    <div
                      style={{ color: activeTheme.goldHex }}
                      className="font-serif italic font-extrabold text-xs sm:text-base leading-tight"
                    >
                      {SAMPLE_VALUES.PREDIKAT}
                    </div>
                    <div className="flex items-center justify-center gap-2 py-0.5">
                      <span
                        style={{ backgroundColor: activeTheme.goldHex }}
                        className="h-[1px] w-14 sm:w-24"
                      />
                      <span
                        style={{ backgroundColor: activeTheme.goldHex }}
                        className="w-1.5 h-1.5 rotate-45 inline-block"
                      />
                      <span
                        style={{ backgroundColor: activeTheme.goldHex }}
                        className="h-[1px] w-14 sm:w-24"
                      />
                    </div>
                    <div
                      style={{ color: activeTheme.primaryHex }}
                      className="text-[9px] sm:text-xs font-extrabold tracking-wide uppercase"
                    >
                      {SAMPLE_VALUES.CABANG_LOMBA}
                    </div>
                    <div
                      style={{ color: activeTheme.goldHex }}
                      className="text-[8px] sm:text-[11px] font-extrabold tracking-wide uppercase"
                    >
                      {previewEventTitle}
                    </div>
                  </div>

                  {/* Baris Bawah: Kiri QR + Kanan TTE Kepsek */}
                  <div className="flex items-end justify-between gap-2 text-left pt-1 pl-6 sm:pl-9">
                    {layout.qr.enabled ? (
                      <div className="flex items-center gap-2 max-w-[46%]">
                        <div
                          style={{ borderColor: activeTheme.goldHex }}
                          className="bg-white border p-1 rounded shrink-0"
                        >
                          <QrCode className="w-7 h-7 sm:w-10 sm:h-10 text-slate-900" />
                        </div>
                        <div className="hidden sm:block text-[7px] leading-tight text-slate-600">
                          <div
                            style={{ color: activeTheme.primaryHex }}
                            className="font-extrabold uppercase"
                          >
                            Verifikasi Keaslian
                          </div>
                          <div>
                            Dokumen ditandatangani secara elektronik (TTE) melalui Portal Resmi
                            SMAN 1 Gianyar.
                          </div>
                        </div>
                      </div>
                    ) : (
                      <div />
                    )}

                    <div className="w-[48%] max-w-[235px] space-y-1">
                      <div className="text-[7px] sm:text-[8.5px] leading-tight text-slate-800">
                        <div>Dikeluarkan di : {meta.issuedPlace || 'Gianyar'}</div>
                        <div>Pada Tanggal : {previewDate}</div>
                        <div>Mengetahui,</div>
                      </div>
                      {meta.electronicSignEnabled ? (
                        <div
                          style={{ borderColor: activeTheme.primaryHex }}
                          className="bg-white border rounded-sm p-1.5 flex items-center gap-1.5 relative overflow-hidden"
                        >
                          <span
                            style={{ backgroundColor: activeTheme.goldHex }}
                            className="absolute left-0 top-0 bottom-0 w-1"
                          />
                          <img
                            src="/images/logo-pemprov-bali.png"
                            alt="Logo Pemprov Bali"
                            className="w-6 h-6 sm:w-8 sm:h-8 object-contain ml-1 shrink-0"
                          />
                          <div className="min-w-0 leading-tight">
                            <div className="text-[6px] sm:text-[7px] text-slate-600 underline truncate">
                              Ditandatangani secara elektronik oleh :
                            </div>
                            <div
                              style={{ color: activeTheme.primaryHex }}
                              className="text-[6.5px] sm:text-[7.5px] font-extrabold uppercase truncate"
                            >
                              {meta.signerTitle || 'KEPALA SEKOLAH'}
                            </div>
                            <div className="text-[7px] sm:text-[8.5px] font-bold text-slate-900 truncate mt-0.5">
                              {meta.signerName || '(Nama Kepala Sekolah)'}
                            </div>
                            <div className="text-[6.5px] sm:text-[7.5px] text-slate-600 truncate">
                              NIP. {meta.signerNip || '-'}
                            </div>
                          </div>
                        </div>
                      ) : (
                        <div className="pt-3 text-[7px] sm:text-[8.5px] leading-tight">
                          <div className="font-bold text-slate-900 underline">
                            {meta.signerName || '(Nama Kepala Sekolah)'}
                          </div>
                          <div className="text-slate-600">NIP. {meta.signerNip || '-'}</div>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            ) : (
              /* Preview Mode Background Kustom */
              <div
                className={`relative w-full rounded-xl overflow-hidden border-2 border-slate-300 bg-[#fdfcf7] shadow-inner select-none ${
                  orientation === 'landscape'
                    ? 'aspect-[297/210]'
                    : 'aspect-[210/297] max-w-md mx-auto'
                }`}
              >
                <img
                  src={backgroundUrl}
                  alt="Background Sertifikat"
                  className="absolute inset-0 w-full h-full object-fill pointer-events-none"
                />

                {layout.fields
                  .filter((f) => f.enabled)
                  .map((f) => {
                    const sampleVal =
                      f.key === 'NO_SERTIFIKAT'
                        ? previewLetterNo
                        : f.key === 'TANGGAL'
                          ? previewDate
                          : SAMPLE_VALUES[f.key];
                    let text = `${f.prefix || ''}${sampleVal}`;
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
            )}

            {/* Identitas Dasar Template & Simpan */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2 border-t border-slate-100">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Nama Template Kegiatan
                </label>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs sm:text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Orientasi</label>
                <select
                  value={orientation}
                  onChange={(e) => setOrientation(e.target.value as 'landscape' | 'portrait')}
                  className="w-full rounded-xl border border-slate-300 px-2.5 py-2 text-xs sm:text-sm bg-white"
                >
                  <option value="landscape">Landscape (A4 Mendatar)</option>
                  <option value="portrait">Portrait (A4 Tegak)</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Peruntukan</label>
                <select
                  value={targetType}
                  onChange={(e) =>
                    setTargetType(e.target.value as 'all' | 'peserta' | 'juara')
                  }
                  className="w-full rounded-xl border border-slate-300 px-2.5 py-2 text-xs sm:text-sm bg-white"
                >
                  <option value="all">Semua Peserta &amp; Juara</option>
                  <option value="peserta">Khusus Peserta</option>
                  <option value="juara">Khusus Juara</option>
                </select>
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
                Jadikan Template Default Kegiatan Ini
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
                  Simpan Template Piagam
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Kolom Kanan: Input Manual Admin (Nomor Surat, Tanggal, Kepsek, NIP, TTE) */}
        <div className="xl:col-span-5 space-y-4">
          {/* Card 1: Nomor Surat, Judul & Tanggal */}
          <div className="rounded-2xl bg-white border border-slate-200 p-5 shadow-sm space-y-3.5">
            <h4 className="font-bold text-sm text-slate-900 flex items-center gap-2 border-b border-slate-100 pb-2">
              <FileBadge className="w-4 h-4 text-brand-blue" /> Data Surat &amp; Piagam (Input
              Manual Admin)
            </h4>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Judul Piagam / Sertifikat
              </label>
              <input
                type="text"
                value={meta.titleText}
                onChange={(e) => updateMeta({ titleText: e.target.value })}
                placeholder="PIAGAM PENGHARGAAN atau SERTIFIKAT"
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs sm:text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Nomor Surat Resmi *
              </label>
              <input
                type="text"
                value={meta.letterNumber}
                onChange={(e) => updateMeta({ letterNumber: e.target.value })}
                placeholder="Contoh: B.10.800.1.12.8/2221/SMAN 1 GIANYAR/DIKPORA"
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs sm:text-sm font-mono"
              />
              <p className="text-[11px] text-slate-500 mt-1">
                Diisi manual sesuai nomor surat resmi sekolah. Kosongkan jika ingin nomor otomatis
                per peserta.
              </p>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Nama Kegiatan pada Piagam
              </label>
              <input
                type="text"
                value={meta.eventDisplayTitle}
                onChange={(e) => updateMeta({ eventDisplayTitle: e.target.value })}
                placeholder={`Contoh: MALINI ACADEMIC CHAMPIONSHIP DOSMAN ${event.year}`}
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs sm:text-sm"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Tempat Dikeluarkan
                </label>
                <input
                  type="text"
                  value={meta.issuedPlace}
                  onChange={(e) => updateMeta({ issuedPlace: e.target.value })}
                  placeholder="Gianyar"
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs sm:text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Tanggal Sertifikat (Manual)
                </label>
                <input
                  type="text"
                  value={issueDateText}
                  onChange={(e) => setIssueDateText(e.target.value)}
                  placeholder="Contoh: 27 April 2027"
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs sm:text-sm"
                />
              </div>
            </div>
          </div>

          {/* Card 2: Kepala Sekolah & Tanda Tangan Elektronik (TTE) */}
          <div className="rounded-2xl bg-white border border-slate-200 p-5 shadow-sm space-y-3.5">
            <h4 className="font-bold text-sm text-slate-900 flex items-center gap-2 border-b border-slate-100 pb-2">
              <ShieldCheck className="w-4 h-4 text-emerald-600" /> Pengesahan &amp; TTE Kepala
              Sekolah
            </h4>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Nama Kepala Sekolah (Manual)
              </label>
              <input
                type="text"
                value={meta.signerName}
                onChange={(e) => updateMeta({ signerName: e.target.value })}
                placeholder="Contoh: I Wayan Sudra Astra, S.Pd., M.Pd."
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs sm:text-sm"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  NIP Kepala Sekolah (Manual)
                </label>
                <input
                  type="text"
                  value={meta.signerNip}
                  onChange={(e) => updateMeta({ signerNip: e.target.value })}
                  placeholder="19710415 199703 1 007"
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs sm:text-sm font-mono"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Jabatan Penandatangan
                </label>
                <input
                  type="text"
                  value={meta.signerTitle}
                  onChange={(e) => updateMeta({ signerTitle: e.target.value })}
                  placeholder="KEPALA SEKOLAH"
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs sm:text-sm"
                />
              </div>
            </div>

            <div className="space-y-2 pt-1">
              <label className="flex items-center gap-2.5 text-xs font-bold text-slate-800 cursor-pointer">
                <input
                  type="checkbox"
                  checked={meta.electronicSignEnabled}
                  onChange={(e) => updateMeta({ electronicSignEnabled: e.target.checked })}
                  className="rounded border-slate-300"
                />
                Tampilkan Blok Tanda Tangan Elektronik (TTE) Kepala Sekolah
              </label>

              {!isCustomBg && (
                <label className="flex items-center gap-2.5 text-xs font-bold text-slate-800 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={meta.showSchoolKop}
                    onChange={(e) => updateMeta({ showSchoolKop: e.target.checked })}
                    className="rounded border-slate-300"
                  />
                  Tampilkan Kop Surat Resmi SIMAK (SMA Negeri 1 Gianyar)
                </label>
              )}

              <label className="flex items-center gap-2.5 text-xs font-bold text-slate-800 cursor-pointer">
                <input
                  type="checkbox"
                  checked={layout.qr.enabled}
                  onChange={(e) =>
                    setLayout((p) => ({ ...p, qr: { ...p.qr, enabled: e.target.checked } }))
                  }
                  className="rounded border-slate-300"
                />
                Tampilkan QR Code Verifikasi Keaslian Sertifikat
              </label>
            </div>
          </div>

          {/* Card 3: Tema Warna & Logo Watermark Tengah (jika tidak pakai BG Kustom) */}
          {!isCustomBg && (
            <div className="rounded-2xl bg-white border border-slate-200 p-5 shadow-sm space-y-4">
              <div className="space-y-3">
                <h4 className="font-bold text-sm text-slate-900 flex items-center gap-2">
                  <Palette className="w-4 h-4 text-brand-gold-dark" /> Tema Warna &amp; Watermark
                  Piagam
                </h4>
                <div className="grid grid-cols-3 gap-2">
                  {THEME_OPTIONS.map((opt) => {
                    const selected = meta.themeAccent === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => updateMeta({ themeAccent: opt.id })}
                        className={`rounded-xl border-2 p-2.5 text-left transition ${
                          selected
                            ? 'border-brand-blue bg-sky-50/70 shadow-sm'
                            : 'border-slate-200 hover:border-slate-300 bg-white'
                        }`}
                      >
                        <div className="flex items-center gap-1.5 mb-1.5">
                          <span
                            style={{ backgroundColor: opt.primaryHex }}
                            className="w-4 h-4 rounded-full border border-black/10"
                          />
                          <span
                            style={{ backgroundColor: opt.goldHex }}
                            className="w-4 h-4 rounded-full border border-black/10"
                          />
                        </div>
                        <div className="text-[11px] font-bold text-slate-800 leading-tight">
                          {opt.label}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Upload Logo Watermark Tengah (mis. Logo OSIS / MACDOS) */}
              <div className="rounded-xl bg-slate-50 border border-slate-200 p-3.5 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <label className="inline-flex items-center gap-2 text-xs font-bold text-slate-800 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={meta.watermarkEnabled !== false}
                      onChange={(e) => updateMeta({ watermarkEnabled: e.target.checked })}
                      className="rounded border-slate-300"
                    />
                    Logo Watermark Tengah (OSIS / Kegiatan)
                  </label>
                  {meta.watermarkUrl && (
                    <button
                      type="button"
                      onClick={() => updateMeta({ watermarkUrl: '' })}
                      className="text-[11px] font-bold text-slate-500 hover:text-rose-600 underline"
                    >
                      Reset ke Logo Sekolah
                    </button>
                  )}
                </div>

                <div className="flex items-center gap-3">
                  <div className="w-14 h-14 rounded-xl bg-white border border-slate-200 p-1.5 flex items-center justify-center shrink-0">
                    <img
                      src={meta.watermarkUrl || '/images/logo-dosman.webp'}
                      alt="Logo Watermark"
                      className="max-w-full max-h-full object-contain"
                    />
                  </div>
                  <div className="flex-1 space-y-1.5 min-w-0">
                    <div className="text-[11px] text-slate-600">
                      {meta.watermarkUrl
                        ? 'Menggunakan logo watermark kustom (mis. Logo OSIS / Kegiatan).'
                        : 'Saat ini memakai logo sekolah bawaan. Unggah PNG transparan (mis. Logo OSIS) untuk menggantinya.'}
                    </div>
                    <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white border border-slate-300 hover:border-brand-blue text-xs font-bold text-slate-800 cursor-pointer shadow-sm">
                      {uploadingWatermark ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      ) : (
                        <Upload className="w-3.5 h-3.5 text-brand-blue" />
                      )}
                      {meta.watermarkUrl ? 'Ganti Logo Watermark' : 'Upload Logo Watermark'}
                      <input
                        type="file"
                        accept="image/*"
                        className="hidden"
                        onChange={(e) => {
                          const f = e.target.files?.[0];
                          if (f) handleUploadWatermark(f);
                          e.target.value = '';
                        }}
                      />
                    </label>
                  </div>
                </div>

                {meta.watermarkEnabled !== false && (
                  <div className="flex items-center gap-2.5 pt-1">
                    <span className="text-[11px] font-semibold text-slate-600 whitespace-nowrap">
                      Kepekatan ({Math.round((meta.watermarkOpacity ?? 0.08) * 100)}%)
                    </span>
                    <input
                      type="range"
                      min={0.03}
                      max={0.25}
                      step={0.01}
                      value={meta.watermarkOpacity ?? 0.08}
                      onChange={(e) =>
                        updateMeta({ watermarkOpacity: Number(e.target.value) })
                      }
                      className="flex-1 accent-[#058fd3]"
                    />
                  </div>
                )}
              </div>

              <div className="rounded-xl bg-slate-50 border border-slate-200 p-3 text-[11px] text-slate-600">
                <strong>Data otomatis dari pendaftaran peserta:</strong> Nama Lengkap Peserta, Asal
                Sekolah, Nama Tim (jika beregu), Cabang Lomba, Predikat (Peserta/Juara), dan NISN
                pada verifikasi QR.
              </div>
            </div>
          )}

          {/* Card 4: Kontrol Koordinat Lanjutan (hanya muncul bila memakai Background Kustom) */}
          {isCustomBg && (
            <div className="rounded-2xl bg-white border border-slate-200 p-4 shadow-sm space-y-3 max-h-[520px] overflow-y-auto">
              <div className="text-xs font-bold text-slate-900 border-b border-slate-100 pb-2">
                Posisi Koordinat Teks &amp; QR (Mode Background Kustom)
              </div>
              {layout.fields.map((f, idx) => (
                <div
                  key={f.key}
                  className={`rounded-xl bg-slate-50/60 border p-3 space-y-2 ${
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
                      {f.label}{' '}
                      <span className="font-mono text-[10px] text-slate-400">({f.key})</span>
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
                          className="w-full rounded-lg border border-slate-300 px-2 py-1 bg-white"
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
                          className="w-full rounded-lg border border-slate-300 px-2 py-1 bg-white"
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
                          className="w-full rounded-lg border border-slate-300 px-2 py-1 bg-white"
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
                          className="w-full rounded-lg border border-slate-300 px-2 py-1 bg-white"
                        />
                      </div>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
