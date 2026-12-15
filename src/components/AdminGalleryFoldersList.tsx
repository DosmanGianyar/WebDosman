'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import {
  CheckCircle2,
  Clock,
  Edit3,
  FolderOpen,
  Images,
  Link2,
  Search,
  Trash2,
  X,
  XCircle,
  ZoomIn,
} from 'lucide-react';
import type { GalleryDTO } from '@/lib/data';
import { groupGalleriesIntoFolders, type GalleryFolder } from '@/lib/galleryFolders';

interface AdminGalleryFoldersListProps {
  galleries: GalleryDTO[];
  isStudent: boolean;
  onEdit: (item: GalleryDTO) => void;
  onDelete: (id: number) => Promise<void>;
  onZoomImage: (url: string, title: string) => void;
}

function PhotoStatusBadge({ status }: { status: string }) {
  if (status === 'published') {
    return (
      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
        <CheckCircle2 className="w-3 h-3" />
        <span>Tayang</span>
      </span>
    );
  }
  if (status === 'pending') {
    return (
      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-bold bg-amber-50 text-amber-800 border border-amber-200">
        <Clock className="w-3 h-3" />
        <span>Menunggu</span>
      </span>
    );
  }
  if (status === 'rejected') {
    return (
      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-bold bg-red-50 text-red-700 border border-red-200">
        <XCircle className="w-3 h-3" />
        <span>Revisi</span>
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-bold bg-slate-100 text-slate-600 border border-slate-200">
      <span>{status}</span>
    </span>
  );
}

function FolderSummaryBadge({ photos }: { photos: GalleryDTO[] }) {
  const pendingCount = photos.filter((p) => p.status === 'pending').length;
  const rejectedCount = photos.filter((p) => p.status === 'rejected').length;
  const publishedCount = photos.filter((p) => p.status === 'published').length;

  if (photos.length === 1) {
    return <PhotoStatusBadge status={photos[0].status} />;
  }
  if (rejectedCount > 0) {
    return (
      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-bold bg-red-50 text-red-700 border border-red-200">
        <XCircle className="w-3 h-3" />
        <span>{rejectedCount} Revisi</span>
      </span>
    );
  }
  if (pendingCount > 0) {
    return (
      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-bold bg-amber-50 text-amber-800 border border-amber-200">
        <Clock className="w-3 h-3" />
        <span>{pendingCount} Menunggu</span>
      </span>
    );
  }
  if (publishedCount === photos.length) {
    return (
      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
        <CheckCircle2 className="w-3 h-3" />
        <span>Tayang</span>
      </span>
    );
  }
  return <PhotoStatusBadge status={photos[0].status} />;
}

/** Daftar galeri admin & kontributor dalam format folder per judul/kegiatan dengan modal isi folder. */
export default function AdminGalleryFoldersList({
  galleries,
  isStudent,
  onEdit,
  onDelete,
  onZoomImage,
}: AdminGalleryFoldersListProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedYear, setSelectedYear] = useState<number | 'all'>('all');
  const [selectedAlbum, setSelectedAlbum] = useState<string>('Semua');
  const [openFolderKey, setOpenFolderKey] = useState<string | null>(null);

  const folders = useMemo(() => groupGalleriesIntoFolders(galleries), [galleries]);

  const yearOptions = useMemo(() => {
    const counts = new Map<number, number>();
    for (const folder of folders) {
      counts.set(folder.year, (counts.get(folder.year) || 0) + 1);
    }
    return Array.from(counts.entries()).sort((a, b) => b[0] - a[0]);
  }, [folders]);

  const effectiveYear =
    selectedYear === 'all' || yearOptions.some(([y]) => y === selectedYear)
      ? selectedYear
      : 'all';

  const yearFiltered = useMemo(
    () =>
      effectiveYear === 'all'
        ? folders
        : folders.filter((f) => f.year === effectiveYear),
    [folders, effectiveYear]
  );

  const albumOptions = useMemo(() => {
    const counts = new Map<string, number>();
    for (const folder of yearFiltered) {
      counts.set(folder.album, (counts.get(folder.album) || 0) + 1);
    }
    return Array.from(counts.entries()).sort((a, b) => a[0].localeCompare(b[0], 'id'));
  }, [yearFiltered]);

  const effectiveAlbum =
    selectedAlbum === 'Semua' || albumOptions.some(([a]) => a === selectedAlbum)
      ? selectedAlbum
      : 'Semua';

  const filteredFolders = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return yearFiltered.filter((folder) => {
      if (effectiveAlbum !== 'Semua' && folder.album !== effectiveAlbum) return false;
      if (!q) return true;
      return (
        folder.title.toLowerCase().includes(q) ||
        folder.album.toLowerCase().includes(q) ||
        (folder.postTitle || '').toLowerCase().includes(q) ||
        folder.photos.some(
          (p) =>
            p.title.toLowerCase().includes(q) ||
            (p.authorName || '').toLowerCase().includes(q)
        )
      );
    });
  }, [yearFiltered, effectiveAlbum, searchQuery]);

  const activeFolder: GalleryFolder | null = useMemo(
    () => (openFolderKey ? folders.find((f) => f.key === openFolderKey) ?? null : null),
    [folders, openFolderKey]
  );

  return (
    <>
      <div className="lg:col-span-8 bg-white rounded-xl border border-slate-200 p-4 sm:p-6 shadow-sm space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <h2 className="font-bold text-base sm:text-lg text-[#16163f]">
            {isStudent ? 'Dokumentasi Saya' : 'Semua Foto Galeri'}{' '}
            <span className="text-xs sm:text-sm font-semibold text-slate-500">
              ({folders.length} Folder • {galleries.length} Foto)
            </span>
          </h2>
          <Link
            href="/galeri"
            target="_blank"
            className="text-xs font-semibold text-[#058fd3] hover:underline shrink-0"
          >
            Lihat Halaman Arsip Publik →
          </Link>
        </div>

        {/* Filter Ringan Folder */}
        {folders.length > 0 && (
          <div className="rounded-xl border border-slate-200/85 bg-slate-50/70 p-3 space-y-2.5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div className="relative flex-1 max-w-sm">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Cari judul folder, ekskul, atau pengunggah..."
                  className="w-full pl-8 pr-3 py-1.5 text-xs rounded-lg border border-slate-200 bg-white focus:outline-none focus:border-[#058fd3]"
                />
              </div>

              <span className="text-[11px] font-medium text-slate-500">
                Menampilkan <strong className="text-[#16163f]">{filteredFolders.length}</strong> dari{' '}
                <strong className="text-[#16163f]">{folders.length}</strong> folder
              </span>
            </div>

            {yearOptions.length > 1 && (
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="text-[11px] font-bold text-slate-500 mr-1">Tahun:</span>
                <button
                  type="button"
                  onClick={() => setSelectedYear('all')}
                  className={`px-2.5 py-1 rounded-full text-[11px] font-bold border transition-colors ${
                    effectiveYear === 'all'
                      ? 'bg-[#058fd3] text-white border-[#058fd3]'
                      : 'bg-white text-slate-600 border-slate-200 hover:border-sky-300'
                  }`}
                >
                  Semua ({folders.length})
                </button>
                {yearOptions.map(([year, count]) => (
                  <button
                    key={year}
                    type="button"
                    onClick={() => setSelectedYear(year)}
                    className={`px-2.5 py-1 rounded-full text-[11px] font-bold border transition-colors ${
                      effectiveYear === year
                        ? 'bg-[#058fd3] text-white border-[#058fd3]'
                        : 'bg-white text-slate-600 border-slate-200 hover:border-sky-300'
                    }`}
                  >
                    {year} ({count})
                  </button>
                ))}
              </div>
            )}

            {albumOptions.length > 1 && (
              <div className="flex flex-wrap items-center gap-2 pt-1.5 border-t border-slate-200/70">
                <label
                  htmlFor="admin-gallery-album-filter"
                  className="text-[11px] font-semibold text-slate-500 shrink-0"
                >
                  Ekskul / Kategori:
                </label>
                <select
                  id="admin-gallery-album-filter"
                  value={effectiveAlbum}
                  onChange={(e) => setSelectedAlbum(e.target.value)}
                  className="min-w-[200px] max-w-full sm:max-w-xs rounded-full border border-slate-200 bg-white px-3 py-1 text-[11px] font-semibold text-[#16163f] focus:outline-none focus:border-[#058fd3]"
                >
                  <option value="Semua">
                    Semua Ekskul ({yearFiltered.length})
                  </option>
                  {albumOptions.map(([album, count]) => (
                    <option key={album} value={album}>
                      {album} ({count})
                    </option>
                  ))}
                </select>
                {effectiveAlbum !== 'Semua' && (
                  <button
                    type="button"
                    onClick={() => setSelectedAlbum('Semua')}
                    className="text-[11px] font-semibold text-[#058fd3] hover:underline"
                  >
                    Reset
                  </button>
                )}
              </div>
            )}
          </div>
        )}

        {galleries.length === 0 ? (
          <p className="text-sm text-slate-500 py-10 text-center">
            Belum ada foto dokumentasi. Unggah foto melalui formulir di samping.
          </p>
        ) : filteredFolders.length === 0 ? (
          <p className="text-sm text-slate-500 py-10 text-center">
            Tidak ada folder foto yang cocok dengan filter pencarian.
          </p>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {filteredFolders.map((folder) => {
              const single = folder.photos.length === 1 ? folder.photos[0] : null;
              const lockedSingle = single ? isStudent && single.status === 'published' : false;
              const extraPreviews = folder.photos.slice(1, 3);
              return (
                <div key={folder.key} className="group relative pt-3 flex flex-col">
                  {/* Tab Folder Kiri Atas */}
                  <span
                    aria-hidden="true"
                    className="absolute left-3 top-0.5 z-0 inline-flex items-center gap-1 rounded-t-xl border border-b-0 border-sky-200 bg-sky-50 px-2.5 py-0.5 text-[10px] font-bold text-[#015F91]"
                  >
                    <FolderOpen className="w-3 h-3 text-[#058fd3]" />
                    <span>{folder.photos.length}</span>
                  </span>

                  {/* Layer Lembar Belakang saat Isi Folder > 1 */}
                  {folder.photos.length > 1 && (
                    <span
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-x-3 top-1.5 z-0 h-5 rounded-t-xl border border-sky-200/80 bg-sky-100/90"
                    />
                  )}

                  <div className="relative z-10 flex-1 border border-slate-200 rounded-xl overflow-hidden bg-slate-50 flex flex-col justify-between shadow-2xs group-hover:border-sky-300 transition-colors">
                    <div>
                      <button
                        type="button"
                        onClick={() => {
                          if (folder.photos.length > 1) {
                            setOpenFolderKey(folder.key);
                          } else {
                            onZoomImage(folder.coverPhoto.imageUrl, folder.coverPhoto.title);
                          }
                        }}
                        className="relative aspect-[4/3] w-full bg-slate-200 overflow-hidden block text-left"
                        title={
                          folder.photos.length > 1
                            ? `Buka folder (${folder.photos.length} foto)`
                            : 'Klik untuk memperbesar foto'
                        }
                      >
                        <img
                          src={folder.coverPhoto.imageUrl}
                          alt={folder.title}
                          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                        />
                        <div className="absolute inset-0 bg-gradient-to-t from-[#16163f]/65 via-transparent to-transparent opacity-80" />

                        <div className="absolute bottom-2 left-2.5 right-2.5 flex items-end justify-between gap-2">
                          <span className="inline-flex items-center gap-1 rounded-full bg-black/65 px-2.5 py-0.5 text-[10.5px] font-bold text-white border border-white/15">
                            <Images className="w-3 h-3 text-amber-300" />
                            <span>{folder.photos.length} Foto</span>
                          </span>

                          {extraPreviews.length > 0 && (
                            <div className="flex -space-x-1.5">
                              {extraPreviews.map((p) => (
                                <img
                                  key={p.id}
                                  src={p.imageUrl}
                                  alt=""
                                  aria-hidden="true"
                                  className="w-6 h-6 rounded-md object-cover border border-white shadow-xs"
                                />
                              ))}
                            </div>
                          )}
                        </div>
                      </button>

                      <div className="p-3 space-y-1.5">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-[11px] font-bold text-[#058fd3] truncate">
                            {folder.album} • {folder.year}
                          </span>
                          <FolderSummaryBadge photos={folder.photos} />
                        </div>

                        <div className="text-xs font-bold text-[#16163f] line-clamp-2 min-h-[2rem]">
                          {folder.title}
                        </div>

                        {folder.postTitle && (
                          <div className="inline-flex items-center gap-1 text-[10.5px] font-medium text-[#058fd3] bg-sky-50 border border-sky-200 px-2 py-0.5 rounded-full max-w-full">
                            <Link2 className="w-3 h-3 shrink-0" />
                            <span className="truncate">Tertaut: {folder.postTitle}</span>
                          </div>
                        )}

                        {folder.coverPhoto.authorName && (
                          <div className="text-[11px] text-slate-400 truncate">
                            oleh {folder.coverPhoto.authorName}
                          </div>
                        )}
                      </div>
                    </div>

                    {single && single.status === 'rejected' && single.reviewNote && (
                      <div className="mx-3 mb-2 rounded-lg bg-red-50 border border-red-200 p-2 text-[11px] text-red-800">
                        <strong>Revisi:</strong> {single.reviewNote}
                      </div>
                    )}

                    <div className="px-3 pb-3 pt-1 flex items-center justify-end gap-2">
                      {folder.photos.length > 1 ? (
                        <button
                          type="button"
                          onClick={() => setOpenFolderKey(folder.key)}
                          className="w-full inline-flex items-center justify-center gap-1.5 py-1.5 px-3 rounded-lg bg-sky-50 hover:bg-[#058fd3] text-[#015F91] hover:text-white border border-sky-200 text-xs font-bold transition-colors"
                        >
                          <FolderOpen className="w-3.5 h-3.5" />
                          <span>Buka Folder ({folder.photos.length} Foto)</span>
                        </button>
                      ) : (
                        single &&
                        !lockedSingle && (
                          <>
                            <button
                              type="button"
                              onClick={() => onEdit(single)}
                              className="inline-flex items-center gap-1 text-xs font-semibold text-[#058fd3] hover:text-[#16163f]"
                              title="Edit detail & foto"
                            >
                              <Edit3 className="w-3.5 h-3.5" />
                              <span>Edit</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => void onDelete(single.id)}
                              className="inline-flex items-center gap-1 text-xs text-slate-500 hover:text-red-600"
                              title="Hapus"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                              <span>Hapus</span>
                            </button>
                          </>
                        )
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Modal Isi Folder (z-40 agar GalleryEditModal & previewImage z-50 tetap di atas) */}
      {activeFolder && (
        <div
          className="fixed inset-0 z-40 bg-slate-950/70 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4"
          onClick={() => setOpenFolderKey(null)}
        >
          <div
            className="bg-white rounded-2xl shadow-2xl border border-slate-200 w-full max-w-5xl max-h-[90vh] flex flex-col overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-5 py-4 border-b border-slate-200 flex items-start justify-between gap-3 bg-white">
              <div className="space-y-1 min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-sky-50 text-[#015F91] border border-sky-200">
                    <FolderOpen className="w-3 h-3 text-[#058fd3]" />
                    <span>{activeFolder.album}</span>
                  </span>
                  <span className="text-[11px] font-bold text-slate-600">
                    Tahun {activeFolder.year}
                  </span>
                  <span className="text-[11px] font-bold text-[#058fd3]">
                    {activeFolder.photos.length} Foto
                  </span>
                </div>
                <h3 className="font-bold text-base sm:text-lg text-[#16163f] leading-snug">
                  {activeFolder.title}
                </h3>
                {activeFolder.postTitle && (
                  <div className="inline-flex items-center gap-1 text-xs font-medium text-[#058fd3]">
                    <Link2 className="w-3.5 h-3.5 shrink-0" />
                    <span className="truncate">Tertaut artikel: {activeFolder.postTitle}</span>
                  </div>
                )}
              </div>

              <button
                type="button"
                onClick={() => setOpenFolderKey(null)}
                aria-label="Tutup"
                className="p-2 rounded-lg text-slate-500 hover:bg-slate-100 shrink-0"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-4 sm:p-5 overflow-y-auto bg-slate-50/60">
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {activeFolder.photos.map((g, idx) => {
                  const locked = isStudent && g.status === 'published';
                  return (
                    <div
                      key={g.id}
                      className="border border-slate-200 rounded-xl overflow-hidden bg-white flex flex-col justify-between shadow-2xs"
                    >
                      <div>
                        <button
                          type="button"
                          onClick={() => onZoomImage(g.imageUrl, g.title)}
                          className="relative aspect-[4/3] w-full bg-slate-100 overflow-hidden block group/img"
                          title="Klik untuk memperbesar foto"
                        >
                          <img
                            src={g.imageUrl}
                            alt={g.title}
                            className="w-full h-full object-cover group-hover/img:scale-105 transition-transform duration-300"
                          />
                          <span className="absolute top-2 left-2 px-2 py-0.5 rounded-full bg-black/70 text-white text-[10px] font-bold">
                            #{idx + 1}
                          </span>
                          <span className="absolute bottom-2 right-2 p-1.5 rounded-full bg-white/90 text-[#16163f] opacity-0 group-hover/img:opacity-100 transition-opacity shadow">
                            <ZoomIn className="w-3.5 h-3.5" />
                          </span>
                        </button>

                        <div className="p-3 space-y-1.5">
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-[11px] font-bold text-[#058fd3]">
                              Urutan #{g.sortOrder}
                            </span>
                            <PhotoStatusBadge status={g.status} />
                          </div>
                          <div className="text-xs font-semibold text-[#16163f] line-clamp-2">
                            {g.title}
                          </div>
                          {g.authorName && (
                            <div className="text-[11px] text-slate-400">oleh {g.authorName}</div>
                          )}
                        </div>
                      </div>

                      {g.status === 'rejected' && g.reviewNote && (
                        <div className="mx-3 mb-2 rounded-lg bg-red-50 border border-red-200 p-2 text-[11px] text-red-800">
                          <strong>Revisi:</strong> {g.reviewNote}
                        </div>
                      )}

                      {!locked && (
                        <div className="px-3 pb-3 pt-1 flex items-center justify-end gap-3 border-t border-slate-100">
                          <button
                            type="button"
                            onClick={() => onEdit(g)}
                            className="inline-flex items-center gap-1 text-xs font-semibold text-[#058fd3] hover:text-[#16163f]"
                            title="Edit detail & foto"
                          >
                            <Edit3 className="w-3.5 h-3.5" />
                            <span>Edit</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => void onDelete(g.id)}
                            className="inline-flex items-center gap-1 text-xs text-slate-500 hover:text-red-600"
                            title="Hapus"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                            <span>Hapus</span>
                          </button>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
