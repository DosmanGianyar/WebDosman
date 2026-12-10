'use client';

import React, { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  ArrowLeft,
  Calendar,
  Check,
  Clock3,
  Eye,
  FileText,
  ImagePlus,
  LoaderCircle,
  Monitor,
  Smartphone,
  Upload,
} from 'lucide-react';
import RichTextEditor from '@/components/RichTextEditor';
import type { PostDTO } from '@/lib/data';
import type { UserRole } from '@/lib/auth';
import { canManageGlobalAdmin, isScopedPembina } from '@/lib/roles';
import { parseUnits } from '@/lib/simak';
import {
  DEFAULT_POST_CATEGORIES,
  POST_CATEGORIES_SETTING_KEY,
  sanitizeCategoryList,
} from '@/lib/categories';
import {
  formatEventDateRange,
  getTodayDateInput,
  toDateInputValue,
} from '@/lib/eventDate';

type ContentStatus = 'draft' | 'pending' | 'published';
type PreviewMode = 'edit' | 'preview';
type PreviewWidth = 'desktop' | 'mobile';

interface ContentDraft {
  title: string;
  category: string;
  customCategory: string;
  eventStartDate?: string;
  eventEndDate?: string;
  excerpt: string;
  coverImage: string;
  content: string;
  status: ContentStatus;
}

interface ContentEditorClientProps {
  adminName: string;
  adminRole: UserRole;
  adminUnit: string;
  adminExternalRole?: string;
  adminUserId: number;
  initialPost: PostDTO | null;
  initialCategories?: string[];
}

const DEFAULT_COVER = '/uploads/2025/06/SMAN-1-GIANYAR-2-scaled.png';

function getPlainText(html: string): string {
  return html
    .replace(/<br\s*\/?>/gi, ' ')
    .replace(/<\/(p|h[1-6]|li|div)>/gi, ' ')
    .replace(/<[^>]*>/g, ' ')
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/&quot;/gi, '"')
    .replace(/&#39;|&apos;/gi, "'")
    .replace(/\s+/g, ' ')
    .trim();
}

function getStatusLabel(status: ContentStatus): string {
  if (status === 'published') return 'Tayang di website';
  if (status === 'pending') return 'Menunggu persetujuan';
  return 'Draf';
}

export default function ContentEditorClient({
  adminName,
  adminRole,
  adminUnit,
  adminExternalRole,
  adminUserId,
  initialPost,
  initialCategories,
}: ContentEditorClientProps) {
  const router = useRouter();
  const canApprove = adminRole === 'superadmin' || adminRole === 'admin_guru';
  const isPembina = isScopedPembina(adminRole, adminUnit, adminExternalRole);
  const isGlobalAdmin = canManageGlobalAdmin(adminRole, adminUnit, adminExternalRole);
  const unitOptions = useMemo(() => parseUnits(adminUnit), [adminUnit]);
  const [unit, setUnit] = useState(() => initialPost?.unit || unitOptions[0] || '');
  const basePath = canApprove ? '/admin' : '/kontributor';
  const isEditing = Boolean(initialPost);
  const storageKey = `dosman-content-editor:${initialPost?.id ?? 'new'}:${adminUserId}`;
  const [categories, setCategories] = useState<string[]>(() =>
    initialCategories && initialCategories.length > 0
      ? sanitizeCategoryList(initialCategories)
      : [...DEFAULT_POST_CATEGORIES]
  );
  const initialCategory = initialPost?.category ?? 'Berita';
  const initialStatus: ContentStatus =
    initialPost?.status === 'published' || initialPost?.status === 'pending'
      ? initialPost.status
      : canApprove
        ? 'draft'
        : 'pending';

  const [postId, setPostId] = useState<number | null>(initialPost?.id ?? null);
  const [title, setTitle] = useState(initialPost?.title ?? '');
  const [category, setCategory] = useState(() => {
    const baseList =
      initialCategories && initialCategories.length > 0
        ? initialCategories
        : DEFAULT_POST_CATEGORIES;
    return baseList.includes(initialCategory) ? initialCategory : 'Lainnya';
  });
  const [customCategory, setCustomCategory] = useState(() => {
    const baseList =
      initialCategories && initialCategories.length > 0
        ? initialCategories
        : DEFAULT_POST_CATEGORIES;
    return initialPost && !baseList.includes(initialPost.category) ? initialPost.category : '';
  });
  const [excerpt, setExcerpt] = useState(initialPost?.excerpt ?? '');
  const [eventStartDate, setEventStartDate] = useState(
    () =>
      toDateInputValue(initialPost?.eventStartDate || initialPost?.publishedAt) ||
      getTodayDateInput()
  );
  const [eventEndDate, setEventEndDate] = useState(() =>
    toDateInputValue(initialPost?.eventEndDate)
  );
  const [coverImage, setCoverImage] = useState(initialPost?.coverImage || DEFAULT_COVER);
  const [content, setContent] = useState(initialPost?.content ?? '');
  const [status, setStatus] = useState<ContentStatus>(initialStatus);
  const [editorKey, setEditorKey] = useState(0);
  const [viewMode, setViewMode] = useState<PreviewMode>('edit');
  const [previewWidth, setPreviewWidth] = useState<PreviewWidth>('desktop');
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [hydrated, setHydrated] = useState(false);
  const [recoveryDraft, setRecoveryDraft] = useState<ContentDraft | null>(null);
  const [autosaveLabel, setAutosaveLabel] = useState('Perubahan tersimpan otomatis di perangkat ini');

  const effectiveCategory = category === 'Lainnya' ? customCategory.trim() : category;
  const plainContent = useMemo(() => getPlainText(content), [content]);
  const previewExcerpt = excerpt.trim() || plainContent.slice(0, 175);
  const canSave = title.trim().length > 0 && plainContent.length > 0;

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(storageKey);
      if (saved) {
        const parsed = JSON.parse(saved) as ContentDraft;
        if (parsed && typeof parsed.title === 'string' && typeof parsed.content === 'string') {
          setRecoveryDraft(parsed);
        }
      }
    } catch (storageError) {
      console.warn('Tidak dapat membaca draf konten lokal:', storageError);
    }
    setHydrated(true);
  }, [storageKey]);

  useEffect(() => {
    if (!hydrated || recoveryDraft) return;
    setAutosaveLabel('Menyimpan draf lokal...');
    const timer = window.setTimeout(() => {
      try {
        const draft: ContentDraft = {
          title,
          category,
          customCategory,
          eventStartDate,
          eventEndDate,
          excerpt,
          coverImage,
          content,
          status,
        };
        window.localStorage.setItem(storageKey, JSON.stringify(draft));
        setAutosaveLabel('Perubahan tersimpan otomatis di perangkat ini');
      } catch (storageError) {
        console.warn('Tidak dapat menyimpan draf konten lokal:', storageError);
        setAutosaveLabel('Penyimpanan otomatis tidak tersedia');
      }
    }, 700);
    return () => window.clearTimeout(timer);
  }, [category, content, coverImage, customCategory, eventEndDate, eventStartDate, excerpt, hydrated, recoveryDraft, status, storageKey, title]);

  const dismissRecovery = () => {
    setRecoveryDraft(null);
    try {
      window.localStorage.removeItem(storageKey);
    } catch (storageError) {
      console.warn('Tidak dapat menghapus draf lokal:', storageError);
    }
  };

  const restoreRecovery = () => {
    if (!recoveryDraft) return;
    setTitle(recoveryDraft.title);
    setCategory(recoveryDraft.category);
    setCustomCategory(recoveryDraft.customCategory || '');
    if (recoveryDraft.eventStartDate) setEventStartDate(recoveryDraft.eventStartDate);
    if (recoveryDraft.eventEndDate !== undefined) setEventEndDate(recoveryDraft.eventEndDate || '');
    setExcerpt(recoveryDraft.excerpt);
    setCoverImage(recoveryDraft.coverImage);
    setContent(recoveryDraft.content);
    setStatus(recoveryDraft.status);
    setEditorKey((key) => key + 1);
    setRecoveryDraft(null);
    setNotice('Draf lokal berhasil dipulihkan.');
  };

  const uploadCover = async (file: File) => {
    setUploading(true);
    setError('');
    try {
      const formData = new FormData();
      formData.append('file', file);
      const response = await fetch('/api/upload', { method: 'POST', body: formData });
      const data = await response.json();
      if (!response.ok) {
        setError(data.error || 'Gagal mengunggah gambar cover.');
        return;
      }
      setCoverImage(String(data.url));
    } catch {
      setError('Koneksi gagal saat mengunggah cover. Silakan coba kembali.');
    } finally {
      setUploading(false);
    }
  };

  const saveContent = async (nextStatus: ContentStatus) => {
    setError('');
    setNotice('');
    if (!title.trim()) {
      setError('Judul konten wajib diisi.');
      return;
    }
    if (!effectiveCategory) {
      setError('Pilih kategori atau isi kategori lainnya.');
      return;
    }
    if (!eventStartDate) {
      setError('Tanggal mulai kegiatan wajib diisi.');
      return;
    }
    if (eventEndDate && eventStartDate && eventEndDate < eventStartDate) {
      setError('Tanggal selesai kegiatan tidak boleh sebelum tanggal mulai.');
      return;
    }
    if (!plainContent) {
      setError('Isi konten wajib diisi.');
      return;
    }
    if (uploading || saving) return;

    setSaving(true);
    try {
      const response = await fetch(postId ? `/api/posts/${postId}` : '/api/posts', {
        method: postId ? 'PUT' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: title.trim(),
          category: effectiveCategory,
          eventStartDate,
          eventEndDate: eventEndDate || null,
          excerpt: excerpt.trim(),
          coverImage,
          status: nextStatus,
          content,
          ...(isPembina || adminRole === 'kontributor_siswa' ? { unit } : {}),
        }),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) {
        setError(data.error || 'Konten gagal disimpan. Periksa kembali lalu coba lagi.');
        return;
      }

      const savedPost = data.post as PostDTO;
      if (
        isGlobalAdmin &&
        category === 'Lainnya' &&
        effectiveCategory &&
        !categories.some((c) => c.toLowerCase() === effectiveCategory.toLowerCase())
      ) {
        const nextCategories = sanitizeCategoryList([...categories, effectiveCategory]);
        setCategories(nextCategories);
        setCategory(effectiveCategory);
        setCustomCategory('');
        fetch('/api/settings', {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            settings: { [POST_CATEGORIES_SETTING_KEY]: JSON.stringify(nextCategories) },
          }),
        }).catch(() => {});
      }
      setPostId(savedPost.id);
      setStatus(savedPost.status === 'published' ? 'published' : savedPost.status === 'pending' ? 'pending' : 'draft');
      setNotice(
        savedPost.status === 'published'
          ? 'Konten berhasil diterbitkan.'
          : savedPost.status === 'pending'
            ? 'Konten berhasil dikirim untuk persetujuan.'
            : 'Draf berhasil disimpan.'
      );
      try {
        window.localStorage.removeItem(storageKey);
      } catch (storageError) {
        console.warn('Tidak dapat membersihkan draf lokal setelah menyimpan:', storageError);
      }
      if (!postId) {
        router.replace(`${basePath}/konten/baru?edit=${savedPost.id}`);
      }
    } catch {
      setError('Koneksi gagal saat menyimpan konten. Perubahan lokal tetap tersedia.');
    } finally {
      setSaving(false);
    }
  };

  const renderPreview = () => (
    <article className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
      <div className="border-b border-slate-100 bg-slate-50 px-4 py-2.5 text-xs text-slate-500">
        Pratinjau halaman berita publik
      </div>
      <div className="space-y-5 p-5 sm:p-8">
        <div className="flex flex-wrap items-center gap-2 text-xs">
          <span className="rounded-full bg-sky-50 px-3 py-1 font-semibold text-sky-800">
            {effectiveCategory || 'Kategori'}
          </span>
          <span className="inline-flex items-center gap-1 text-slate-500">
            <Calendar className="h-3.5 w-3.5" />
            {formatEventDateRange(
              eventStartDate ? `${eventStartDate}T12:00:00+08:00` : null,
              eventEndDate ? `${eventEndDate}T12:00:00+08:00` : null,
              new Date().toISOString()
            )}
          </span>
        </div>
        <h1 className="text-2xl font-bold leading-tight text-[#061A2E] sm:text-4xl">
          {title || 'Judul berita akan tampil di sini'}
        </h1>
        {previewExcerpt && <p className="text-base leading-relaxed text-slate-600">{previewExcerpt}</p>}
        {coverImage && (
          <div className="overflow-hidden rounded-xl border border-slate-200 bg-slate-100">
            <img src={coverImage} alt={title || 'Pratinjau cover'} className="max-h-[420px] w-full object-cover" />
          </div>
        )}
        {plainContent ? (
          <div className="wp-content" dangerouslySetInnerHTML={{ __html: content }} />
        ) : (
          <p className="rounded-lg border border-dashed border-slate-300 p-6 text-center text-sm text-slate-400">
            Isi berita akan muncul di sini saat Anda mengetik.
          </p>
        )}
        <div className="border-t border-slate-100 pt-4 text-xs text-slate-500">
          Ditulis oleh {adminName}{adminUnit ? ` • ${adminUnit}` : ''}
        </div>
      </div>
    </article>
  );

  return (
    <div className="min-h-screen bg-[radial-gradient(ellipse_at_top,#EBF7FF_0%,#F8FBFF_35%,#F4F6F9_100%)] text-slate-800">
      <header className="sticky top-0 z-30 bg-[#061A2E] text-white shadow-lg">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-3 px-4">
          <Link href={basePath} className="inline-flex items-center gap-2 text-sm font-semibold hover:text-[#FFE066]">
            <ArrowLeft className="h-4 w-4" />
            <span className="hidden sm:inline">{canApprove ? 'Kembali ke CMS' : 'Kembali ke Portal'}</span>
            <span className="sm:hidden">Kembali</span>
          </Link>
          <div className="min-w-0 text-center">
            <div className="truncate text-sm font-bold sm:text-base">Editor Konten DOSMAN</div>
            <div className="hidden text-[11px] text-sky-100 sm:block">
              {adminName} • {adminRole === 'kontributor_siswa' ? `Kontributor ${adminUnit}` : 'Admin CMS'}
            </div>
          </div>
          <Link
            href="/"
            target="_blank"
            className="rounded-lg bg-white/10 px-3 py-2 text-xs font-semibold transition hover:bg-white/20"
          >
            Lihat website
          </Link>
        </div>
      </header>

      <main className="mx-auto max-w-7xl space-y-5 px-4 py-6 sm:py-8">
        <section className="overflow-hidden rounded-2xl border border-sky-100 bg-white/90 shadow-sm">
          <div className="flex flex-col gap-4 border-b border-slate-100 p-5 sm:flex-row sm:items-center sm:justify-between sm:px-7">
            <div>
              <div className="mb-1 flex items-center gap-2 text-xs font-bold uppercase tracking-[0.16em] text-[#058fd3]">
                <FileText className="h-4 w-4" />
                {isEditing ? 'Perbarui publikasi' : 'Publikasi baru'}
              </div>
              <h1 className="text-2xl font-extrabold tracking-tight text-[#061A2E] sm:text-3xl">
                {isEditing ? 'Edit berita & artikel' : 'Buat konten baru'}
              </h1>
              <p className="mt-1 text-sm text-slate-500">
                Tulis, atur tampilan, lalu pratinjau sebelum disimpan atau diterbitkan.
              </p>
            </div>
            <div className="flex rounded-xl bg-slate-100 p-1" role="group" aria-label="Mode editor">
              <button
                type="button"
                onClick={() => setViewMode('edit')}
                className={`inline-flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-semibold ${viewMode === 'edit' ? 'bg-white text-[#061A2E] shadow-sm' : 'text-slate-500'}`}
              >
                <FileText className="h-4 w-4" /> Edit
              </button>
              <button
                type="button"
                onClick={() => setViewMode('preview')}
                className={`inline-flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-semibold ${viewMode === 'preview' ? 'bg-white text-[#061A2E] shadow-sm' : 'text-slate-500'}`}
              >
                <Eye className="h-4 w-4" /> Preview
              </button>
            </div>
          </div>
          <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-3 sm:px-7">
            <div className="inline-flex items-center gap-2 text-xs text-slate-500">
              <span className={`h-2 w-2 rounded-full ${status === 'published' ? 'bg-emerald-500' : status === 'pending' ? 'bg-amber-500' : 'bg-slate-400'}`} />
              Status: <strong className="text-slate-700">{getStatusLabel(status)}</strong>
              {postId && <span>• ID konten {postId}</span>}
            </div>
            <span className="text-[11px] text-slate-400">{autosaveLabel}</span>
          </div>
        </section>

        {recoveryDraft && (
          <section className="flex flex-col gap-3 rounded-xl border border-amber-200 bg-amber-50 p-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="text-sm text-amber-950">
              <strong>Menemukan draf yang belum disimpan.</strong>
              <span className="ml-1">Pulihkan untuk melanjutkan edit terakhir di perangkat ini.</span>
            </div>
            <div className="flex gap-2">
              <button type="button" onClick={restoreRecovery} className="rounded-lg bg-[#061A2E] px-3 py-2 text-xs font-bold text-white">
                Pulihkan draf
              </button>
              <button type="button" onClick={dismissRecovery} className="rounded-lg border border-amber-300 px-3 py-2 text-xs font-semibold text-amber-900">
                Abaikan
              </button>
            </div>
          </section>
        )}

        {error && (
          <div role="alert" className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
            {error}
          </div>
        )}
        {notice && (
          <div role="status" className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
            <Check className="h-4 w-4 shrink-0" /> {notice}
            {status === 'published' && postId && initialPost?.slug && (
              <Link className="ml-auto font-bold underline" href={`/berita/${initialPost.slug}`} target="_blank">
                Buka berita
              </Link>
            )}
          </div>
        )}

        <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-12">
          <section className={`${viewMode === 'preview' ? 'hidden' : 'block'} space-y-5 lg:col-span-7`}>
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-7">
              <div className="mb-5 flex items-center gap-3">
                <span className="grid h-10 w-10 place-items-center rounded-xl bg-sky-50 text-[#058fd3]">
                  <FileText className="h-5 w-5" />
                </span>
                <div>
                  <h2 className="font-bold text-[#061A2E]">Informasi utama</h2>
                  <p className="text-xs text-slate-500">Judul, kategori, dan ringkasan yang dilihat pembaca.</p>
                </div>
              </div>

              <div className="space-y-4">
                <div>
                  <label htmlFor="content-title" className="mb-1.5 block text-sm font-semibold text-slate-700">
                    Judul konten <span className="text-red-500">*</span>
                  </label>
                  <input
                    id="content-title"
                    value={title}
                    onChange={(event) => setTitle(event.target.value)}
                    maxLength={180}
                    required
                    placeholder="Contoh: Siswa SMAN 1 Gianyar Raih Prestasi..."
                    className="w-full rounded-xl border border-slate-300 px-4 py-3 text-base font-semibold text-[#061A2E] outline-none transition placeholder:font-normal placeholder:text-slate-400 focus:border-[#058fd3] focus:ring-4 focus:ring-sky-100"
                  />
                  <div className="mt-1 text-right text-[11px] text-slate-400">{title.length}/180</div>
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label htmlFor="content-category" className="mb-1.5 block text-sm font-semibold text-slate-700">
                      Kategori
                    </label>
                    <select
                      id="content-category"
                      value={category}
                      onChange={(event) => {
                        setCategory(event.target.value);
                        if (event.target.value !== 'Lainnya') setCustomCategory('');
                      }}
                      className="w-full rounded-xl border border-slate-300 bg-white px-3 py-3 text-sm outline-none focus:border-[#058fd3] focus:ring-4 focus:ring-sky-100"
                    >
                      {categories.map((item) => <option key={item}>{item}</option>)}
                      <option value="Lainnya">Kategori lainnya...</option>
                    </select>
                    {(category === 'Lainnya' || customCategory) && (
                      <input
                        value={customCategory}
                        onChange={(event) => setCustomCategory(event.target.value)}
                        maxLength={40}
                        placeholder="Nama kategori"
                        className="mt-2 w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm outline-none focus:border-[#058fd3]"
                      />
                    )}
                  </div>
                  <div>
                    <label htmlFor="content-status" className="mb-1.5 block text-sm font-semibold text-slate-700">
                      Status publikasi
                    </label>
                    <select
                      id="content-status"
                      value={status}
                      onChange={(event) => setStatus(event.target.value as ContentStatus)}
                      className="w-full rounded-xl border border-slate-300 bg-white px-3 py-3 text-sm outline-none focus:border-[#058fd3] focus:ring-4 focus:ring-sky-100"
                    >
                      {canApprove && <option value="draft">Simpan sebagai draf</option>}
                      <option value="pending">{canApprove ? 'Kirim ke antrean persetujuan' : 'Ajukan persetujuan Admin Guru'}</option>
                      {canApprove && <option value="published">Terbitkan sekarang</option>}
                    </select>
                    {!canApprove && <p className="mt-1.5 text-xs text-slate-500">Kiriman Anda akan ditinjau sebelum tampil di website.</p>}
                  </div>
                </div>

                {(isPembina || adminRole === 'kontributor_siswa') && unitOptions.length > 0 && (
                  <div>
                    <label htmlFor="content-unit" className="mb-1.5 block text-sm font-semibold text-slate-700">
                      Unit Ekstrakurikuler / OSIS
                    </label>
                    {unitOptions.length > 1 ? (
                      <select
                        id="content-unit"
                        value={unit || unitOptions[0]}
                        onChange={(event) => setUnit(event.target.value)}
                        className="w-full rounded-xl border border-slate-300 bg-white px-3 py-3 text-sm outline-none focus:border-[#058fd3] focus:ring-4 focus:ring-sky-100"
                      >
                        {unitOptions.map((u) => (
                          <option key={u} value={u}>
                            {u}
                          </option>
                        ))}
                      </select>
                    ) : (
                      <div className="rounded-xl border border-sky-200 bg-sky-50 px-3 py-2.5 text-sm font-semibold text-sky-900">
                        {unitOptions[0]}
                      </div>
                    )}
                  </div>
                )}

                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label htmlFor="content-event-start" className="mb-1.5 block text-sm font-semibold text-slate-700">
                      Tanggal kegiatan (Dari) <span className="text-red-500">*</span>
                    </label>
                    <input
                      id="content-event-start"
                      type="date"
                      required
                      value={eventStartDate}
                      onChange={(event) => {
                        const val = event.target.value;
                        setEventStartDate(val);
                        if (eventEndDate && val && eventEndDate < val) {
                          setEventEndDate('');
                        }
                      }}
                      className="w-full rounded-xl border border-slate-300 bg-white px-3 py-3 text-sm outline-none focus:border-[#058fd3] focus:ring-4 focus:ring-sky-100"
                    />
                  </div>
                  <div>
                    <label htmlFor="content-event-end" className="mb-1.5 block text-sm font-semibold text-slate-700">
                      Tanggal selesai (Sampai — opsional)
                    </label>
                    <input
                      id="content-event-end"
                      type="date"
                      min={eventStartDate || undefined}
                      value={eventEndDate}
                      onChange={(event) => setEventEndDate(event.target.value)}
                      className="w-full rounded-xl border border-slate-300 bg-white px-3 py-3 text-sm outline-none focus:border-[#058fd3] focus:ring-4 focus:ring-sky-100"
                    />
                    <p className="mt-1 text-[11px] text-slate-500">
                      Kosongkan jika kegiatan berlangsung 1 hari. Urutan konten mengikuti tanggal kegiatan.
                    </p>
                  </div>
                </div>

                <div>
                  <label htmlFor="content-excerpt" className="mb-1.5 flex items-center justify-between text-sm font-semibold text-slate-700">
                    <span>Ringkasan berita</span>
                    <span className="font-normal text-slate-400">{excerpt.length}/240</span>
                  </label>
                  <textarea
                    id="content-excerpt"
                    value={excerpt}
                    onChange={(event) => setExcerpt(event.target.value)}
                    maxLength={240}
                    rows={3}
                    placeholder="Kosongkan untuk membuat ringkasan otomatis dari isi berita."
                    className="w-full resize-y rounded-xl border border-slate-300 px-3 py-2.5 text-sm leading-relaxed outline-none focus:border-[#058fd3] focus:ring-4 focus:ring-sky-100"
                  />
                  <p className="mt-1 text-xs text-slate-500">Ringkasan tampil pada kartu berita dan bagian atas halaman artikel.</p>
                </div>
              </div>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-7">
              <div className="mb-4 flex items-center gap-3">
                <span className="grid h-10 w-10 place-items-center rounded-xl bg-amber-50 text-amber-700">
                  <ImagePlus className="h-5 w-5" />
                </span>
                <div>
                  <h2 className="font-bold text-[#061A2E]">Gambar sampul</h2>
                  <p className="text-xs text-slate-500">Pilih gambar yang jelas; gambar akan dikompresi menjadi WebP.</p>
                </div>
              </div>
              <div className="overflow-hidden rounded-xl border border-slate-200 bg-slate-50">
                {coverImage ? (
                  <img src={coverImage} alt="Pratinjau gambar sampul" className="max-h-72 w-full object-cover" />
                ) : (
                  <div className="grid h-48 place-items-center text-sm text-slate-400">Belum ada gambar sampul</div>
                )}
              </div>
              <div className="mt-3 flex flex-col gap-2 sm:flex-row">
                <input
                  aria-label="URL gambar sampul"
                  value={coverImage}
                  onChange={(event) => setCoverImage(event.target.value)}
                  placeholder="/uploads/... atau https://..."
                  className="min-w-0 flex-1 rounded-xl border border-slate-300 px-3 py-2.5 text-xs outline-none focus:border-[#058fd3]"
                />
                <label className={`inline-flex cursor-pointer items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-bold transition ${uploading ? 'bg-slate-200 text-slate-500' : 'bg-[#061A2E] text-white hover:bg-[#058fd3]'}`}>
                  {uploading ? <LoaderCircle className="h-4 w-4 animate-spin" /> : <Upload className="h-4 w-4" />}
                  {uploading ? 'Mengunggah...' : 'Pilih gambar'}
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp,image/gif"
                    className="sr-only"
                    disabled={uploading}
                    onChange={(event) => {
                      const file = event.target.files?.[0];
                      event.target.value = '';
                      if (file) void uploadCover(file);
                    }}
                  />
                </label>
              </div>
              <p className="mt-2 text-[11px] text-slate-500">Format gambar umum, maksimal 12 MB. Cover dapat diganti kapan saja.</p>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-7">
              <div className="mb-4">
                <h2 className="font-bold text-[#061A2E]">Isi konten <span className="text-red-500">*</span></h2>
                <p className="mt-1 text-xs text-slate-500">Gunakan toolbar untuk format judul, daftar, tautan, tabel, dan foto.</p>
              </div>
              <RichTextEditor
                value={content}
                onChange={setContent}
                resetKey={`${postId ?? 'new'}-${editorKey}`}
                onUploadImage={async (file) => {
                  try {
                    const formData = new FormData();
                    formData.append('file', file);
                    const response = await fetch('/api/upload', { method: 'POST', body: formData });
                    const data = await response.json();
                    if (!response.ok) {
                      setError(data.error || 'Gagal mengunggah gambar di dalam konten.');
                      return null;
                    }
                    return String(data.url);
                  } catch {
                    setError('Koneksi gagal saat mengunggah gambar di dalam konten.');
                    return null;
                  }
                }}
                placeholder="Mulai tulis berita. Susun informasi penting di awal dan gunakan paragraf yang mudah dibaca..."
              />
            </div>

            <div className="flex flex-col gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:flex-row sm:items-center sm:justify-between sm:p-5">
              <Link href={basePath} className="text-center text-sm font-semibold text-slate-500 hover:text-[#058fd3]">
                {canApprove ? 'Batal dan kembali ke CMS' : 'Batal dan kembali ke Portal'}
              </Link>
              <div className="flex flex-wrap justify-end gap-2">
                {canApprove && (
                  <button
                    type="button"
                    disabled={!canSave || saving || uploading}
                    onClick={() => void saveContent('draft')}
                    className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-3 text-sm font-bold text-slate-700 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    <FileText className="h-4 w-4" /> Simpan draf
                  </button>
                )}
                <button
                  type="button"
                  disabled={!canSave || saving || uploading}
                  onClick={() => void saveContent('pending')}
                  className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#058fd3] px-4 py-3 text-sm font-bold text-white shadow-sm transition hover:bg-[#015F91] disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {saving ? <LoaderCircle className="h-4 w-4 animate-spin" /> : <Clock3 className="h-4 w-4" />}
                  {saving ? 'Menyimpan...' : canApprove ? 'Kirim untuk ditinjau' : 'Ajukan persetujuan'}
                </button>
                {canApprove && (
                  <button
                    type="button"
                    disabled={!canSave || saving || uploading}
                    onClick={() => void saveContent('published')}
                    className="inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#015F91] to-[#058fd3] px-4 py-3 text-sm font-bold text-white shadow-sm transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    {saving ? <LoaderCircle className="h-4 w-4 animate-spin" /> : <Check className="h-4 w-4" />}
                    Terbitkan
                  </button>
                )}
              </div>
            </div>
          </section>

          <aside className={`${viewMode === 'edit' ? 'hidden lg:block' : 'block'} lg:col-span-5 ${viewMode === 'preview' ? 'lg:col-span-12' : ''}`}>
            <div className={`${viewMode === 'preview' ? 'mx-auto max-w-5xl' : 'lg:sticky lg:top-24'}`}>
              <div className="mb-3 flex items-center justify-between gap-3 rounded-xl border border-sky-100 bg-white/90 px-4 py-3 shadow-sm">
                <div>
                  <div className="text-sm font-bold text-[#061A2E]">Pratinjau langsung</div>
                  <div className="text-[11px] text-slate-500">Mengikuti gaya halaman berita DOSMAN</div>
                </div>
                <div className="flex rounded-lg bg-slate-100 p-1">
                  <button
                    type="button"
                    onClick={() => setPreviewWidth('desktop')}
                    aria-label="Preview desktop"
                    aria-pressed={previewWidth === 'desktop'}
                    className={`rounded-md p-2 ${previewWidth === 'desktop' ? 'bg-white text-[#058fd3] shadow-sm' : 'text-slate-500'}`}
                  >
                    <Monitor className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setPreviewWidth('mobile')}
                    aria-label="Preview ponsel"
                    aria-pressed={previewWidth === 'mobile'}
                    className={`rounded-md p-2 ${previewWidth === 'mobile' ? 'bg-white text-[#058fd3] shadow-sm' : 'text-slate-500'}`}
                  >
                    <Smartphone className="h-4 w-4" />
                  </button>
                </div>
              </div>
              <div className={`mx-auto transition-all ${previewWidth === 'mobile' ? 'max-w-[390px]' : 'max-w-none'}`}>
                {renderPreview()}
              </div>
            </div>
          </aside>
        </div>
      </main>
    </div>
  );
}
