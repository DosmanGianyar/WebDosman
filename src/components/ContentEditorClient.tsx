'use client';

import React, { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { swalConfirm } from '@/lib/swal';
import {
  ArrowLeft,
  Calendar,
  Camera,
  Check,
  CheckCircle2,
  Clock3,
  Crop,
  Eye,
  FileText,
  ImagePlus,
  LoaderCircle,
  Monitor,
  ShieldAlert,
  Smartphone,
  Sparkles,
  Trash2,
  Upload,
} from 'lucide-react';
import RichTextEditor from '@/components/RichTextEditor';
import ArticleHtmlContent from '@/components/ArticleHtmlContent';
import InstagramEmbedList from '@/components/InstagramEmbedList';
import PostSocialLinksBox from '@/components/PostSocialLinksBox';
import PostSocialLinksEditor from '@/components/PostSocialLinksEditor';
import ImageCropRotateModal from '@/components/ImageCropRotateModal';
import StudentContentSopBanner from '@/components/StudentContentSopBanner';
import {
  parsePostSocialLinks,
  sanitizePostSocialLinks,
  type PostSocialLink,
} from '@/lib/postSocialLinks';
import { compressImageForUpload } from '@/lib/imageClient';
import {
  buildInstagramLinkBlockHtml,
  extractInstagramEmbedsFromHtml,
  formatInstagramCaptionToHtml,
  parseInstagramPostUrl,
} from '@/lib/instagram';
import type { PostDTO } from '@/lib/data';
import type { UserRole } from '@/lib/auth';
import {
  canManageAchievementPosts,
  canManageGlobalAdmin,
  canModerateAllContent,
  getAllowedPostCategories,
  getMaxArticlePhotos,
  isOsisOrMpkUnit,
  isOsisUnit,
  isScopedPembina,
} from '@/lib/roles';
import { countArticlePhotos } from '@/lib/slideshow';
import { parseUnits } from '@/lib/simak';
import {
  DEFAULT_POST_CATEGORIES,
  POST_CATEGORIES_SETTING_KEY,
  isAchievementCategory,
  normalizePostCategory,
  sanitizeCategoryList,
} from '@/lib/categories';
import {
  formatEventDateRange,
  getTodayDateInput,
  toDateInputValue,
} from '@/lib/eventDate';
import { DEFAULT_POST_COVER_IMAGE } from '@/lib/postDefaults';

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
  socialLinks?: PostSocialLink[];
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
  defaultCategory?: string;
}

const DEFAULT_COVER = DEFAULT_POST_COVER_IMAGE;

const CONTENT_TEMPLATES: Array<{
  id: string;
  label: string;
  suggestedCategory: string;
  html: string;
}> = [
  {
    id: 'prestasi',
    label: 'Prestasi / Juara Lomba',
    suggestedCategory: 'Prestasi',
    html: `<p><strong>Gianyar</strong> — Peserta didik SMA Negeri 1 Gianyar kembali menorehkan prestasi membanggakan pada ajang <em>[Nama Lomba / Kejuaraan]</em> yang diselenggarakan oleh <em>[Nama Penyelenggara]</em>.</p>
<h3>Detail Capaian</h3>
<ul>
  <li><strong>Nama / Tim:</strong> [Nama Peserta / Tim]</li>
  <li><strong>Cabang Lomba:</strong> [Bidang / Kategori]</li>
  <li><strong>Tingkat:</strong> [Kabupaten / Provinsi / Nasional / Internasional]</li>
  <li><strong>Hasil:</strong> [Juara 1 / Medali Emas / Finalis]</li>
</ul>
<p>Capaian ini menjadi buah dari latihan rutin bersama pembina serta dukungan penuh keluarga besar SMA Negeri 1 Gianyar.</p>`,
  },
  {
    id: 'kegiatan',
    label: 'Liputan Ekstrakurikuler / OSIS',
    suggestedCategory: 'Ekstrakurikuler',
    html: `<p><strong>Gianyar</strong> — <em>[Nama Ekstrakurikuler / OSIS]</em> SMA Negeri 1 Gianyar melaksanakan kegiatan <em>[Nama Kegiatan]</em> yang bertempat di <em>[Lokasi Kegiatan]</em>.</p>
<h3>Ringkasan Pelaksanaan</h3>
<p>Kegiatan ini diikuti oleh <em>[jumlah/peserta]</em> dengan tujuan <em>[tujuan utama kegiatan]</em>. Rangkaian acara berlangsung lancar, mulai dari pembukaan, sesi utama, hingga dokumentasi bersama.</p>
<p>Melalui kegiatan ini diharapkan siswa dapat mengembangkan kreativitas, kerja sama, dan semangat Widya Wahana Bhakti.</p>`,
  },
  {
    id: 'pengumuman',
    label: 'Pengumuman / Open Recruitment',
    suggestedCategory: 'Pengumuman',
    html: `<p>Diinformasikan kepada seluruh peserta didik SMA Negeri 1 Gianyar bahwa <em>[Nama Organisasi / Ekstrakurikuler]</em> membuka <em>[pendaftaran / kegiatan]</em> dengan ketentuan berikut:</p>
<ul>
  <li><strong>Jadwal:</strong> [Hari, Tanggal &amp; Pukul]</li>
  <li><strong>Tempat / Tautan:</strong> [Lokasi atau link resmi]</li>
  <li><strong>Persyaratan:</strong> [Syarat singkat peserta]</li>
</ul>
<p>Informasi lebih lanjut dapat menghubungi Pembina atau Pengurus melalui kanal resmi sekolah/Instagram organisasi.</p>`,
  },
];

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

const EDITORIAL_EMOJI_RE = /[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/u;
const EDITORIAL_CASUAL_RE = /\bhal+o+\b.*\bsobat/i;
const EDITORIAL_MULTI_BANG_RE = /!{2,}/;

function getEditorialWarnings(rawText: string, options?: { checkAllCaps?: boolean }): string[] {
  const text = rawText.trim();
  if (!text) return [];
  const warnings: string[] = [];
  if (options?.checkAllCaps) {
    const letters = text.match(/[A-Za-z]/g) || [];
    const upper = text.match(/[A-Z]/g) || [];
    if (letters.length >= 12 && upper.length / letters.length >= 0.7) {
      warnings.push(
        'Hindari huruf kapital semua pada judul; gunakan sentence case (kecuali akronim resmi seperti OSIS, MPK, SPMB, PTN).'
      );
    }
  }
  if (EDITORIAL_EMOJI_RE.test(text)) {
    warnings.push(
      'Sebaiknya tidak menggunakan emoji pada judul atau ringkasan situs resmi (gunakan di media sosial).'
    );
  }
  if (EDITORIAL_CASUAL_RE.test(text) || EDITORIAL_MULTI_BANG_RE.test(text)) {
    warnings.push(
      'Gunakan sapaan formal dan hangat serta hindari tanda seru berlebih.'
    );
  }
  return warnings;
}

export default function ContentEditorClient({
  adminName,
  adminRole,
  adminUnit,
  adminExternalRole,
  adminUserId,
  initialPost,
  initialCategories,
  defaultCategory,
}: ContentEditorClientProps) {
  const router = useRouter();
  const canApprove = adminRole === 'superadmin' || adminRole === 'admin_guru';
  const isPembina = isScopedPembina(adminRole, adminUnit, adminExternalRole);
  const isGlobalAdmin = canManageGlobalAdmin(adminRole, adminUnit, adminExternalRole);
  const hasFullCategoryAccess = canModerateAllContent(adminRole, adminUnit, adminExternalRole);
  const canCreateAchievement = canManageAchievementPosts(adminRole, adminUnit, adminExternalRole);
  const maxArticlePhotos = getMaxArticlePhotos(adminRole, adminUnit, adminExternalRole);
  const unitOptions = useMemo(() => parseUnits(adminUnit), [adminUnit]);
  const basePath = canApprove ? '/admin' : '/kontributor';
  const isEditing = Boolean(initialPost);
  const storageKey = `dosman-content-editor:${initialPost?.id ?? 'new'}:${adminUserId}`;
  const [categories, setCategories] = useState<string[]>(() => {
    const base =
      initialCategories && initialCategories.length > 0
        ? sanitizeCategoryList(initialCategories)
        : [...DEFAULT_POST_CATEGORIES];
    return getAllowedPostCategories({
      role: adminRole,
      unit: adminUnit,
      externalRole: adminExternalRole,
      allCategories: base,
      includeAchievement: canCreateAchievement,
    });
  });
  const matchedInitialPostCategory = initialPost
    ? categories.find(
        (c) => c.toLowerCase() === normalizePostCategory(initialPost.category).toLowerCase()
      )
    : undefined;
  const matchedRequestedDefault = defaultCategory
    ? categories.find(
        (c) => c.toLowerCase() === normalizePostCategory(defaultCategory).toLowerCase()
      )
    : undefined;
  const initialCategory = hasFullCategoryAccess
    ? normalizePostCategory(initialPost?.category ?? defaultCategory) || 'Berita'
    : matchedInitialPostCategory ?? matchedRequestedDefault ?? categories[0] ?? 'Ekstrakurikuler';
  const [unit, setUnit] = useState(() => {
    if (initialPost?.unit) return initialPost.unit;
    if (isAchievementCategory(initialCategory)) {
      return unitOptions.find((u) => isOsisUnit(u)) || unitOptions[0] || '';
    }
    return unitOptions[0] || '';
  });
  const initialStatus: ContentStatus =
    initialPost?.status === 'published' || initialPost?.status === 'pending'
      ? initialPost.status
      : canApprove
        ? 'draft'
        : 'pending';

  const [postId, setPostId] = useState<number | null>(initialPost?.id ?? null);
  const [title, setTitle] = useState(initialPost?.title ?? '');
  const [category, setCategory] = useState(() => {
    if (!hasFullCategoryAccess) {
      return (
        categories.find((c) => c.toLowerCase() === initialCategory.trim().toLowerCase()) ||
        categories[0] ||
        'Ekstrakurikuler'
      );
    }
    return categories.includes(initialCategory) ? initialCategory : 'Lainnya';
  });
  const [customCategory, setCustomCategory] = useState(() => {
    if (!hasFullCategoryAccess) return '';
    return initialPost && !categories.includes(initialPost.category) ? initialPost.category : '';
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
  const [socialLinks, setSocialLinks] = useState<PostSocialLink[]>(() =>
    parsePostSocialLinks(initialPost?.socialLinksJson)
  );
  const [status, setStatus] = useState<ContentStatus>(initialStatus);
  const [editorKey, setEditorKey] = useState(0);
  const [viewMode, setViewMode] = useState<PreviewMode>('edit');
  const [previewWidth, setPreviewWidth] = useState<PreviewWidth>('desktop');
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [cropOpen, setCropOpen] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [hydrated, setHydrated] = useState(false);
  const [recoveryDraft, setRecoveryDraft] = useState<ContentDraft | null>(null);
  const [autosaveLabel, setAutosaveLabel] = useState('Perubahan tersimpan otomatis di perangkat ini');
  const [igLinkInput, setIgLinkInput] = useState('');
  const [igCaptionInput, setIgCaptionInput] = useState('');
  const [igToolTab, setIgToolTab] = useState<'none' | 'link' | 'caption'>('none');

  const effectiveCategory = category === 'Lainnya' ? customCategory.trim() : category;
  const plainContent = useMemo(() => getPlainText(content), [content]);
  const previewInstagramEmbeds = useMemo(() => extractInstagramEmbedsFromHtml(content), [content]);
  const previewSocialLinks = useMemo(() => sanitizePostSocialLinks(socialLinks), [socialLinks]);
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
          socialLinks,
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
  }, [category, content, coverImage, customCategory, eventEndDate, eventStartDate, excerpt, hydrated, recoveryDraft, socialLinks, status, storageKey, title]);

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
    if (hasFullCategoryAccess) {
      setCategory(recoveryDraft.category);
      setCustomCategory(recoveryDraft.customCategory || '');
    } else {
      const candidate =
        recoveryDraft.category === 'Lainnya' ? recoveryDraft.customCategory : recoveryDraft.category;
      const matched = categories.find(
        (c) => c.toLowerCase() === normalizePostCategory(candidate).toLowerCase()
      );
      setCategory(matched || categories[0] || 'Ekstrakurikuler');
      setCustomCategory('');
    }
    if (recoveryDraft.eventStartDate) setEventStartDate(recoveryDraft.eventStartDate);
    if (recoveryDraft.eventEndDate !== undefined) setEventEndDate(recoveryDraft.eventEndDate || '');
    setExcerpt(recoveryDraft.excerpt);
    setCoverImage(recoveryDraft.coverImage);
    setContent(recoveryDraft.content);
    if (Array.isArray(recoveryDraft.socialLinks)) {
      setSocialLinks(recoveryDraft.socialLinks);
    }
    setStatus(recoveryDraft.status);
    setEditorKey((key) => key + 1);
    setRecoveryDraft(null);
    setNotice('Draf lokal berhasil dipulihkan.');
  };

  const uploadCover = async (file: File) => {
    setUploading(true);
    setError('');
    try {
      const prepared = await compressImageForUpload(file);
      const formData = new FormData();
      formData.append('file', prepared);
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

  const applyTemplate = async (tpl: (typeof CONTENT_TEMPLATES)[number]) => {
    setError('');
    if (plainContent.length > 0) {
      const ok = await swalConfirm({
        title: 'Tambahkan Template?',
        text: 'Isi berita sudah ada. Tambahkan template di bawah tulisan Anda?',
        confirmText: 'Ya, Tambahkan',
        icon: 'question',
        variant: 'primary',
      });
      if (!ok) return;
      setContent((prev) => `${prev}\n${tpl.html}`);
    } else {
      setContent(tpl.html);
    }
    if (categories.includes(tpl.suggestedCategory) && !isEditing) {
      setCategory(tpl.suggestedCategory);
    }
    setEditorKey((k) => k + 1);
    setNotice(`Template "${tpl.label}" berhasil ditambahkan ke editor.`);
  };

  const handleInsertInstagramLink = () => {
    setError('');
    const parsed = parseInstagramPostUrl(igLinkInput);
    if (!parsed) {
      setError(
        'Link Instagram tidak valid. Tempel link postingan atau Reels seperti https://www.instagram.com/p/.../ atau https://www.instagram.com/reel/.../'
      );
      return;
    }
    const blockHtml = buildInstagramLinkBlockHtml(parsed);
    setContent((prev) => (prev.trim() ? `${prev}\n${blockHtml}` : blockHtml));
    setEditorKey((k) => k + 1);
    setIgLinkInput('');
    setIgToolTab('none');
    setNotice('Link Instagram disematkan! Tampilan embed resmi akan otomatis muncul di halaman berita.');
  };

  const handleApplyInstagramCaption = () => {
    setError('');
    const formatted = formatInstagramCaptionToHtml(igCaptionInput);
    if (!formatted.html) {
      setError('Tempel caption Instagram terlebih dahulu sebelum dirapikan.');
      return;
    }
    if (!title.trim() && formatted.suggestedTitle) {
      setTitle(formatted.suggestedTitle);
    }
    setContent((prev) => (prev.trim() ? `${prev}\n${formatted.html}` : formatted.html));
    setEditorKey((k) => k + 1);
    setIgCaptionInput('');
    setIgToolTab('none');
    setNotice('Caption Instagram berhasil dirapikan menjadi paragraf artikel.');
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
    if (!canCreateAchievement && isAchievementCategory(effectiveCategory)) {
      setError('Prestasi siswa wajib dilaporkan melalui aplikasi SIMAK DOSMAN.');
      return;
    }
    if (
      !hasFullCategoryAccess &&
      !categories.some((c) => c.toLowerCase() === effectiveCategory.toLowerCase())
    ) {
      setError(
        `Kategori tidak diizinkan. Gunakan: ${categories.join(', ')}. Untuk prestasi siswa, laporkan melalui aplikasi SIMAK DOSMAN.`
      );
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
    if (maxArticlePhotos !== null) {
      const photoCount = countArticlePhotos(content);
      if (photoCount > maxArticlePhotos) {
        setError(
          `Maksimal ${maxArticlePhotos} foto per artikel untuk akun ekstrakurikuler/kontributor (termasuk foto di dalam slideshow). Saat ini terdapat ${photoCount} foto.`
        );
        return;
      }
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
          socialLinks: sanitizePostSocialLinks(socialLinks),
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
      setSocialLinks(parsePostSocialLinks(savedPost.socialLinksJson));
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
        {plainContent || content.includes('data-dosman-slideshow') || content.includes('<video') ? (
          <ArticleHtmlContent html={content} className="wp-content" />
        ) : (
          <p className="rounded-lg border border-dashed border-slate-300 p-6 text-center text-sm text-slate-400">
            Isi berita akan muncul di sini saat Anda mengetik.
          </p>
        )}
        {previewInstagramEmbeds.length > 0 && (
          <InstagramEmbedList embeds={previewInstagramEmbeds} compact />
        )}
        {previewSocialLinks.length > 0 && (
          <PostSocialLinksBox links={previewSocialLinks} unitName={unit || adminUnit} compact />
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

        {adminRole === 'kontributor_siswa' ? (
          <StudentContentSopBanner />
        ) : (
          <div className="rounded-xl border border-slate-200 bg-white/95 px-4 py-3 text-xs text-slate-700 shadow-2xs flex flex-wrap items-start gap-x-6 gap-y-1.5">
            <span className="inline-flex items-center gap-1.5 font-bold text-[#06285a] shrink-0">
              <FileText className="h-3.5 w-3.5 text-[#015F91]" />
              <span>Panduan Gaya Editorial:</span>
            </span>
            <span className="leading-relaxed">
              Gunakan <strong>sentence case</strong> pada judul (hindari huruf kapital semua kecuali akronim resmi), bahasa formal hangat tanpa emoji atau sapaan santai, serta cek ejaan/nama sebelum terbit.
            </span>
          </div>
        )}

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
                    placeholder={
                      adminRole === 'kontributor_siswa'
                        ? 'Contoh: Latihan Gabungan Ekstrakurikuler ... / Kegiatan OSIS ...'
                        : 'Contoh: Siswa SMAN 1 Gianyar Raih Prestasi...'
                    }
                    className="w-full rounded-xl border border-slate-300 px-4 py-3 text-base font-semibold text-[#061A2E] outline-none transition placeholder:font-normal placeholder:text-slate-400 focus:border-[#058fd3] focus:ring-4 focus:ring-sky-100"
                  />
                  <div className="mt-1 text-right text-[11px] text-slate-500">{title.length}/180</div>
                  {(() => {
                    const titleWarnings = getEditorialWarnings(title, { checkAllCaps: true });
                    if (titleWarnings.length === 0) return null;
                    return (
                      <div
                        role="status"
                        className="mt-2 rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-900 space-y-1"
                      >
                        <div className="flex items-center gap-1.5 font-bold">
                          <ShieldAlert className="h-3.5 w-3.5 text-amber-700 shrink-0" />
                          <span>Saran gaya editorial (tidak memblokir penyimpanan):</span>
                        </div>
                        <ul className="list-disc pl-5 space-y-0.5 leading-relaxed">
                          {titleWarnings.map((w) => (
                            <li key={w}>{w}</li>
                          ))}
                        </ul>
                      </div>
                    );
                  })()}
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
                      {hasFullCategoryAccess && <option value="Lainnya">Kategori lainnya...</option>}
                    </select>
                    {hasFullCategoryAccess && (category === 'Lainnya' || customCategory) && (
                      <input
                        value={customCategory}
                        onChange={(event) => setCustomCategory(event.target.value)}
                        maxLength={40}
                        placeholder="Nama kategori"
                        className="mt-2 w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm outline-none focus:border-[#058fd3]"
                      />
                    )}
                    {!hasFullCategoryAccess && (
                      <p className="mt-1.5 rounded-lg border border-sky-200/80 bg-sky-50/70 px-2.5 py-1.5 text-[11px] leading-snug text-slate-600">
                        {isOsisOrMpkUnit(adminUnit) ? (
                          <>
                            Akun OSIS/MPK dapat menggunakan kategori <strong>OSIS</strong>,{' '}
                            <strong>Kegiatan Sekolah</strong>, atau <strong>Ekstrakurikuler</strong>.
                          </>
                        ) : isPembina ? (
                          <>
                            Pembina dapat menggunakan kategori <strong>Ekstrakurikuler</strong> atau{' '}
                            <strong>Kegiatan Sekolah</strong>. Pelaporan Prestasi dilakukan siswa melalui{' '}
                            <strong>SIMAK DOSMAN</strong>.
                          </>
                        ) : (
                          <>
                            Pengelola ekstrakurikuler menggunakan kategori{' '}
                            <strong>Ekstrakurikuler</strong>. Kategori <strong>Kegiatan Sekolah</strong>{' '}
                            khusus untuk Guru, Admin, OSIS, dan MPK.
                          </>
                        )}
                      </p>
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
                  {(() => {
                    const excerptWarnings = getEditorialWarnings(excerpt);
                    if (excerptWarnings.length === 0) return null;
                    return (
                      <div
                        role="status"
                        className="mt-2 rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-900 space-y-1"
                      >
                        <div className="flex items-center gap-1.5 font-bold">
                          <ShieldAlert className="h-3.5 w-3.5 text-amber-700 shrink-0" />
                          <span>Saran gaya editorial ringkasan:</span>
                        </div>
                        <ul className="list-disc pl-5 space-y-0.5 leading-relaxed">
                          {excerptWarnings.map((w) => (
                            <li key={w}>{w}</li>
                          ))}
                        </ul>
                      </div>
                    );
                  })()}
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
              <div className="aspect-[4/3] w-full overflow-hidden rounded-xl border border-slate-200 bg-slate-50">
                {coverImage ? (
                  <img
                    src={coverImage}
                    alt="Pratinjau gambar sampul"
                    className="w-full h-full object-cover object-[50%_25%]"
                  />
                ) : (
                  <div className="grid h-full w-full place-items-center text-sm text-slate-500">Belum ada gambar sampul</div>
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
                {coverImage && (
                  <button
                    type="button"
                    disabled={uploading}
                    onClick={() => setCropOpen(true)}
                    className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-sky-200 bg-sky-50 px-3.5 py-2.5 text-sm font-bold text-[#015F91] hover:bg-sky-100 disabled:opacity-50"
                  >
                    <Crop className="h-4 w-4" />
                    <span>Rotate &amp; Crop</span>
                  </button>
                )}
              </div>
              <p className="mt-2 text-xs text-slate-600 leading-relaxed">
                Standar foto kartu: rasio <strong>4:3</strong> (disarankan lanskap min. 1200×900 px, maks. 12 MB). Gunakan <strong>Rotate &amp; Crop</strong> untuk mengatur titik fokus agar wajah/subjek utama tidak terpotong.
              </p>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-7 space-y-4">
              <div>
                <h2 className="font-bold text-[#061A2E]">Isi konten <span className="text-red-500">*</span></h2>
                <p className="mt-1 text-xs text-slate-500">Gunakan toolbar, template cepat, atau sematkan langsung konten dari Instagram ekstra/OSIS.</p>
              </div>

              {/* Asisten Cepat Kontributor: Template & Instagram */}
              <div className="rounded-xl border border-sky-100 bg-[#F7FBFF] p-3.5 space-y-3">
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="inline-flex items-center gap-1 text-[11px] font-bold uppercase tracking-wider text-[#015F91] mr-1">
                    <Sparkles className="h-3.5 w-3.5 text-[#058fd3]" />
                    <span>Template Cepat:</span>
                  </span>
                  {CONTENT_TEMPLATES.filter((tpl) => {
                    if (tpl.id === 'prestasi' && !canCreateAchievement) return false;
                    if (!hasFullCategoryAccess && tpl.id === 'pengumuman') {
                      return categories.some((c) => c.toLowerCase() === 'pengumuman');
                    }
                    return true;
                  }).map((tpl) => (
                    <button
                      key={tpl.id}
                      type="button"
                      onClick={() => applyTemplate(tpl)}
                      className="rounded-lg border border-sky-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:border-[#058fd3] hover:text-[#015F91] transition"
                    >
                      + {tpl.label}
                    </button>
                  ))}
                </div>

                <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-sky-100">
                  <span className="inline-flex items-center gap-1 text-[11px] font-bold uppercase tracking-wider text-pink-700">
                    <Camera className="h-3.5 w-3.5 text-pink-600" />
                    <span>Dari Instagram:</span>
                  </span>
                  <button
                    type="button"
                    onClick={() => setIgToolTab((cur) => (cur === 'link' ? 'none' : 'link'))}
                    className={`rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition ${
                      igToolTab === 'link'
                        ? 'border-pink-400 bg-pink-600 text-white'
                        : 'border-pink-200 bg-white text-pink-800 hover:bg-pink-50'
                    }`}
                  >
                    Sematkan Link Post/Reels IG
                  </button>
                  <button
                    type="button"
                    onClick={() => setIgToolTab((cur) => (cur === 'caption' ? 'none' : 'caption'))}
                    className={`rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition ${
                      igToolTab === 'caption'
                        ? 'border-pink-400 bg-pink-600 text-white'
                        : 'border-pink-200 bg-white text-pink-800 hover:bg-pink-50'
                    }`}
                  >
                    Rapikan Caption IG
                  </button>
                </div>

                {igToolTab === 'link' && (
                  <div className="rounded-xl border border-pink-200 bg-white p-3 space-y-2">
                    <label className="block text-xs font-semibold text-slate-700">
                      Tempel tautan postingan atau Reels Instagram ekstra/OSIS
                    </label>
                    <div className="flex flex-col sm:flex-row gap-2">
                      <input
                        type="url"
                        value={igLinkInput}
                        onChange={(e) => setIgLinkInput(e.target.value)}
                        placeholder="https://www.instagram.com/p/xxxxx/ atau /reel/xxxxx/"
                        className="min-w-0 flex-1 rounded-lg border border-slate-300 px-3 py-2 text-xs outline-none focus:border-pink-500"
                      />
                      <button
                        type="button"
                        onClick={handleInsertInstagramLink}
                        className="rounded-lg bg-pink-600 px-3.5 py-2 text-xs font-bold text-white hover:bg-pink-700 transition shrink-0"
                      >
                        Sematkan ke Berita
                      </button>
                    </div>
                    <p className="text-[11px] text-slate-500">
                      Postingan IG otomatis tampil sebagai embed resmi di halaman berita tanpa perlu mengunggah ulang video.
                    </p>
                  </div>
                )}

                {igToolTab === 'caption' && (
                  <div className="rounded-xl border border-pink-200 bg-white p-3 space-y-2">
                    <label className="block text-xs font-semibold text-slate-700">
                      Salin &amp; tempel caption dari Instagram, lalu klik Rapikan
                    </label>
                    <textarea
                      rows={4}
                      value={igCaptionInput}
                      onChange={(e) => setIgCaptionInput(e.target.value)}
                      placeholder="Tempel caption Instagram Anda di sini..."
                      className="w-full rounded-lg border border-slate-300 p-2.5 text-xs outline-none focus:border-pink-500"
                    />
                    <div className="flex justify-end">
                      <button
                        type="button"
                        onClick={handleApplyInstagramCaption}
                        className="rounded-lg bg-pink-600 px-3.5 py-2 text-xs font-bold text-white hover:bg-pink-700 transition"
                      >
                        Rapikan ke Artikel
                      </button>
                    </div>
                  </div>
                )}
              </div>

              <RichTextEditor
                value={content}
                onChange={setContent}
                resetKey={`${postId ?? 'new'}-${editorKey}`}
                maxPhotos={maxArticlePhotos}
                onUploadImage={async (file) => {
                  try {
                    const prepared = await compressImageForUpload(file);
                    const formData = new FormData();
                    formData.append('file', prepared);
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

            <PostSocialLinksEditor links={socialLinks} onChange={setSocialLinks} />

            {/* Checklist Kelengkapan & Etika Privasi */}
            <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm space-y-2.5">
              <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs">
                <span className={`inline-flex items-center gap-1 font-semibold ${title.trim() ? 'text-emerald-700' : 'text-slate-400'}`}>
                  <CheckCircle2 className="h-3.5 w-3.5" /> Judul jelas
                </span>
                <span className={`inline-flex items-center gap-1 font-semibold ${eventStartDate ? 'text-emerald-700' : 'text-slate-400'}`}>
                  <CheckCircle2 className="h-3.5 w-3.5" /> Tanggal kegiatan
                </span>
                <span className={`inline-flex items-center gap-1 font-semibold ${coverImage ? 'text-emerald-700' : 'text-slate-400'}`}>
                  <CheckCircle2 className="h-3.5 w-3.5" /> Foto sampul
                </span>
                <span className={`inline-flex items-center gap-1 font-semibold ${plainContent ? 'text-emerald-700' : 'text-slate-400'}`}>
                  <CheckCircle2 className="h-3.5 w-3.5" /> Isi berita
                </span>
              </div>
              <div className="flex items-start gap-2 rounded-lg bg-amber-50/80 border border-amber-200/70 px-3 py-2 text-[11.5px] text-amber-900">
                <ShieldAlert className="h-4 w-4 text-amber-600 shrink-0 mt-0.5" />
                <span>
                  Pastikan teks dan foto tidak memuat data pribadi sensitif (seperti NIK, NISN, atau nomor HP pribadi siswa).
                </span>
              </div>
            </div>

            <div className="flex flex-col gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:flex-row sm:items-center sm:justify-between sm:p-5">
              <div className="flex flex-wrap items-center justify-center gap-3 sm:justify-start">
                <Link href={basePath} className="text-center text-sm font-semibold text-slate-500 hover:text-[#058fd3]">
                  {canApprove ? 'Batal dan kembali ke CMS' : 'Batal dan kembali ke Portal'}
                </Link>
                {!canApprove && postId && initialPost?.status !== 'published' && (
                  <button
                    type="button"
                    disabled={deleting || saving || uploading}
                    onClick={async () => {
                      const confirmed = await swalConfirm({
                        title: 'Hapus Permanen Artikel?',
                        text: 'Yakin ingin menghapus artikel ini secara permanen? Artikel yang dihapus tidak dapat dikembalikan.',
                        confirmText: 'Ya, Hapus Permanen',
                        icon: 'warning',
                        variant: 'danger',
                      });
                      if (!confirmed) {
                        return;
                      }
                      setDeleting(true);
                      setError('');
                      try {
                        const res = await fetch(`/api/posts/${postId}`, {
                          method: 'DELETE',
                          headers: { 'Content-Type': 'application/json' },
                          body: JSON.stringify({}),
                        });
                        const data = await res.json().catch(() => ({}));
                        if (!res.ok) {
                          setError(data.error || 'Gagal menghapus artikel.');
                          return;
                        }
                        try {
                          window.localStorage.removeItem(storageKey);
                        } catch {
                          // ignore storage error
                        }
                        router.push(basePath);
                        router.refresh();
                      } catch {
                        setError('Gagal menghapus artikel. Coba lagi.');
                      } finally {
                        setDeleting(false);
                      }
                    }}
                    className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm font-bold text-red-700 transition hover:bg-red-100 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    {deleting ? <LoaderCircle className="h-4 w-4 animate-spin" /> : <Trash2 className="h-4 w-4" />}
                    {deleting ? 'Menghapus...' : 'Hapus artikel'}
                  </button>
                )}
              </div>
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
      {cropOpen && coverImage && (
        <ImageCropRotateModal
          imageSrc={coverImage}
          title="Rotate & Crop Gambar Sampul"
          defaultAspect="4:3"
          onClose={() => setCropOpen(false)}
          onApply={async (editedFile) => {
            await uploadCover(editedFile);
            setCropOpen(false);
          }}
        />
      )}
    </div>
  );
}
