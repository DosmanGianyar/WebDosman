'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import {
  Calendar,
  Camera,
  Check,
  CheckCircle2,
  Edit3,
  ExternalLink,
  Link2,
  Loader2,
  RotateCcw,
  Search,
  Trash2,
  ZoomIn,
} from 'lucide-react';
import type { GalleryDTO } from '@/lib/data';

interface GalleryApprovalTabProps {
  galleries: GalleryDTO[];
  isPembina: boolean;
  studentUnits: string[];
  moderatingKey: string | null;
  onModerate: (item: GalleryDTO, status: 'published' | 'rejected', note?: string) => Promise<void>;
  onBulkApprove: (items: GalleryDTO[]) => Promise<void>;
  onEdit: (item: GalleryDTO) => void;
  onDelete: (id: number) => Promise<void>;
  onZoomImage: (url: string, title: string) => void;
}

/** Halaman persetujuan foto galeri siswa dengan filter tahun terbit, ekskul, dan grid 4 kolom. */
export default function GalleryApprovalTab({
  galleries,
  isPembina,
  studentUnits,
  moderatingKey,
  onModerate,
  onBulkApprove,
  onEdit,
  onDelete,
  onZoomImage,
}: GalleryApprovalTabProps) {
  const [statusFilter, setStatusFilter] = useState<'pending' | 'rejected'>('pending');
  const [selectedYear, setSelectedYear] = useState<number | 'all'>('all');
  const [selectedAlbum, setSelectedAlbum] = useState<string>('Semua');
  const [searchQuery, setSearchQuery] = useState('');
  const [rejectingId, setRejectingId] = useState<number | null>(null);
  const [rejectNote, setRejectNote] = useState('');
  const [bulkApproving, setBulkApproving] = useState(false);

  const pendingList = useMemo(
    () => galleries.filter((g) => g.status === 'pending'),
    [galleries]
  );
  const rejectedList = useMemo(
    () => galleries.filter((g) => g.status === 'rejected'),
    [galleries]
  );

  const statusList = statusFilter === 'pending' ? pendingList : rejectedList;

  const yearCounts = useMemo(() => {
    const counts = new Map<number, number>();
    for (const item of statusList) {
      counts.set(item.year, (counts.get(item.year) || 0) + 1);
    }
    return Array.from(counts.entries()).sort((a, b) => b[0] - a[0]);
  }, [statusList]);

  const effectiveYear =
    selectedYear === 'all' || yearCounts.some(([y]) => y === selectedYear)
      ? selectedYear
      : 'all';

  const yearFiltered = useMemo(
    () =>
      effectiveYear === 'all'
        ? statusList
        : statusList.filter((item) => item.year === effectiveYear),
    [statusList, effectiveYear]
  );

  const albumCounts = useMemo(() => {
    const counts = new Map<string, number>();
    for (const item of yearFiltered) {
      const album = item.album?.trim() || 'Lainnya';
      counts.set(album, (counts.get(album) || 0) + 1);
    }
    return Array.from(counts.entries()).sort((a, b) => a[0].localeCompare(b[0], 'id'));
  }, [yearFiltered]);

  const effectiveAlbum =
    selectedAlbum === 'Semua' || albumCounts.some(([album]) => album === selectedAlbum)
      ? selectedAlbum
      : 'Semua';

  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return yearFiltered.filter((item) => {
      const album = item.album?.trim() || 'Lainnya';
      if (effectiveAlbum !== 'Semua' && album !== effectiveAlbum) return false;
      if (!q) return true;
      return (
        item.title.toLowerCase().includes(q) ||
        album.toLowerCase().includes(q) ||
        (item.authorName || '').toLowerCase().includes(q) ||
        (item.postTitle || '').toLowerCase().includes(q)
      );
    });
  }, [yearFiltered, effectiveAlbum, searchQuery]);

  const handleBulkApprove = async () => {
    if (bulkApproving || filtered.length === 0) return;
    const confirmed = confirm(
      `Setujui dan tayangkan ${filtered.length} foto galeri yang sedang ditampilkan?`
    );
    if (!confirmed) return;
    setBulkApproving(true);
    try {
      await onBulkApprove(filtered);
      setRejectingId(null);
      setRejectNote('');
    } finally {
      setBulkApproving(false);
    }
  };

  return (
    <div className="space-y-5">
      {/* Header Bagian */}
      <div className="bg-white rounded-2xl border border-slate-200 p-5 sm:p-6 shadow-sm space-y-5">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div className="space-y-2 min-w-0">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-bold uppercase tracking-wider bg-sky-50 text-[#058fd3] border border-sky-200">
              <Camera className="w-3.5 h-3.5" />
              <span>Persetujuan Galeri Foto</span>
            </span>
            <h2 className="font-bold text-xl sm:text-2xl text-[#16163f] tracking-tight">
              {isPembina
                ? 'Persetujuan Foto Galeri Siswa Binaan'
                : 'Persetujuan Foto Galeri & Dokumentasi Siswa'}
            </h2>
            <p className="text-xs sm:text-sm text-slate-500 max-w-2xl">
              {isPembina
                ? `Kurasi foto dokumentasi ekstrakurikuler binaan (${studentUnits.join(', ') || '-'}) per tahun terbit dan album sebelum tayang di website sekolah.`
                : 'Kurasi kualitas foto, keterangan kegiatan, tahun terbit, serta tautan artikel siswa sebelum diterbitkan ke galeri publik website sekolah.'}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <Link
              href="/galeri"
              target="_blank"
              className="inline-flex items-center gap-1.5 rounded-full bg-white border border-sky-200 px-4 py-2 text-xs font-bold text-[#16163f] hover:bg-[#058fd3] hover:text-white hover:border-[#058fd3] transition-colors shadow-xs"
            >
              <span>Lihat Galeri Publik</span>
              <ExternalLink className="w-3.5 h-3.5" />
            </Link>
          </div>
        </div>

        {/* Switcher Status Antrean */}
        <div className="flex flex-wrap items-center gap-2 border-t border-slate-100 pt-4">
          <button
            type="button"
            onClick={() => {
              setStatusFilter('pending');
              setRejectingId(null);
            }}
            className={`inline-flex items-center gap-2 px-4 py-2 rounded-full text-xs font-bold border transition-all ${
              statusFilter === 'pending'
                ? 'bg-[#16163f] text-white border-[#16163f] shadow-xs'
                : 'bg-slate-50 text-slate-600 border-slate-200 hover:border-sky-300 hover:text-[#058fd3]'
            }`}
          >
            <CheckCircle2 className="w-3.5 h-3.5" />
            <span>Menunggu Persetujuan</span>
            <span
              className={`px-2 py-0.5 rounded-full text-[11px] font-extrabold ${
                statusFilter === 'pending'
                  ? 'bg-amber-400 text-[#16163f]'
                  : 'bg-amber-100 text-amber-800'
              }`}
            >
              {pendingList.length}
            </span>
          </button>

          <button
            type="button"
            onClick={() => {
              setStatusFilter('rejected');
              setRejectingId(null);
            }}
            className={`inline-flex items-center gap-2 px-4 py-2 rounded-full text-xs font-bold border transition-all ${
              statusFilter === 'rejected'
                ? 'bg-red-600 text-white border-red-600 shadow-xs'
                : 'bg-slate-50 text-slate-600 border-slate-200 hover:border-red-300 hover:text-red-700'
            }`}
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Dikembalikan / Revisi</span>
            <span
              className={`px-2 py-0.5 rounded-full text-[11px] font-extrabold ${
                statusFilter === 'rejected'
                  ? 'bg-white/20 text-white'
                  : 'bg-red-100 text-red-700'
              }`}
            >
              {rejectedList.length}
            </span>
          </button>
        </div>
      </div>

      {/* Filter Bar (Tahun Terbit, Ekskul/Kategori, Cari & Aksi Massal) */}
      <div className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-5 shadow-sm space-y-3.5">
        {/* Baris 1: Tahun Terbit */}
        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-slate-500 mr-1">
            <Calendar className="w-3.5 h-3.5 text-amber-500" />
            <span>Tahun Terbit:</span>
          </span>
          <button
            type="button"
            onClick={() => setSelectedYear('all')}
            className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-bold border transition-all ${
              effectiveYear === 'all'
                ? 'bg-gradient-to-r from-[#015F91] via-[#058fd3] to-[#2ea8e6] text-white border-[#058fd3] shadow-xs'
                : 'bg-slate-50 text-slate-700 border-slate-200 hover:border-sky-300 hover:text-[#015F91]'
            }`}
          >
            <span>Semua Tahun</span>
            <span
              className={`px-1.5 py-0.5 rounded-full text-[10px] ${
                effectiveYear === 'all'
                  ? 'bg-white/20 text-white'
                  : 'bg-slate-200/80 text-slate-700'
              }`}
            >
              {statusList.length}
            </span>
          </button>

          {yearCounts.map(([year, count]) => {
            const active = effectiveYear === year;
            return (
              <button
                key={year}
                type="button"
                onClick={() => setSelectedYear(year)}
                className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-bold border transition-all ${
                  active
                    ? 'bg-gradient-to-r from-[#015F91] via-[#058fd3] to-[#2ea8e6] text-white border-[#058fd3] shadow-xs'
                    : 'bg-slate-50 text-slate-700 border-slate-200 hover:border-sky-300 hover:text-[#015F91]'
                }`}
              >
                <span>{year}</span>
                <span
                  className={`px-1.5 py-0.5 rounded-full text-[10px] ${
                    active ? 'bg-white/20 text-white' : 'bg-slate-200/80 text-slate-700'
                  }`}
                >
                  {count}
                </span>
              </button>
            );
          })}
        </div>

        {/* Baris 2: Ekskul / Kategori */}
        {albumCounts.length > 0 && (
          <div className="flex flex-wrap items-center gap-2 pt-3 border-t border-slate-100">
            <span className="text-xs font-semibold text-slate-500 mr-1">
              Ekskul / Kategori:
            </span>
            <button
              type="button"
              onClick={() => setSelectedAlbum('Semua')}
              className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold border transition-colors ${
                effectiveAlbum === 'Semua'
                  ? 'bg-amber-100/80 text-[#16163f] border-amber-400/70'
                  : 'bg-white text-slate-600 border-slate-200 hover:border-sky-300 hover:text-[#015F91]'
              }`}
            >
              <span>Semua</span>
              <span className="text-[10px] font-bold text-slate-500">
                {yearFiltered.length}
              </span>
            </button>

            {albumCounts.map(([album, count]) => {
              const active = effectiveAlbum === album;
              return (
                <button
                  key={album}
                  type="button"
                  onClick={() => setSelectedAlbum(album)}
                  className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold border transition-colors ${
                    active
                      ? 'bg-amber-100/80 text-[#16163f] border-amber-400/70'
                      : 'bg-white text-slate-600 border-slate-200 hover:border-sky-300 hover:text-[#015F91]'
                  }`}
                >
                  <span>{album}</span>
                  <span className="text-[10px] font-bold text-slate-500">{count}</span>
                </button>
              );
            })}
          </div>
        )}

        {/* Baris 3: Pencarian, Jumlah Tampil, & Setujui Semua */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-3 border-t border-slate-100">
          <div className="relative flex-1 max-w-md">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Cari judul foto, pengunggah, atau artikel tertaut..."
              className="w-full pl-9 pr-3 py-2 text-xs sm:text-sm rounded-lg border border-slate-200 bg-slate-50/70 focus:bg-white focus:outline-none focus:border-[#058fd3]"
            />
          </div>

          <div className="flex flex-wrap items-center justify-between sm:justify-end gap-3">
            <span className="text-xs text-slate-500">
              Menampilkan <strong className="text-[#16163f]">{filtered.length}</strong> dari{' '}
              <strong className="text-[#16163f]">{statusList.length}</strong> foto
            </span>

            {statusFilter === 'pending' && filtered.length > 1 && (
              <button
                type="button"
                disabled={bulkApproving || moderatingKey !== null}
                onClick={() => void handleBulkApprove()}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shadow-xs transition-colors disabled:opacity-50"
              >
                {bulkApproving ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <Check className="w-3.5 h-3.5" />
                )}
                <span>
                  {bulkApproving
                    ? 'Menyetujui...'
                    : `Setujui Semua (${filtered.length})`}
                </span>
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Grid 4 Kolom */}
      {filtered.length === 0 ? (
        <div className="bg-white rounded-2xl border border-dashed border-slate-200 p-10 text-center space-y-2.5 shadow-sm">
          <div className="w-12 h-12 rounded-2xl bg-emerald-50 text-emerald-600 mx-auto flex items-center justify-center">
            <CheckCircle2 className="w-6 h-6" />
          </div>
          <h3 className="font-bold text-sm sm:text-base text-[#16163f]">
            {statusFilter === 'pending'
              ? statusList.length === 0
                ? 'Semua foto galeri sudah diperiksa'
                : 'Tidak ada foto yang cocok dengan filter'
              : 'Tidak ada foto dalam status dikembalikan / revisi'}
          </h3>
          <p className="text-xs text-slate-500 max-w-md mx-auto">
            {statusFilter === 'pending' && statusList.length === 0
              ? 'Belum ada kiriman foto dokumentasi siswa baru yang menunggu persetujuan.'
              : 'Ubah filter tahun terbit, kategori ekskul, atau kata kunci pencarian untuk melihat foto lainnya.'}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {filtered.map((g) => {
            const key = `gal-${g.id}`;
            const isBusy = moderatingKey === key || bulkApproving;
            const rejecting = rejectingId === g.id;
            return (
              <div
                key={g.id}
                className="group bg-white rounded-2xl border border-slate-200/90 shadow-xs hover:shadow-md hover:border-sky-300/80 transition-all overflow-hidden flex flex-col justify-between"
              >
                <div>
                  <button
                    type="button"
                    onClick={() => onZoomImage(g.imageUrl, g.title)}
                    className="relative aspect-[4/3] w-full bg-slate-100 overflow-hidden block text-left"
                    title="Klik untuk memperbesar foto"
                  >
                    <img
                      src={g.imageUrl}
                      alt={g.title}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-[#16163f]/55 via-transparent to-transparent opacity-70 group-hover:opacity-90 transition-opacity" />

                    <div className="absolute top-2.5 left-2.5 right-2.5 flex items-center justify-between gap-2">
                      <span className="max-w-[68%] truncate px-2.5 py-1 rounded-full bg-white/95 backdrop-blur-xs text-[10.5px] font-bold text-[#015F91] border border-sky-200/70 shadow-xs">
                        {g.album}
                      </span>
                      <span className="px-2.5 py-1 rounded-full bg-[#16163f] text-white text-[10.5px] font-bold shadow-xs shrink-0">
                        {g.year}
                      </span>
                    </div>

                    <span className="absolute bottom-2.5 right-2.5 inline-flex items-center gap-1 px-2 py-1 rounded-full bg-black/60 text-white text-[10px] font-semibold opacity-0 group-hover:opacity-100 transition-opacity">
                      <ZoomIn className="w-3 h-3" />
                      <span>Perbesar</span>
                    </span>
                  </button>

                  <div className="p-3.5 space-y-1.5">
                    <h3 className="text-sm font-bold text-[#16163f] line-clamp-2 leading-snug">
                      {g.title}
                    </h3>
                    <div className="text-xs text-slate-500">
                      Pengunggah: <strong>{g.authorName || 'Kontributor'}</strong>
                    </div>
                    {g.postTitle && (
                      <div className="inline-flex items-center gap-1 text-[11px] font-medium text-[#058fd3] bg-sky-50 border border-sky-200/80 px-2 py-0.5 rounded-full max-w-full">
                        <Link2 className="w-3 h-3 shrink-0" />
                        <span className="truncate">Tertaut: {g.postTitle}</span>
                      </div>
                    )}
                    {g.status === 'rejected' && g.reviewNote && (
                      <div className="rounded-lg bg-red-50 border border-red-200 p-2 text-[11px] text-red-800">
                        <strong>Catatan Revisi:</strong> {g.reviewNote}
                      </div>
                    )}
                  </div>
                </div>

                <div className="p-3.5 pt-0 space-y-2">
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => void onModerate(g, 'published')}
                      className="flex-1 inline-flex items-center justify-center gap-1 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold transition-colors disabled:opacity-50"
                    >
                      <Check className="w-3.5 h-3.5" />
                      <span>Setujui</span>
                    </button>

                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => {
                        setRejectingId(rejecting ? null : g.id);
                        setRejectNote(g.reviewNote || '');
                      }}
                      className={`px-2.5 py-2 rounded-lg border text-xs font-bold transition-colors disabled:opacity-50 ${
                        rejecting
                          ? 'bg-red-600 text-white border-red-600'
                          : 'bg-red-50 hover:bg-red-100 text-red-700 border-red-200'
                      }`}
                    >
                      Revisi
                    </button>

                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => onEdit(g)}
                      title="Edit detail foto"
                      className="p-2 rounded-lg border border-slate-200 text-[#058fd3] hover:bg-sky-50 transition-colors disabled:opacity-50"
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                    </button>

                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => void onDelete(g.id)}
                      title="Hapus foto"
                      className="p-2 rounded-lg border border-slate-200 text-slate-500 hover:text-red-600 hover:border-red-200 hover:bg-red-50 transition-colors disabled:opacity-50"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  {rejecting && (
                    <div className="space-y-2 pt-1">
                      <input
                        type="text"
                        value={rejectNote}
                        onChange={(e) => setRejectNote(e.target.value)}
                        placeholder="Alasan revisi foto..."
                        className="w-full border border-red-200 rounded-lg px-2.5 py-1.5 text-xs bg-white focus:outline-none focus:border-red-400"
                      />
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => {
                          const note =
                            rejectNote.trim() ||
                            'Foto kurang jelas / perlu perbaikan keterangan.';
                          setRejectingId(null);
                          setRejectNote('');
                          void onModerate(g, 'rejected', note);
                        }}
                        className="w-full py-1.5 rounded-lg bg-red-600 hover:bg-red-700 text-white text-xs font-bold transition-colors disabled:opacity-50"
                      >
                        Kembalikan ke Siswa
                      </button>
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
