'use client';

import React, { useEffect, useRef, useState } from 'react';
import {
  Award,
  Upload,
  Save,
  Eye,
  Loader2,
  QrCode,
  ShieldCheck,
  Palette,
  FileBadge,
  RotateCcw,
  Trophy,
  Users,
} from 'lucide-react';
import {
  DEFAULT_CERTIFICATE_LAYOUT,
  DEFAULT_PIAGAM_META,
  type CertificateFieldPlacement,
  type CertificateLayoutConfig,
  type CertificatePiagamMeta,
  type CertificateThemeAccent,
} from '@/lib/competitionEvents';
import { swalError, swalToast } from '@/lib/swal';
import type {
  CertificateTemplateDTO,
  EventDetailDTO,
} from '@/components/event-panel/types';

const SAMPLE_BASE = {
  NO_SERTIFIKAT: 'B.10.800.1.12.8/2221/SMAN 1 GIANYAR/DIKPORA',
  NAMA: 'Kadek Siska Putri Rahmayani',
  NISN: '0091234567',
  NAMA_TIM: 'Tim Garuda Dosman',
  ASAL_SEKOLAH: 'SMP Negeri 1 Gianyar',
  CABANG_LOMBA: 'Lomba Debat Bahasa Indonesia',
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
    bgHex: '#fffefc',
  },
  {
    id: 'crimson_gold',
    label: 'Marun Bali & Emas',
    primaryHex: '#6e1424',
    goldHex: '#c2912e',
    bgHex: '#fffefc',
  },
  {
    id: 'emerald_gold',
    label: 'Zamrud & Emas',
    primaryHex: '#0d4233',
    goldHex: '#bf8f2b',
    bgHex: '#fcfffd',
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

function findTemplateForRole(
  templates: CertificateTemplateDTO[],
  role: 'peserta' | 'juara'
): CertificateTemplateDTO | null {
  if (role === 'juara') {
    return templates.find((t) => t.targetType === 'juara') || null;
  }
  return (
    templates.find((t) => t.targetType === 'peserta') ||
    templates.find((t) => t.isDefault && t.targetType !== 'juara') ||
    templates.find((t) => t.targetType !== 'juara') ||
    templates[0] ||
    null
  );
}

export default function EventCertificateBuilderTab({
  event,
  templates,
  initialRoleTab = 'peserta',
  onTemplatesChange,
  onEventUpdated,
}: {
  event: EventDetailDTO;
  templates: CertificateTemplateDTO[];
  initialRoleTab?: 'peserta' | 'juara';
  onTemplatesChange: (next: CertificateTemplateDTO[]) => void;
  onEventUpdated: (next: EventDetailDTO) => void;
}) {
  const [roleTab, setRoleTab] = useState<'peserta' | 'juara'>(initialRoleTab);
  const current = findTemplateForRole(templates, roleTab);

  const [name, setName] = useState(
    current?.name ||
      (roleTab === 'juara' ? `Piagam Juara ${event.name}` : `Sertifikat Peserta ${event.name}`)
  );
  const [orientation, setOrientation] = useState<'landscape' | 'portrait'>(
    current?.orientation || 'landscape'
  );
  const [backgroundUrl, setBackgroundUrl] = useState(current?.backgroundUrl || '');
  const [numberPrefix, setNumberPrefix] = useState(
    current?.numberPrefix || event.slug.toUpperCase()
  );
  const [issueDateText, setIssueDateText] = useState(current?.issueDateText || '');
  const [layout, setLayout] = useState<CertificateLayoutConfig>(() =>
    ensureFullLayout(current?.layout)
  );

  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [uploadingWatermark, setUploadingWatermark] = useState(false);
  const [previewing, setPreviewing] = useState(false);

  // ResizeObserver agar pratinjau A4 842x595 (1:1 PDF) selalu terskala presisi tanpa terpotong
  const previewWrapRef = useRef<HTMLDivElement | null>(null);
  const [previewWidth, setPreviewWidth] = useState<number>(640);

  useEffect(() => {
    const el = previewWrapRef.current;
    if (!el) return;
    const update = () => {
      const w = el.clientWidth;
      if (w > 0) setPreviewWidth(w);
    };
    update();
    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => ro.disconnect();
  }, [orientation]);

  useEffect(() => {
    setRoleTab(initialRoleTab);
  }, [initialRoleTab]);

  // Sinkronkan form saat berpindah tab Peserta <-> Juara
  useEffect(() => {
    const target = findTemplateForRole(templates, roleTab);
    if (target) {
      setName(target.name);
      setOrientation(target.orientation);
      setBackgroundUrl(target.backgroundUrl);
      setNumberPrefix(target.numberPrefix);
      setIssueDateText(target.issueDateText);
      setLayout(ensureFullLayout(target.layout));
    } else {
      const fallback = findTemplateForRole(templates, 'peserta');
      const baseLayout = ensureFullLayout(fallback?.layout);
      setName(
        roleTab === 'juara' ? `Piagam Juara ${event.name}` : `Sertifikat Peserta ${event.name}`
      );
      setOrientation(fallback?.orientation || 'landscape');
      setBackgroundUrl('');
      setNumberPrefix(fallback?.numberPrefix || event.slug.toUpperCase());
      setIssueDateText(fallback?.issueDateText || '');
      setLayout({
        ...baseLayout,
        meta: {
          ...baseLayout.meta,
          titleText: roleTab === 'juara' ? 'PIAGAM PENGHARGAAN' : 'SERTIFIKAT',
          themeAccent: roleTab === 'juara' ? 'emerald_gold' : 'navy_gold',
        },
      });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [roleTab, current?.id]);

  const meta = layout.meta || DEFAULT_PIAGAM_META;
  const effectiveWatermarkUrl =
    meta.watermarkUrl || event.logoUrl || '/images/logo-dosman.webp';
  const activeTheme =
    THEME_OPTIONS.find((t) => t.id === meta.themeAccent) || THEME_OPTIONS[0];
  const isCustomBg = Boolean(backgroundUrl.trim());
  const sampleAward = roleTab === 'juara' ? 'Juara I' : 'Peserta';

  const updateMeta = (patch: Partial<CertificatePiagamMeta>) => {
    setLayout((prev) => ({
      ...prev,
      meta: { ...DEFAULT_PIAGAM_META, ...(prev.meta || {}), ...patch },
    }));
  };

  const reloadTemplates = async () => {
    const res = await fetch(`/api/event-panel/${event.slug}/certificates`, { cache: 'no-store' });
    const data = await res.json();
    if (res.ok && Array.isArray(data.templates)) {
      onTemplatesChange(data.templates);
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
    setSaving(true);
    try {
      if (!current) {
        const res = await fetch(`/api/event-panel/${event.slug}/certificates`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            name,
            targetType: roleTab,
            orientation,
            backgroundUrl,
            numberPrefix,
            issueDateText,
            isDefault: roleTab === 'peserta',
            layout,
          }),
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || 'Gagal membuat template');
        swalToast(
          roleTab === 'juara'
            ? 'Template Piagam Juara berhasil disimpan'
            : 'Template Sertifikat Peserta berhasil disimpan'
        );
        await reloadTemplates();
        return;
      }

      const res = await fetch(`/api/event-panel/${event.slug}/certificates/${current.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name,
          targetType: roleTab,
          orientation,
          backgroundUrl,
          numberPrefix,
          issueDateText,
          isDefault: roleTab === 'peserta',
          layout,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Gagal menyimpan template');
      swalToast(
        roleTab === 'juara'
          ? 'Template Piagam Juara berhasil disimpan'
          : 'Template Sertifikat Peserta berhasil disimpan'
      );
      await reloadTemplates();
    } catch (err) {
      swalError(err instanceof Error ? err.message : 'Gagal menyimpan template');
    } finally {
      setSaving(false);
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
          sampleAward,
          targetType: roleTab,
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
  const previewDate = issueDateText.trim() || SAMPLE_BASE.TANGGAL;

  // Ukuran kanvas virtual 1:1 dengan PDF A4 (842x595 pt / 595x842 pt)
  const virtualW = orientation === 'landscape' ? 842 : 595;
  const virtualH = orientation === 'landscape' ? 595 : 842;
  const scaleFactor = Math.min(1, previewWidth / virtualW);
  const scaledHeight = Math.round(virtualH * scaleFactor);

  return (
    <div className="space-y-6">
      {/* Sub-Tab Template Peserta vs Template Juara + Saklar Distribusi */}
      <div className="rounded-2xl bg-white border border-slate-200 p-4 flex flex-wrap items-center justify-between gap-3 shadow-sm">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setRoleTab('peserta')}
            className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs sm:text-sm font-bold border transition ${
              roleTab === 'peserta'
                ? 'bg-brand-night text-white border-brand-night shadow-sm'
                : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
            }`}
          >
            <Users className="w-4 h-4" />
            Template Sertifikat Peserta
          </button>

          <button
            type="button"
            onClick={() => setRoleTab('juara')}
            className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs sm:text-sm font-bold border transition ${
              roleTab === 'juara'
                ? 'bg-amber-500 text-slate-950 border-amber-600 shadow-sm'
                : 'bg-amber-50/70 text-amber-900 border-amber-200 hover:bg-amber-100'
            }`}
          >
            <Trophy className="w-4 h-4" />
            Template Piagam Juara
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

      {/* Info Routing Otomatis Peserta vs Juara */}
      <div
        className={`rounded-xl px-4 py-3 text-xs border flex items-center gap-2.5 ${
          roleTab === 'juara'
            ? 'bg-amber-50 border-amber-200 text-amber-950'
            : 'bg-sky-50/80 border-sky-200 text-sky-950'
        }`}
      >
        {roleTab === 'juara' ? (
          <Trophy className="w-4 h-4 text-amber-600 shrink-0" />
        ) : (
          <Award className="w-4 h-4 text-brand-blue shrink-0" />
        )}
        <span>
          {roleTab === 'juara' ? (
            <>
              <strong>Mode Template Piagam Juara:</strong> Otomatis digunakan saat peserta yang
              ditetapkan sebagai <strong>Juara (Juara I, II, III, Harapan, dst.)</strong> pada tab{' '}
              <strong>Penetapan Juara</strong> mengunduh E-Sertifikat via NISN.
            </>
          ) : (
            <>
              <strong>Mode Template Sertifikat Peserta:</strong> Otomatis digunakan oleh seluruh
              peserta terverifikasi yang tidak masuk daftar juara. Anda dapat mengatur desain &amp;
              nomor surat secara terpisah untuk tab <strong>Template Piagam Juara</strong>.
            </>
          )}
        </span>
      </div>

      {/* Editor Visual + Pengaturan Piagam & TTE */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
        {/* Kolom Kiri: Live 1:1 Scaled Visual Preview */}
        <div className="xl:col-span-7 space-y-4">
          <div className="rounded-2xl bg-white border border-slate-200 p-5 shadow-sm space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="font-bold text-sm text-slate-900 flex items-center gap-2">
                  {roleTab === 'juara' ? (
                    <Trophy className="w-4 h-4 text-amber-600" />
                  ) : (
                    <Award className="w-4 h-4 text-brand-blue" />
                  )}
                  Pratinjau {roleTab === 'juara' ? 'Piagam Juara' : 'Sertifikat Peserta'} (A4{' '}
                  {orientation === 'landscape' ? 'Landscape' : 'Portrait'})
                </h3>
                <p className="text-[11px] text-slate-500 mt-0.5">
                  Skala 1:1 akurat sesuai tata letak PDF asli • Khusus kegiatan{' '}
                  <strong>{event.name}</strong>.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                {isCustomBg && (
                  <button
                    type="button"
                    onClick={() => setBackgroundUrl('')}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-xs font-bold text-slate-700"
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

            {/* Wrapper Terukur untuk Kanvas Virtual 842x595 (Tidak Pernah Terpotong!) */}
            <div
              ref={previewWrapRef}
              className={`w-full overflow-hidden rounded-xl border border-slate-200 bg-slate-100 shadow-inner ${
                orientation === 'portrait' ? 'max-w-[440px] mx-auto' : ''
              }`}
              style={{ height: `${scaledHeight}px` }}
            >
              {!isCustomBg ? (
                <div
                  style={{
                    width: `${virtualW}px`,
                    height: `${virtualH}px`,
                    transform: `scale(${scaleFactor})`,
                    transformOrigin: 'top left',
                    backgroundColor: activeTheme.bgHex,
                  }}
                  className="relative overflow-hidden select-none"
                >
                  {/* Bingkai Luar Solid (11px) */}
                  <div
                    style={{
                      top: '14px',
                      left: '14px',
                      right: '14px',
                      bottom: '14px',
                      borderColor: activeTheme.primaryHex,
                      borderWidth: '11px',
                    }}
                    className="absolute pointer-events-none"
                  />
                  {/* Garis Emas */}
                  <div
                    style={{
                      top: '22px',
                      left: '22px',
                      right: '22px',
                      bottom: '22px',
                      borderColor: activeTheme.goldHex,
                      borderWidth: '2px',
                    }}
                    className="absolute pointer-events-none"
                  />
                  {/* Garis Halus Dalam */}
                  <div
                    style={{
                      top: '34px',
                      left: '34px',
                      right: '34px',
                      bottom: '34px',
                      borderColor: activeTheme.primaryHex,
                      borderWidth: '1px',
                      opacity: 0.45,
                    }}
                    className="absolute pointer-events-none"
                  />

                  {/* Pita Sudut Kanan Atas & Kiri Bawah */}
                  <div
                    aria-hidden="true"
                    style={{
                      top: '14px',
                      right: '14px',
                      width: '92px',
                      height: '92px',
                      background: `linear-gradient(225deg, ${activeTheme.primaryHex} 0%, ${activeTheme.primaryHex} 45%, ${activeTheme.goldHex} 45%, ${activeTheme.goldHex} 56%, ${activeTheme.primaryHex} 56%, ${activeTheme.primaryHex} 66%, transparent 66%)`,
                    }}
                    className="absolute pointer-events-none"
                  />
                  <div
                    aria-hidden="true"
                    style={{
                      bottom: '14px',
                      left: '14px',
                      width: '92px',
                      height: '92px',
                      background: `linear-gradient(45deg, ${activeTheme.primaryHex} 0%, ${activeTheme.primaryHex} 45%, ${activeTheme.goldHex} 45%, ${activeTheme.goldHex} 56%, ${activeTheme.primaryHex} 56%, ${activeTheme.primaryHex} 66%, transparent 66%)`,
                    }}
                    className="absolute pointer-events-none"
                  />

                  {/* Sentuhan Khusus Piagam Juara: Aksen Sudut Kiri-Atas & Kanan-Bawah + Bingkai Emas Tambahan */}
                  {roleTab === 'juara' && (
                    <>
                      <div
                        aria-hidden="true"
                        style={{
                          top: '14px',
                          left: '14px',
                          width: '44px',
                          height: '44px',
                          background: `linear-gradient(135deg, ${activeTheme.primaryHex} 0%, ${activeTheme.primaryHex} 34%, ${activeTheme.goldHex} 34%, ${activeTheme.goldHex} 50%, transparent 50%)`,
                        }}
                        className="absolute pointer-events-none"
                      />
                      <div
                        aria-hidden="true"
                        style={{
                          bottom: '14px',
                          right: '14px',
                          width: '44px',
                          height: '44px',
                          background: `linear-gradient(315deg, ${activeTheme.primaryHex} 0%, ${activeTheme.primaryHex} 34%, ${activeTheme.goldHex} 34%, ${activeTheme.goldHex} 50%, transparent 50%)`,
                        }}
                        className="absolute pointer-events-none"
                      />
                      <div
                        aria-hidden="true"
                        style={{
                          top: '38px',
                          left: '38px',
                          right: '38px',
                          bottom: '38px',
                          borderColor: activeTheme.goldHex,
                          borderWidth: '1px',
                          opacity: 0.45,
                        }}
                        className="absolute pointer-events-none"
                      />
                    </>
                  )}

                  {/* Watermark Logo Tengah (Prioritas: Upload Watermark -> Logo Kegiatan -> Logo Sekolah) */}
                  {meta.watermarkEnabled !== false && (
                    <img
                      src={effectiveWatermarkUrl}
                      alt=""
                      aria-hidden="true"
                      style={{
                        opacity: meta.watermarkOpacity ?? 0.08,
                        width: orientation === 'landscape' ? '235px' : '210px',
                        height: orientation === 'landscape' ? '235px' : '210px',
                        left: '50%',
                        top: '56%',
                        transform: 'translate(-50%, -50%)',
                      }}
                      className="absolute object-contain pointer-events-none"
                    />
                  )}

                  {/* Kop Surat SIMAK + Konten Tengah */}
                  <div
                    style={{
                      paddingTop: '42px',
                      paddingLeft: '58px',
                      paddingRight: '58px',
                    }}
                    className="relative flex flex-col items-center text-center"
                  >
                    {meta.showSchoolKop && (
                      <img
                        src="/images/kop-surat-sman1-gianyar.png"
                        alt="Kop Surat SMA Negeri 1 Gianyar"
                        style={{
                          width: orientation === 'landscape' ? '585px' : '503px',
                          marginBottom: orientation === 'landscape' ? '14px' : '24px',
                        }}
                        className="h-auto object-contain mix-blend-multiply"
                      />
                    )}

                    {/* Judul Piagam + Garis Sayap Emas */}
                    <div className="flex items-center justify-center gap-3.5">
                      <span
                        style={{
                          backgroundColor: activeTheme.goldHex,
                          width: orientation === 'landscape' ? '52px' : '32px',
                          height: '1.5px',
                        }}
                      />
                      <div
                        style={{
                          color: activeTheme.primaryHex,
                          fontSize: orientation === 'landscape' ? '30px' : '27px',
                          lineHeight: 1.1,
                        }}
                        className="font-serif font-bold tracking-wide"
                      >
                        {(meta.titleText || 'PIAGAM PENGHARGAAN').toUpperCase()}
                      </div>
                      <span
                        style={{
                          backgroundColor: activeTheme.goldHex,
                          width: orientation === 'landscape' ? '52px' : '32px',
                          height: '1.5px',
                        }}
                      />
                    </div>

                    {/* Nomor Surat */}
                    <div
                      style={{
                        color: activeTheme.primaryHex,
                        fontSize: '13px',
                        marginTop: '6px',
                      }}
                      className="font-bold opacity-90"
                    >
                      {/^(no\.?|nomor)/i.test(previewLetterNo)
                        ? previewLetterNo
                        : `Nomor : ${previewLetterNo}`}
                    </div>

                    <div
                      style={{ fontSize: '13.5px', marginTop: '11px' }}
                      className="font-serif italic text-slate-600"
                    >
                      {roleTab === 'juara'
                        ? 'Diberikan dengan bangga atas prestasi gemilang kepada :'
                        : 'Diberikan dengan hormat kepada :'}
                    </div>

                    {/* Nama Peserta */}
                    <div
                      style={{
                        color: activeTheme.primaryHex,
                        fontSize: orientation === 'landscape' ? '35px' : '31px',
                        lineHeight: 1.12,
                        marginTop: '7px',
                      }}
                      className="font-serif font-bold"
                    >
                      {SAMPLE_BASE.NAMA}
                    </div>
                    <div
                      style={{
                        backgroundColor: activeTheme.goldHex,
                        width: '340px',
                        height: roleTab === 'juara' ? '1.8px' : '1.5px',
                        marginTop: '7px',
                      }}
                    />
                    {roleTab === 'juara' && (
                      <div
                        style={{
                          backgroundColor: activeTheme.goldHex,
                          width: '245px',
                          height: '0.8px',
                          opacity: 0.6,
                          marginTop: '3px',
                        }}
                      />
                    )}

                    {/* Asal Sekolah */}
                    <div
                      style={{ fontSize: '15.5px', marginTop: '10px' }}
                      className="font-bold text-slate-900"
                    >
                      {SAMPLE_BASE.ASAL_SEKOLAH}
                    </div>

                    <div
                      style={{ fontSize: '13px', marginTop: '9px' }}
                      className="font-serif italic text-slate-600"
                    >
                      {roleTab === 'juara' ? 'Atas Prestasinya Sebagai :' : 'Sebagai :'}
                    </div>

                    {/* Predikat (Peserta biasa vs Pita Prestasi Emas khusus Juara) */}
                    {roleTab === 'juara' ? (
                      <div
                        style={{
                          backgroundColor: '#fbf5e4',
                          borderColor: activeTheme.goldHex,
                          color: activeTheme.primaryHex,
                          marginTop: '9px',
                          padding: '5px 32px',
                        }}
                        className="inline-flex items-center gap-3.5 border-[1.5px] shadow-sm relative"
                      >
                        <span
                          style={{ backgroundColor: activeTheme.goldHex, width: '6px', height: '6px' }}
                          className="rotate-45 inline-block"
                        />
                        <span
                          style={{ fontSize: '25px', lineHeight: 1.15 }}
                          className="font-serif italic font-bold"
                        >
                          {sampleAward}
                        </span>
                        <span
                          style={{ backgroundColor: activeTheme.goldHex, width: '6px', height: '6px' }}
                          className="rotate-45 inline-block"
                        />
                      </div>
                    ) : (
                      <div
                        style={{
                          color: activeTheme.goldHex,
                          fontSize: '26px',
                          lineHeight: 1.15,
                          marginTop: '5px',
                        }}
                        className="font-serif italic font-bold"
                      >
                        {sampleAward}
                      </div>
                    )}

                    {/* Pemisah Permata Emas */}
                    <div
                      style={{ marginTop: '11px', marginBottom: '10px' }}
                      className="flex items-center justify-center gap-2.5"
                    >
                      <span
                        style={{ backgroundColor: activeTheme.goldHex, width: '150px', height: '1px' }}
                      />
                      <span
                        style={{ backgroundColor: activeTheme.goldHex, width: '7px', height: '7px' }}
                        className="rotate-45 inline-block"
                      />
                      <span
                        style={{ backgroundColor: activeTheme.goldHex, width: '150px', height: '1px' }}
                      />
                    </div>

                    {/* Cabang Lomba & Judul Kegiatan */}
                    <div
                      style={{ color: activeTheme.primaryHex, fontSize: '17px', lineHeight: 1.2 }}
                      className="font-extrabold tracking-wide uppercase"
                    >
                      {SAMPLE_BASE.CABANG_LOMBA}
                    </div>
                    <div
                      style={{
                        color: activeTheme.goldHex,
                        fontSize: '15px',
                        marginTop: '4px',
                        lineHeight: 1.2,
                      }}
                      className="font-extrabold tracking-wide uppercase"
                    >
                      {previewEventTitle}
                    </div>
                  </div>

                  {/* Baris Bawah Absolut (Persis Koordinat PDF: bottom 48px) */}
                  <div
                    style={{
                      position: 'absolute',
                      bottom: orientation === 'landscape' ? '48px' : '64px',
                      left: orientation === 'landscape' ? '92px' : '64px',
                      right: orientation === 'landscape' ? '58px' : '48px',
                    }}
                    className="flex items-end justify-between text-left"
                  >
                    {/* Kiri: QR Verifikasi */}
                    {layout.qr.enabled ? (
                      <div className="flex items-center gap-3.5" style={{ maxWidth: '355px' }}>
                        <div
                          style={{
                            borderColor: activeTheme.goldHex,
                            width: '66px',
                            height: '66px',
                          }}
                          className="bg-white border p-1 flex items-center justify-center shrink-0"
                        >
                          <QrCode className="w-14 h-14 text-slate-900" />
                        </div>
                        <div style={{ fontSize: '9.5px', lineHeight: 1.35 }} className="text-slate-600">
                          <div
                            style={{ color: activeTheme.primaryHex, fontSize: '10px' }}
                            className="font-extrabold uppercase mb-0.5"
                          >
                            Verifikasi Keaslian Dokumen
                          </div>
                          <div>
                            Dokumen ini telah ditandatangani secara elektronik (TTE) melalui Portal
                            Resmi SMA Negeri 1 Gianyar. Pindai QR Code untuk memeriksa keaslian
                            piagam.
                          </div>
                          <div
                            style={{ color: activeTheme.primaryHex, fontSize: '9px' }}
                            className="font-bold mt-1"
                          >
                            Kode: CRT-CONTOH123 | NISN: {SAMPLE_BASE.NISN}
                          </div>
                        </div>
                      </div>
                    ) : (
                      <div />
                    )}

                    {/* Medali Segel Kehormatan Emas-Zamrud di tengah-bawah (khusus Piagam Juara Landscape) */}
                    {roleTab === 'juara' && orientation === 'landscape' && (
                      <div
                        style={{
                          position: 'absolute',
                          left: '376px',
                          bottom: '6px',
                          transform: 'translateX(-50%)',
                        }}
                        className="flex flex-col items-center pointer-events-none"
                      >
                        <div
                          style={{
                            width: '50px',
                            height: '50px',
                            backgroundColor: activeTheme.primaryHex,
                            borderColor: activeTheme.goldHex,
                          }}
                          className="rounded-full border-[4px] shadow flex flex-col items-center justify-center text-center relative z-10"
                        >
                          <Trophy
                            style={{ color: '#f3dc97' }}
                            className="w-5 h-5"
                          />
                          <span
                            style={{ color: '#f3dc97', fontSize: '6px' }}
                            className="font-extrabold tracking-widest leading-none mt-0.5"
                          >
                            PRESTASI
                          </span>
                        </div>
                        <div className="flex -mt-2 gap-0.5">
                          <span
                            style={{ backgroundColor: activeTheme.primaryHex, width: '10px', height: '20px' }}
                            className="inline-block -rotate-12 rounded-b-sm"
                          />
                          <span
                            style={{ backgroundColor: activeTheme.goldHex, width: '10px', height: '20px' }}
                            className="inline-block rotate-12 rounded-b-sm"
                          />
                        </div>
                      </div>
                    )}

                    {/* Kanan: Tanggal + Blok TTE Kepala Sekolah */}
                    <div style={{ width: orientation === 'landscape' ? '262px' : '238px' }}>
                      <div
                        style={{ fontSize: '10.8px', lineHeight: 1.35, marginBottom: '6px' }}
                        className="text-slate-900 pl-1"
                      >
                        <div>Dikeluarkan di : {meta.issuedPlace || 'Gianyar'}</div>
                        <div>Pada Tanggal : {previewDate}</div>
                        <div>Mengetahui,</div>
                      </div>
                      {meta.electronicSignEnabled ? (
                        <div
                          style={{
                            borderColor: activeTheme.primaryHex,
                            height: '64px',
                          }}
                          className="bg-white border relative flex items-center pl-2.5 pr-2 gap-2.5 overflow-hidden"
                        >
                          <span
                            style={{ backgroundColor: activeTheme.goldHex, width: '4px' }}
                            className="absolute left-0 top-0 bottom-0"
                          />
                          <img
                            src="/images/logo-pemprov-bali.png"
                            alt="Logo Pemprov Bali"
                            style={{ width: '44px', height: '46px' }}
                            className="object-contain ml-1 shrink-0"
                          />
                          <div className="min-w-0 leading-tight">
                            <div
                              style={{ fontSize: '9.2px' }}
                              className="text-slate-600 underline truncate"
                            >
                              Ditandatangani secara elektronik oleh :
                            </div>
                            <div
                              style={{ color: activeTheme.primaryHex, fontSize: '10.2px' }}
                              className="font-extrabold uppercase truncate mt-0.5"
                            >
                              {meta.signerTitle || 'KEPALA SEKOLAH'}
                            </div>
                            <div
                              style={{ fontSize: '12px' }}
                              className="font-bold text-slate-950 truncate mt-1"
                            >
                              {meta.signerName || '(Nama Kepala Sekolah)'}
                            </div>
                            <div style={{ fontSize: '10px' }} className="text-slate-600 truncate">
                              NIP. {meta.signerNip || '-'}
                            </div>
                          </div>
                        </div>
                      ) : (
                        <div style={{ height: '64px' }} className="flex flex-col justify-between pl-1">
                          <div
                            style={{ color: activeTheme.primaryHex, fontSize: '10.5px' }}
                            className="font-bold"
                          >
                            {meta.signerTitle || 'KEPALA SEKOLAH'}
                          </div>
                          <div>
                            <div style={{ fontSize: '12px' }} className="font-bold text-slate-950 underline">
                              {meta.signerName || '(Nama Kepala Sekolah)'}
                            </div>
                            <div style={{ fontSize: '10px' }} className="text-slate-600">
                              NIP. {meta.signerNip || '-'}
                            </div>
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              ) : (
                /* Preview Mode Background Kustom (juga terskala 1:1) */
                <div
                  style={{
                    width: `${virtualW}px`,
                    height: `${virtualH}px`,
                    transform: `scale(${scaleFactor})`,
                    transformOrigin: 'top left',
                  }}
                  className="relative overflow-hidden bg-[#fdfcf7] select-none"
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
                            : f.key === 'PREDIKAT'
                              ? sampleAward
                              : SAMPLE_BASE[f.key];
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
                            fontSize: `${f.fontSize}px`,
                            fontFamily: f.fontStyle.startsWith('serif')
                              ? 'Georgia, serif'
                              : 'inherit',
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
                      className="absolute bg-white border border-slate-300 rounded p-2 shadow-sm flex flex-col items-center"
                    >
                      <QrCode className="w-16 h-16 text-slate-800" />
                      {layout.qr.showCaption && (
                        <span className="text-[10px] text-slate-600 leading-none mt-1">
                          Scan verifikasi
                        </span>
                      )}
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Identitas Dasar Template & Simpan */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 border-t border-slate-100">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Nama Template ({roleTab === 'juara' ? 'Juara' : 'Peserta'})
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
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-100">
              <div className="text-xs text-slate-500">
                Peruntukan otomatis:{' '}
                <strong className="text-slate-800">
                  {roleTab === 'juara' ? 'Khusus Juara / Pemenang' : 'Seluruh Peserta'}
                </strong>
              </div>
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
                Simpan {roleTab === 'juara' ? 'Template Juara' : 'Template Peserta'}
              </button>
            </div>
          </div>
        </div>

        {/* Kolom Kanan: Input Manual Admin (Nomor Surat, Tanggal, Kepsek, NIP, TTE, Watermark) */}
        <div className="xl:col-span-5 space-y-4">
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
                placeholder={roleTab === 'juara' ? 'PIAGAM PENGHARGAAN' : 'SERTIFIKAT'}
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs sm:text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Nomor Surat Resmi ({roleTab === 'juara' ? 'Piagam Juara' : 'Sertifikat Peserta'})
              </label>
              <input
                type="text"
                value={meta.letterNumber}
                onChange={(e) => updateMeta({ letterNumber: e.target.value })}
                placeholder="Contoh: B.10.800.1.12.8/2221/SMAN 1 GIANYAR/DIKPORA"
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs sm:text-sm font-mono"
              />
              <p className="text-[11px] text-slate-500 mt-1">
                Diisi manual sesuai nomor surat resmi sekolah. Kosongkan jika ingin nomor otomatis.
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

              <div className="rounded-xl bg-slate-50 border border-slate-200 p-3.5 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <label className="inline-flex items-center gap-2 text-xs font-bold text-slate-800 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={meta.watermarkEnabled !== false}
                      onChange={(e) => updateMeta({ watermarkEnabled: e.target.checked })}
                      className="rounded border-slate-300"
                    />
                    Logo Watermark Tengah (Logo {event.name} / OSIS)
                  </label>
                  {meta.watermarkUrl && (
                    <button
                      type="button"
                      onClick={() => updateMeta({ watermarkUrl: '' })}
                      className="text-[11px] font-bold text-slate-500 hover:text-rose-600 underline"
                    >
                      {event.logoUrl ? `Pakai Logo ${event.name}` : 'Reset ke Logo Sekolah'}
                    </button>
                  )}
                </div>

                <div className="flex items-center gap-3">
                  <div className="w-14 h-14 rounded-xl bg-white border border-slate-200 p-1.5 flex items-center justify-center shrink-0">
                    <img
                      src={effectiveWatermarkUrl}
                      alt="Logo Watermark"
                      className="max-w-full max-h-full object-contain"
                    />
                  </div>
                  <div className="flex-1 space-y-1.5 min-w-0">
                    <div className="text-[11px] text-slate-600">
                      {meta.watermarkUrl
                        ? 'Menggunakan logo watermark khusus template ini.'
                        : event.logoUrl
                          ? `Otomatis menggunakan Logo Kegiatan ${event.name} dari Pengaturan Kegiatan. Anda juga bisa unggah logo berbeda di sini.`
                          : `Belum ada Logo ${event.name} di Pengaturan Kegiatan (masih memakai logo sekolah). Unggah Logo ${event.name} / OSIS PNG transparan di sini.`}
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
            </div>
          )}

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
