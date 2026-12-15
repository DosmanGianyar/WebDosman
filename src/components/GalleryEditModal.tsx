'use client';

import React, { useState } from 'react';
import { X, Upload, Save, Loader2, ImageIcon, Crop } from 'lucide-react';
import type { GalleryDTO } from '@/lib/data';
import ImageCropRotateModal from '@/components/ImageCropRotateModal';

interface PostOption {
  id: number;
  title: string;
  status: string;
}

interface GalleryEditModalProps {
  item: GalleryDTO;
  canApprove: boolean;
  albumOptions: string[];
  postOptions?: PostOption[];
  uploadFile: (file: File) => Promise<string | null>;
  onClose: () => void;
  onSaved: (item: GalleryDTO) => void;
}

function toDateInput(iso: string): string {
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? '' : d.toISOString().slice(0, 10);
}

export default function GalleryEditModal({
  item,
  canApprove,
  albumOptions,
  postOptions = [],
  uploadFile,
  onClose,
  onSaved,
}: GalleryEditModalProps) {
  const inOptions = albumOptions.includes(item.album);
  const [title, setTitle] = useState(item.title);
  const [postId, setPostId] = useState(item.postId ? String(item.postId) : '');
  const [albumChoice, setAlbumChoice] = useState(inOptions ? item.album : '__custom__');
  const [customAlbum, setCustomAlbum] = useState(inOptions ? '' : item.album);
  const [year, setYear] = useState(item.year);
  const [eventDate, setEventDate] = useState(toDateInput(item.eventDate));
  const [sortOrder, setSortOrder] = useState(item.sortOrder);
  const [imageUrl, setImageUrl] = useState(item.imageUrl);
  const [status, setStatus] = useState(item.status);
  const [reviewNote, setReviewNote] = useState(item.reviewNote || '');
  const [uploading, setUploading] = useState(false);
  const [cropOpen, setCropOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const handleReplaceImage = async (file: File) => {
    setUploading(true);
    try {
      const url = await uploadFile(file);
      if (url) setImageUrl(url);
    } finally {
      setUploading(false);
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSaving(true);
    try {
      const album = albumChoice === '__custom__' ? customAlbum.trim() : albumChoice;
      const res = await fetch(`/api/gallery/${item.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title,
          album: album || item.album,
          year,
          eventDate: eventDate || undefined,
          sortOrder,
          imageUrl,
          postId: postId ? Number(postId) : null,
          ...(canApprove ? { status, reviewNote } : {}),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Gagal menyimpan perubahan foto');
        return;
      }
      onSaved(data.item as GalleryDTO);
    } finally {
      setSaving(false);
    }
  };

  const labelCls = 'block text-xs font-semibold text-slate-600 mb-1';
  const inputCls = 'w-full border border-slate-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-[#058fd3]';

  return (
    <>
      <div
        className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4"
        onClick={onClose}
      >
      <form
        onSubmit={handleSave}
        onClick={(e) => e.stopPropagation()}
        className="bg-white rounded-2xl shadow-2xl w-full max-w-3xl max-h-[92vh] overflow-y-auto"
      >
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200 sticky top-0 bg-white z-10">
          <div>
            <h2 className="font-bold text-lg text-[#16163f]">Edit Detail Foto</h2>
            <p className="text-xs text-slate-500">Ubah nama, ekskul, tanggal, urutan, atau ganti file fotonya.</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup"
            className="p-2 rounded-lg text-slate-500 hover:bg-slate-100"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 grid grid-cols-1 md:grid-cols-5 gap-6">
          {/* Foto */}
          <div className="md:col-span-2 space-y-3">
            <div className="aspect-[4/3] rounded-xl overflow-hidden border border-slate-200 bg-slate-100 flex items-center justify-center">
              {imageUrl ? (
                <img src={imageUrl} alt={title} className="w-full h-full object-contain" />
              ) : (
                <ImageIcon className="w-8 h-8 text-slate-300" />
              )}
            </div>
            <label className="cursor-pointer w-full inline-flex items-center justify-center gap-2 bg-[#F4F9FF] hover:bg-sky-100 text-[#015F91] px-3 py-2.5 rounded-xl text-xs font-bold border border-dashed border-[#058fd3]/50 transition-colors">
              {uploading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Upload className="w-4 h-4" />}
              <span>{uploading ? 'Mengunggah...' : 'Ganti File Foto'}</span>
              <input
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  e.target.value = '';
                  if (f) void handleReplaceImage(f);
                }}
              />
            </label>
            {canApprove && imageUrl && (
              <button
                type="button"
                disabled={uploading || saving}
                onClick={() => setCropOpen(true)}
                className="w-full inline-flex items-center justify-center gap-2 bg-sky-50 hover:bg-sky-100 text-[#015F91] px-3 py-2 rounded-xl text-xs font-bold border border-sky-200 transition-colors disabled:opacity-50"
              >
                <Crop className="w-4 h-4" />
                <span>Rotate &amp; Crop Foto</span>
              </button>
            )}
            <div>
              <label className={labelCls}>Alamat Foto (URL)</label>
              <input
                type="text"
                value={imageUrl}
                onChange={(e) => setImageUrl(e.target.value)}
                className={`${inputCls} text-xs`}
              />
            </div>
          </div>

          {/* Detail */}
          <div className="md:col-span-3 space-y-4">
            <div>
              <label className={labelCls}>Tautkan ke Konten / Artikel (Opsional)</label>
              <select
                value={postId}
                onChange={(e) => setPostId(e.target.value)}
                className={inputCls}
              >
                <option value="">— Tidak ditautkan (Galeri berdiri sendiri) —</option>
                {postOptions.map((p) => (
                  <option key={p.id} value={String(p.id)}>
                    {p.title}
                    {p.status !== 'published'
                      ? ` (${p.status === 'pending' ? 'Menunggu' : p.status === 'rejected' ? 'Revisi' : 'Draf'})`
                      : ''}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className={labelCls}>Nama / Judul Foto</label>
              <input
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className={inputCls}
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className={labelCls}>Ekskul / Album</label>
                <select
                  value={albumChoice}
                  onChange={(e) => setAlbumChoice(e.target.value)}
                  className={inputCls}
                >
                  {albumOptions.map((opt) => (
                    <option key={opt} value={opt}>
                      {opt}
                    </option>
                  ))}
                  <option value="__custom__">+ Lainnya...</option>
                </select>
              </div>
              <div>
                <label className={labelCls}>Tahun Terbit</label>
                <input
                  type="number"
                  min={2000}
                  max={2100}
                  required
                  value={year}
                  onChange={(e) => setYear(Number(e.target.value) || item.year)}
                  className={inputCls}
                />
              </div>
            </div>

            {albumChoice === '__custom__' && (
              <div>
                <label className={labelCls}>Nama Ekskul / Album Baru</label>
                <input
                  type="text"
                  required
                  value={customAlbum}
                  onChange={(e) => setCustomAlbum(e.target.value)}
                  className={inputCls}
                />
              </div>
            )}

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className={labelCls}>Tanggal Kegiatan</label>
                <input
                  type="date"
                  value={eventDate}
                  onChange={(e) => {
                    setEventDate(e.target.value);
                    const y = Number(e.target.value.slice(0, 4));
                    if (y >= 2000 && y <= 2100) setYear(y);
                  }}
                  className={inputCls}
                />
              </div>
              <div>
                <label className={labelCls}>Urutan Tampil</label>
                <input
                  type="number"
                  value={sortOrder}
                  onChange={(e) => setSortOrder(Number(e.target.value) || 0)}
                  className={inputCls}
                />
              </div>
            </div>

            {canApprove && (
              <div className="space-y-3 pt-3 border-t border-slate-100">
                <div>
                  <label className={labelCls}>Status Tayang</label>
                  <select value={status} onChange={(e) => setStatus(e.target.value)} className={inputCls}>
                    <option value="published">Tayang di Website</option>
                    <option value="pending">Menunggu Persetujuan</option>
                    <option value="rejected">Dikembalikan (Perlu Revisi)</option>
                  </select>
                </div>
                {status === 'rejected' && (
                  <div>
                    <label className={labelCls}>Catatan Revisi untuk Siswa</label>
                    <input
                      type="text"
                      value={reviewNote}
                      onChange={(e) => setReviewNote(e.target.value)}
                      className={inputCls}
                      placeholder="Contoh: Foto kurang jelas, mohon ganti."
                    />
                  </div>
                )}
              </div>
            )}

            {item.authorName && (
              <p className="text-[11px] text-slate-400">
                Diunggah oleh {item.authorName}
                {item.reviewedBy ? ` • Ditinjau oleh ${item.reviewedBy}` : ''}
              </p>
            )}
          </div>
        </div>

        {error && (
          <div className="mx-6 mb-2 rounded-lg bg-red-50 border border-red-200 text-red-700 text-xs px-3 py-2">
            {error}
          </div>
        )}

        <div className="flex items-center justify-end gap-2 px-6 py-4 border-t border-slate-200 sticky bottom-0 bg-white">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-lg text-sm font-semibold text-slate-600 hover:bg-slate-100"
          >
            Batal
          </button>
          <button
            type="submit"
            disabled={saving || uploading}
            className="inline-flex items-center gap-2 px-5 py-2 rounded-lg bg-[#058fd3] hover:bg-[#16163f] text-white text-sm font-semibold disabled:opacity-60"
          >
            {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
            <span>{saving ? 'Menyimpan...' : 'Simpan Perubahan'}</span>
          </button>
        </div>
      </form>
      </div>
      {cropOpen && imageUrl && (
        <ImageCropRotateModal
          imageSrc={imageUrl}
          title={`Rotate & Crop Foto: ${title || item.title}`}
          defaultAspect="4:3"
          onClose={() => setCropOpen(false)}
          onApply={async (editedFile) => {
            await handleReplaceImage(editedFile);
            setCropOpen(false);
          }}
        />
      )}
    </>
  );
}
