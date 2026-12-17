'use client';

import React, { useState } from 'react';
import { Check, Crop, Eye, Pencil, Trash2, X, ZoomIn } from 'lucide-react';
import { swalError, swalWarning } from '@/lib/swal';
import RichTextEditor from '@/components/RichTextEditor';
import ArticleHtmlContent from '@/components/ArticleHtmlContent';
import PostSocialLinksBox from '@/components/PostSocialLinksBox';
import PostSocialLinksEditor from '@/components/PostSocialLinksEditor';
import ImageCropRotateModal from '@/components/ImageCropRotateModal';
import type { GalleryDTO, PostDTO } from '@/lib/data';
import { formatEventDateRange, toDateInputValue } from '@/lib/eventDate';
import { countArticlePhotos } from '@/lib/slideshow';
import {
  parsePostSocialLinks,
  sanitizePostSocialLinks,
  type PostSocialLink,
} from '@/lib/postSocialLinks';

const DELETE_CONFIRM_TEXT = 'delete artikel';

function formatSubmittedAt(iso?: string | null) {
  if (!iso) return '-';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '-';
  return date.toLocaleString('id-ID', { dateStyle: 'medium', timeStyle: 'short' });
}

export default function StudentArticleReviewPanel({
  post,
  galleries,
  categories,
  maxPhotos = null,
  onClose,
  onSaved,
  onDeleted,
  onZoomImage,
  onUploadImage,
}: {
  post: PostDTO;
  galleries: GalleryDTO[];
  categories: string[];
  maxPhotos?: number | null;
  onClose: () => void;
  onSaved: (post: PostDTO, message: string) => void;
  onDeleted: (id: number) => void;
  onZoomImage: (url: string, title: string) => void;
  onUploadImage: (file: File) => Promise<string | null>;
}) {
  const [mode, setMode] = useState<'preview' | 'edit'>('preview');
  const [title, setTitle] = useState(post.title);
  const [category, setCategory] = useState(post.category);
  const [excerpt, setExcerpt] = useState(post.excerpt || '');
  const [content, setContent] = useState(post.content || '');
  const [socialLinks, setSocialLinks] = useState<PostSocialLink[]>(() =>
    parsePostSocialLinks(post.socialLinksJson)
  );
  const [coverImage, setCoverImage] = useState(post.coverImage);
  const [eventStartDate, setEventStartDate] = useState(
    toDateInputValue(post.eventStartDate || post.publishedAt)
  );
  const [eventEndDate, setEventEndDate] = useState(toDateInputValue(post.eventEndDate));
  const [editorKey, setEditorKey] = useState(0);
  const [askRevision, setAskRevision] = useState(false);
  const [reviewNote, setReviewNote] = useState('');
  const [askDelete, setAskDelete] = useState(false);
  const [confirmText, setConfirmText] = useState('');
  const [cropCoverOpen, setCropCoverOpen] = useState(false);
  const [busy, setBusy] = useState(false);

  const categoryOptions = categories.some((item) => item.toLowerCase() === category.toLowerCase())
    ? categories
    : [...categories, category];
  const deleteReady = confirmText.toLowerCase() === DELETE_CONFIRM_TEXT;
  const relatedPhotos = galleries.filter((item) => item.postId === post.id && item.imageUrl);

  const payload = (status: 'published' | 'pending' | 'rejected', note?: string) => ({
    title,
    category,
    excerpt,
    content,
    socialLinks: sanitizePostSocialLinks(socialLinks),
    coverImage,
    eventStartDate: eventStartDate || null,
    eventEndDate: eventEndDate || null,
    status,
    ...(note !== undefined ? { reviewNote: note } : {}),
  });

  const submit = async (status: 'published' | 'pending' | 'rejected', note?: string) => {
    if (!title.trim()) {
      void swalWarning('Judul artikel wajib diisi.');
      return;
    }
    if (!content.replace(/<[^>]+>/g, '').trim() && !/<img\b/i.test(content)) {
      void swalWarning('Isi artikel wajib diisi.');
      return;
    }
    if (maxPhotos != null && content !== post.content) {
      const photoCount = countArticlePhotos(content);
      if (photoCount > maxPhotos) {
        void swalWarning(
          `Maksimal ${maxPhotos} foto per artikel untuk akun ekstrakurikuler/kontributor (termasuk foto di dalam slideshow). Saat ini terdapat ${photoCount} foto.`
        );
        return;
      }
    }
    if (status === 'rejected' && (note || '').trim().length < 5) {
      void swalWarning('Catatan revisi untuk siswa wajib diisi minimal 5 karakter.');
      return;
    }
    setBusy(true);
    try {
      const res = await fetch(`/api/posts/${post.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload(status, note)),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        void swalError(data.error || 'Gagal menyimpan review artikel');
        return;
      }
      const message =
        status === 'published'
          ? 'Artikel diterbitkan dan sudah tayang'
          : status === 'rejected'
            ? 'Artikel dikembalikan ke siswa beserta catatan revisi'
            : 'Perubahan disimpan. Artikel tetap menunggu review';
      onSaved(data.post, message);
    } catch (error) {
      void swalError(error instanceof Error ? `Gagal menyimpan review artikel: ${error.message}` : 'Gagal menyimpan review artikel');
    } finally {
      setBusy(false);
    }
  };

  const remove = async () => {
    if (!deleteReady) return;
    setBusy(true);
    try {
      const res = await fetch(`/api/posts/${post.id}`, {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ confirmText: confirmText.trim() }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        void swalError(data.error || 'Gagal menghapus artikel');
        return;
      }
      onDeleted(post.id);
    } catch (error) {
      void swalError(error instanceof Error ? `Gagal menghapus artikel: ${error.message}` : 'Gagal menghapus artikel');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="fixed inset-0 z-40 bg-slate-950/60 flex items-end sm:items-center justify-center sm:p-4">
      <div className="bg-white w-full max-w-5xl h-[100vh] sm:h-auto sm:max-h-[92vh] sm:rounded-2xl shadow-2xl border border-slate-200 flex flex-col">
        <div className="px-4 sm:px-5 py-3 border-b border-slate-200 flex items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="text-[11px] font-bold uppercase tracking-wide text-[#058fd3]">
              Review &amp; Edit Artikel Siswa
            </p>
            <h2 className="font-bold text-[#16163f] text-base sm:text-lg leading-snug">{post.title}</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 shrink-0"
            aria-label="Tutup panel review"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-4 sm:px-5 py-4 space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-[7.5rem_1fr] gap-3 rounded-xl border border-slate-200 bg-slate-50 p-3">
            <div className="space-y-1.5">
              <button
                type="button"
                onClick={() => coverImage && onZoomImage(coverImage, title || post.title)}
                className="relative rounded-lg overflow-hidden bg-white border border-slate-200 hover:ring-2 hover:ring-[#058fd3]/30 w-full block"
                title="Klik untuk memperbesar cover"
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={coverImage} alt={title} className="w-full h-24 object-cover" />
                <span className="absolute bottom-1 right-1 inline-flex items-center gap-1 rounded bg-slate-900/75 text-white text-[10px] font-bold px-1.5 py-0.5">
                  <ZoomIn className="w-3 h-3" />
                  Zoom
                </span>
              </button>
              {coverImage && (
                <button
                  type="button"
                  onClick={() => setCropCoverOpen(true)}
                  className="w-full inline-flex items-center justify-center gap-1 rounded-lg border border-sky-200 bg-sky-50 hover:bg-sky-100 text-[#015F91] px-2 py-1 text-[11px] font-bold"
                >
                  <Crop className="w-3 h-3" />
                  <span>Rotate &amp; Crop</span>
                </button>
              )}
            </div>
            <dl className="grid grid-cols-1 sm:grid-cols-2 gap-x-4 gap-y-1 text-xs text-slate-600">
              <div>
                <dt className="text-[10px] uppercase tracking-wide text-slate-400">Nama Siswa</dt>
                <dd className="font-semibold text-[#16163f]">{post.authorName || 'Kontributor'}</dd>
              </div>
              <div>
                <dt className="text-[10px] uppercase tracking-wide text-slate-400">Unit / Ekstra</dt>
                <dd className="font-semibold text-[#16163f]">{post.unit || '-'}</dd>
              </div>
              <div>
                <dt className="text-[10px] uppercase tracking-wide text-slate-400">Tanggal Pengajuan</dt>
                <dd className="font-semibold text-[#16163f]">
                  {formatSubmittedAt(post.createdAt || post.publishedAt)}
                </dd>
              </div>
              <div>
                <dt className="text-[10px] uppercase tracking-wide text-slate-400">Tanggal Kegiatan</dt>
                <dd className="font-semibold text-[#16163f]">
                  {formatEventDateRange(post.eventStartDate, post.eventEndDate, post.publishedAt)}
                </dd>
              </div>
            </dl>
          </div>

          <div className="inline-flex rounded-lg border border-slate-200 p-0.5 bg-slate-50">
            <button
              type="button"
              onClick={() => setMode('preview')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-bold ${
                mode === 'preview' ? 'bg-white text-[#16163f] shadow-sm' : 'text-slate-500'
              }`}
            >
              <Eye className="w-3.5 h-3.5" />
              Pratinjau
            </button>
            <button
              type="button"
              onClick={() => setMode('edit')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-bold ${
                mode === 'edit' ? 'bg-white text-[#16163f] shadow-sm' : 'text-slate-500'
              }`}
            >
              <Pencil className="w-3.5 h-3.5" />
              Edit Langsung
            </button>
          </div>

          {mode === 'preview' ? (
            <div className="space-y-3">
              <div>
                <p className="text-[11px] font-bold text-[#058fd3]">{category}</p>
                <h3 className="text-xl font-bold text-[#16163f]">{title}</h3>
                {excerpt && <p className="mt-1 text-sm text-slate-600">{excerpt}</p>}
              </div>
              <ArticleHtmlContent
                html={content}
                className="wp-content dosman-page-content text-sm"
              />
              {sanitizePostSocialLinks(socialLinks).length > 0 && (
                <PostSocialLinksBox
                  links={sanitizePostSocialLinks(socialLinks)}
                  unitName={post.unit}
                  compact
                />
              )}
              {relatedPhotos.length > 0 && (
                <div className="space-y-2">
                  <p className="text-xs font-bold text-[#16163f]">
                    Galeri foto terkait ({relatedPhotos.length})
                  </p>
                  <div className="grid grid-cols-3 sm:grid-cols-5 gap-2">
                    {relatedPhotos.map((photo) => (
                      <button
                        key={photo.id}
                        type="button"
                        onClick={() => onZoomImage(photo.imageUrl, photo.title || title)}
                        className="rounded-lg overflow-hidden border border-slate-200 hover:ring-2 hover:ring-[#058fd3]/30"
                      >
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img src={photo.imageUrl} alt={photo.title} className="w-full h-20 object-cover" />
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
          ) : (
            <div className="space-y-3">
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">Judul</label>
                <input
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm"
                />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">Kategori</label>
                  <select
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                    className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm bg-white"
                  >
                    {categoryOptions.map((item) => (
                      <option key={item} value={item}>
                        {item}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">Ringkasan</label>
                  <input
                    value={excerpt}
                    onChange={(e) => setExcerpt(e.target.value)}
                    className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm"
                  />
                </div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">Tanggal Kegiatan</label>
                  <input
                    type="date"
                    value={eventStartDate}
                    onChange={(e) => setEventStartDate(e.target.value)}
                    className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">Tanggal Selesai</label>
                  <input
                    type="date"
                    min={eventStartDate || undefined}
                    value={eventEndDate}
                    onChange={(e) => setEventEndDate(e.target.value)}
                    className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">Cover</label>
                <div className="flex gap-2">
                  <input
                    value={coverImage}
                    onChange={(e) => setCoverImage(e.target.value)}
                    className="flex-1 border border-slate-300 rounded-lg px-3 py-2 text-xs"
                  />
                  <label className="cursor-pointer inline-flex items-center px-3 py-2 rounded-lg bg-slate-100 border border-slate-300 text-xs font-semibold shrink-0">
                    Upload
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        e.target.value = '';
                        if (!file) return;
                        void onUploadImage(file).then((url) => {
                          if (url) setCoverImage(url);
                        });
                      }}
                    />
                  </label>
                  {coverImage && (
                    <button
                      type="button"
                      onClick={() => setCropCoverOpen(true)}
                      className="inline-flex items-center gap-1 px-3 py-2 rounded-lg bg-sky-50 hover:bg-sky-100 border border-sky-200 text-[#015F91] text-xs font-bold shrink-0"
                    >
                      <Crop className="w-3.5 h-3.5" />
                      <span>Rotate &amp; Crop</span>
                    </button>
                  )}
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">Isi Artikel</label>
                <RichTextEditor
                  value={content}
                  onChange={setContent}
                  resetKey={`${post.id}-${editorKey}`}
                  onUploadImage={onUploadImage}
                  maxPhotos={maxPhotos}
                  placeholder="Perbaiki isi artikel siswa di sini..."
                />
                <button
                  type="button"
                  onClick={() => setEditorKey((key) => key + 1)}
                  className="mt-1 text-[11px] text-slate-400"
                >
                  Muat ulang editor
                </button>
              </div>
              <PostSocialLinksEditor links={socialLinks} onChange={setSocialLinks} compact />
            </div>
          )}

        </div>

        <div className="px-4 sm:px-5 py-3 border-t border-slate-200 space-y-3">
          {askRevision && (
            <div className="rounded-xl border border-amber-300 bg-amber-50 p-3 space-y-2">
              <label htmlFor="student-review-note" className="block text-xs font-bold text-amber-900">
                Catatan Revisi untuk Siswa
              </label>
              <textarea
                id="student-review-note"
                autoFocus
                rows={3}
                value={reviewNote}
                onChange={(e) => setReviewNote(e.target.value)}
                placeholder="Tulis perbaikan yang wajib dilakukan siswa, minimal 5 karakter."
                className="w-full border border-amber-300 rounded-lg px-3 py-2 text-sm bg-white"
              />
              <div className="flex justify-end">
                <button
                  type="button"
                  disabled={busy || reviewNote.trim().length < 5}
                  onClick={() => void submit('rejected', reviewNote.trim())}
                  className="px-3 py-2 rounded-lg bg-amber-600 hover:bg-amber-700 text-white text-xs font-bold disabled:opacity-50"
                >
                  Simpan &amp; Kembalikan ke Siswa
                </button>
              </div>
            </div>
          )}

          {askDelete && (
            <div className="rounded-xl border border-red-300 bg-red-50 p-3 space-y-2">
              <p className="text-xs text-red-800">
                Ketik persis <strong>delete artikel</strong> untuk menghapus permanen. Tombol hapus tetap terkunci sebelum teks cocok.
              </p>
              <input
                value={confirmText}
                onChange={(e) => setConfirmText(e.target.value)}
                placeholder="delete artikel"
                className="w-full border border-red-300 rounded-lg px-3 py-2 text-sm bg-white"
                autoComplete="off"
              />
              <div className="flex justify-end">
                <button
                  type="button"
                  disabled={busy || !deleteReady}
                  onClick={() => void remove()}
                  className="px-3 py-2 rounded-lg bg-red-600 hover:bg-red-700 text-white text-xs font-bold disabled:opacity-50"
                >
                  Hapus Permanen
                </button>
              </div>
            </div>
          )}

          <div className="flex flex-col sm:flex-row sm:items-center gap-2">
            <button
              type="button"
              disabled={busy}
              onClick={() => void submit('published', '')}
              className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold disabled:opacity-50"
            >
              <Check className="w-3.5 h-3.5" />
              Terbitkan Artikel
            </button>
            <button
              type="button"
              disabled={busy}
              onClick={() => {
                setAskDelete(false);
                setAskRevision((open) => !open);
              }}
              className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-lg bg-amber-500 hover:bg-amber-600 text-white text-xs font-bold disabled:opacity-50"
            >
              Kembalikan / Minta Revisi
            </button>
            <button
              type="button"
              disabled={busy}
              onClick={() => {
                setAskRevision(false);
                setAskDelete((open) => !open);
                setConfirmText('');
              }}
              className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-lg bg-red-600 hover:bg-red-700 text-white text-xs font-bold disabled:opacity-50"
            >
              <Trash2 className="w-3.5 h-3.5" />
              Hapus Artikel
            </button>
            {(post.status === 'pending' || post.status === 'rejected') && (
              <button
                type="button"
                disabled={busy}
                onClick={() =>
                  void submit(
                    post.status === 'rejected' ? 'rejected' : 'pending',
                    post.status === 'rejected' ? post.reviewNote || '' : undefined
                  )
                }
                className="sm:ml-auto px-3.5 py-2 rounded-lg border border-slate-300 text-slate-700 text-xs font-bold hover:bg-slate-50 disabled:opacity-50"
              >
                Simpan Perubahan
                {post.status === 'pending' ? ' (tetap menunggu review)' : ' (tetap perlu revisi)'}
              </button>
            )}
          </div>
        </div>
      </div>
      {cropCoverOpen && coverImage && (
        <ImageCropRotateModal
          imageSrc={coverImage}
          title={`Rotate & Crop Cover: ${title || post.title}`}
          defaultAspect="16:9"
          onClose={() => setCropCoverOpen(false)}
          onApply={async (editedFile) => {
            const url = await onUploadImage(editedFile);
            if (url) {
              setCoverImage(url);
              setCropCoverOpen(false);
            }
          }}
        />
      )}
    </div>
  );
}
