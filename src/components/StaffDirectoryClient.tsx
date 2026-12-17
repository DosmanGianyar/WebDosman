'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Search, Users, Award, BookOpen, X, ArrowRightLeft, Calendar } from 'lucide-react';
import type { StaffCategory, StaffProfileDTO, StaffStatus } from '@/lib/staffTypes';
import Pagination from '@/components/Pagination';
import { paginateItems } from '@/lib/pagination';

interface StaffDirectoryClientProps {
  category: StaffCategory | 'all';
  title: string;
  items: StaffProfileDTO[];
}

function getInitials(name: string): string {
  const words = name
    .replace(/[^a-zA-Z\s]/g, ' ')
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (words.length === 0) return 'D';
  if (words.length === 1) return words[0].slice(0, 2).toUpperCase();
  return (words[0][0] + words[words.length - 1][0]).toUpperCase();
}

function isLegacyPemprovCard(photoUrl: string): boolean {
  return photoUrl.startsWith('/uploads/2024/05/');
}

function StaffPhotoFrame({
  person,
  hoverZoom = false,
}: {
  person: StaffProfileDTO;
  hoverZoom?: boolean;
}) {
  if (person.photoUrl && isLegacyPemprovCard(person.photoUrl)) {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src={person.photoUrl}
        alt={person.name}
        loading="lazy"
        className={`h-full w-full object-cover object-top ${
          hoverZoom ? 'group-hover:scale-[1.03] transition-transform duration-300' : ''
        }`}
      />
    );
  }

  return (
    <div className="h-full w-full bg-white flex flex-col items-center justify-start select-none">
      {/* Kop Logo & Aksara Pemerintah Provinsi Bali */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src="/images/pemprov-bali-header.webp"
        alt="Pemerintah Provinsi Bali"
        className="w-full h-[44.3%] object-contain object-bottom shrink-0 pointer-events-none"
      />

      {/* Bingkai Pas Foto selaras dengan kartu lama */}
      <div className="mt-[1%] w-[55%] h-[53.5%] border-[1.5px] sm:border-2 border-slate-900 bg-slate-200 overflow-hidden shrink-0">
        {person.photoUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={person.photoUrl}
            alt={person.name}
            loading="lazy"
            className={`h-full w-full object-cover object-top ${
              hoverZoom ? 'group-hover:scale-[1.04] transition-transform duration-300' : ''
            }`}
          />
        ) : (
          <div className="h-full w-full bg-gradient-to-br from-slate-200 to-sky-100 flex items-center justify-center">
            <div className="w-12 h-12 sm:w-14 sm:h-14 rounded-full bg-brand-blue/15 flex items-center justify-center font-display text-lg sm:text-xl font-bold text-brand-blue-dark">
              {getInitials(person.name)}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export default function StaffDirectoryClient({
  category,
  title,
  items,
}: StaffDirectoryClientProps) {
  const [activeTab, setActiveTab] = useState<StaffStatus>('aktif');
  const [tabHydrated, setTabHydrated] = useState(false);

  useEffect(() => {
    try {
      const params = new URLSearchParams(window.location.search);
      const fromUrl = params.get('tab');
      if (fromUrl === 'pensiun' || fromUrl === 'mutasi' || fromUrl === 'aktif') {
        setActiveTab(fromUrl);
      }
    } catch {
      // ignore
    }
    setTabHydrated(true);
  }, []);

  useEffect(() => {
    if (!tabHydrated) return;
    try {
      const url = new URL(window.location.href);
      if (activeTab === 'pensiun' || activeTab === 'mutasi') {
        url.searchParams.set('tab', activeTab);
      } else {
        url.searchParams.delete('tab');
      }
      window.history.replaceState(null, '', `${url.pathname}${url.search}${url.hash}`);
    } catch {
      // ignore
    }
  }, [activeTab, tabHydrated]);
  const topRef = useRef<HTMLDivElement>(null);
  const [search, setSearch] = useState('');
  const [selectedSubject, setSelectedSubject] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<'all' | StaffCategory>('all');
  const [currentPage, setCurrentPage] = useState(1);
  const [lightboxItem, setLightboxItem] = useState<StaffProfileDTO | null>(null);

  const isUnified = category === 'all';
  const isGuru = category === 'guru';

  const activeItems = useMemo(() => items.filter((i) => i.status === 'aktif'), [items]);
  const retiredItems = useMemo(() => items.filter((i) => i.status === 'pensiun'), [items]);
  const mutatedItems = useMemo(() => items.filter((i) => i.status === 'mutasi'), [items]);

  const currentTabItems =
    activeTab === 'aktif'
      ? activeItems
      : activeTab === 'pensiun'
        ? retiredItems
        : mutatedItems;

  const guruCount = useMemo(
    () => currentTabItems.filter((i) => i.category === 'guru').length,
    [currentTabItems]
  );
  const pegawaiCount = useMemo(
    () => currentTabItems.filter((i) => i.category === 'pegawai').length,
    [currentTabItems]
  );

  const categoryFilteredItems = useMemo(() => {
    if (!isUnified || categoryFilter === 'all') return currentTabItems;
    return currentTabItems.filter((i) => i.category === categoryFilter);
  }, [currentTabItems, isUnified, categoryFilter]);

  const subjectOptions = useMemo(() => {
    const set = new Set<string>();
    for (const item of categoryFilteredItems) {
      if (!item.subject) continue;
      for (const part of item.subject.split(/[,;]+/)) {
        const clean = part.trim();
        if (clean) set.add(clean);
      }
    }
    return Array.from(set).sort((a, b) => a.localeCompare(b, 'id'));
  }, [categoryFilteredItems]);

  const filteredItems = useMemo(() => {
    const q = search.trim().toLowerCase();
    return categoryFilteredItems.filter((item) => {
      if (selectedSubject) {
        const hasSubject = item.subject
          .split(/[,;]+/)
          .map((s) => s.trim().toLowerCase())
          .includes(selectedSubject.toLowerCase());
        if (!hasSubject) return false;
      }
      if (!q) return true;
      return (
        item.name.toLowerCase().includes(q) ||
        item.subject.toLowerCase().includes(q) ||
        (item.position || '').toLowerCase().includes(q)
      );
    });
  }, [categoryFilteredItems, search, selectedSubject]);

  useEffect(() => {
    setCurrentPage(1);
  }, [activeTab, categoryFilter, selectedSubject, search]);

  const staffPageSize = 16;
  const staffPagination = useMemo(
    () => paginateItems(filteredItems, currentPage, staffPageSize),
    [filteredItems, currentPage]
  );

  return (
    <div ref={topRef} className="space-y-6">
      {/* Header Title */}
      <div className="space-y-3 border-b border-slate-200/90 pb-5">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div className="space-y-2">
            <h1 className="font-display text-2xl sm:text-4xl font-extrabold text-brand-night tracking-tight">
              {title}
            </h1>
            <div className="w-16 h-1 rounded-full bg-gradient-to-r from-brand-blue to-brand-gold" />
          </div>

          {/* Tab Switcher: Aktif | Purna Tugas | Mutasi */}
          <div className="inline-flex flex-wrap rounded-2xl bg-slate-100 p-1 border border-slate-200/80 gap-1">
            <button
              type="button"
              onClick={() => {
                setActiveTab('aktif');
                setSelectedSubject('');
              }}
              className={`inline-flex items-center gap-2 rounded-xl px-3.5 py-2 text-xs sm:text-sm font-semibold transition-all ${
                activeTab === 'aktif'
                  ? 'bg-white text-brand-night shadow-sm'
                  : 'text-slate-600 hover:text-brand-night'
              }`}
            >
              <Users className="w-4 h-4 text-brand-blue-dark" />
              <span>{isUnified ? 'Aktif' : isGuru ? 'Guru Aktif' : 'Pegawai Aktif'}</span>
              <span className="rounded-full bg-brand-blue/10 text-brand-blue-dark px-2 py-0.5 text-[11px] font-bold">
                {activeItems.length}
              </span>
            </button>

            <button
              type="button"
              onClick={() => {
                setActiveTab('pensiun');
                setSelectedSubject('');
              }}
              className={`inline-flex items-center gap-2 rounded-xl px-3.5 py-2 text-xs sm:text-sm font-semibold transition-all ${
                activeTab === 'pensiun'
                  ? 'bg-white text-brand-night shadow-sm'
                  : 'text-slate-600 hover:text-brand-night'
              }`}
            >
              <Award className="w-4 h-4 text-amber-600" />
              <span>Purna Tugas / Pensiun</span>
              <span className="rounded-full bg-amber-100 text-amber-800 px-2 py-0.5 text-[11px] font-bold">
                {retiredItems.length}
              </span>
            </button>

            <button
              type="button"
              onClick={() => {
                setActiveTab('mutasi');
                setSelectedSubject('');
              }}
              className={`inline-flex items-center gap-2 rounded-xl px-3.5 py-2 text-xs sm:text-sm font-semibold transition-all ${
                activeTab === 'mutasi'
                  ? 'bg-white text-brand-night shadow-sm'
                  : 'text-slate-600 hover:text-brand-night'
              }`}
            >
              <ArrowRightLeft className="w-4 h-4 text-indigo-600" />
              <span>Mutasi / Pindah Tugas</span>
              <span className="rounded-full bg-indigo-100 text-indigo-800 px-2 py-0.5 text-[11px] font-bold">
                {mutatedItems.length}
              </span>
            </button>
          </div>
        </div>

        <p className="text-sm text-slate-600">
          {activeTab === 'aktif'
            ? isUnified
              ? 'Daftar tenaga pendidik (guru) dan tenaga kependidikan (pegawai) aktif SMA Negeri 1 Gianyar yang tersusun berdasarkan Daftar Urut Kepangkatan (DUK).'
              : isGuru
                ? 'Daftar tenaga pendidik aktif SMA Negeri 1 Gianyar beserta mata pelajaran yang diampu.'
                : 'Daftar tenaga kependidikan dan pegawai aktif SMA Negeri 1 Gianyar.'
            : activeTab === 'pensiun'
              ? isUnified
                ? 'Penghargaan dan apresiasi bagi Bapak/Ibu Guru dan Pegawai SMA Negeri 1 Gianyar yang telah memasuki masa purna tugas.'
                : isGuru
                  ? 'Penghargaan dan apresiasi bagi Bapak/Ibu Guru SMA Negeri 1 Gianyar yang telah memasuki masa purna tugas.'
                  : 'Penghargaan dan apresiasi bagi pegawai SMA Negeri 1 Gianyar yang telah memasuki masa purna tugas.'
              : isUnified
                ? 'Daftar Bapak/Ibu Guru dan Pegawai yang pernah mengabdi di SMA Negeri 1 Gianyar dan telah berpindah tugas (mutasi).'
                : isGuru
                  ? 'Daftar Bapak/Ibu Guru yang pernah mengabdi di SMA Negeri 1 Gianyar dan telah berpindah tugas (mutasi).'
                  : 'Daftar pegawai yang pernah mengabdi di SMA Negeri 1 Gianyar dan telah berpindah tugas (mutasi).'}
        </p>
      </div>

      {/* Filter Kategori (hanya pada tampilan gabungan Guru & Pegawai) */}
      {isUnified && (
        <div className="flex flex-wrap items-center gap-2">
          {(
            [
              { key: 'all', label: 'Semua', count: currentTabItems.length },
              { key: 'guru', label: 'Guru', count: guruCount },
              { key: 'pegawai', label: 'Pegawai', count: pegawaiCount },
            ] as const
          ).map((opt) => {
            const selected = categoryFilter === opt.key;
            return (
              <button
                key={opt.key}
                type="button"
                onClick={() => {
                  setCategoryFilter(opt.key);
                  setSelectedSubject('');
                }}
                className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold border transition-all ${
                  selected
                    ? 'bg-brand-night text-white border-brand-night shadow-xs'
                    : 'bg-white text-slate-600 border-slate-200 hover:border-brand-blue/50 hover:text-brand-night'
                }`}
              >
                <span>{opt.label}</span>
                <span
                  className={`rounded-full px-1.5 py-0.5 text-[10px] font-bold ${
                    selected
                      ? 'bg-white/20 text-white'
                      : 'bg-slate-100 text-slate-600'
                  }`}
                >
                  {opt.count}
                </span>
              </button>
            );
          })}
        </div>
      )}

      {/* Filter & Search Bar */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={
              isUnified
                ? 'Cari nama guru/pegawai, jabatan, mata pelajaran, atau bidang tugas...'
                : isGuru
                  ? 'Cari nama guru atau mata pelajaran...'
                  : 'Cari nama pegawai atau bidang tugas...'
            }
            className="w-full rounded-xl border border-slate-200 bg-slate-50/70 pl-10 pr-4 py-2.5 text-sm text-slate-800 placeholder:text-slate-400 focus:border-brand-blue focus:bg-white focus:outline-none transition-colors"
          />
        </div>

        {subjectOptions.length > 0 && (
          <select
            value={selectedSubject}
            onChange={(e) => setSelectedSubject(e.target.value)}
            aria-label={
              isUnified
                ? 'Filter mata pelajaran atau bidang tugas'
                : isGuru
                  ? 'Filter mata pelajaran'
                  : 'Filter bidang tugas'
            }
            className="rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-2.5 text-sm text-slate-700 focus:border-brand-blue focus:bg-white focus:outline-none sm:w-64"
          >
            <option value="">
              {isUnified
                ? 'Semua Mapel / Bidang Tugas'
                : isGuru
                  ? 'Semua Mata Pelajaran'
                  : 'Semua Bidang Tugas'}
            </option>
            {subjectOptions.map((subj) => (
              <option key={subj} value={subj}>
                {subj}
              </option>
            ))}
          </select>
        )}
      </div>

      {/* Grid Kartu Profil */}
      {filteredItems.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-200 bg-slate-50/60 py-14 px-6 text-center space-y-2">
          <p className="text-sm font-semibold text-slate-700">
            {activeTab === 'pensiun' && retiredItems.length === 0
              ? `Belum ada data ${isUnified ? 'guru & pegawai' : isGuru ? 'guru' : 'pegawai'} purna tugas.`
              : activeTab === 'mutasi' && mutatedItems.length === 0
                ? `Belum ada data ${isUnified ? 'guru & pegawai' : isGuru ? 'guru' : 'pegawai'} mutasi / pindah tugas.`
                : 'Tidak ada data yang cocok dengan pencarian Anda.'}
          </p>
          {(search || selectedSubject) && (
            <button
              type="button"
              onClick={() => {
                setSearch('');
                setSelectedSubject('');
              }}
              className="text-xs font-semibold text-brand-blue-dark hover:underline"
            >
              Reset pencarian
            </button>
          )}
        </div>
      ) : (
        <>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4 sm:gap-5">
            {staffPagination.pageItems.map((person) => (
            <article
              key={person.id}
              className="group rounded-2xl border border-slate-200/90 bg-white overflow-hidden shadow-xs hover:shadow-md hover:border-brand-blue/40 transition-all flex flex-col"
            >
              <button
                type="button"
                onClick={() => person.photoUrl && setLightboxItem(person)}
                className={`relative aspect-[3/4] w-full overflow-hidden bg-white ${
                  person.photoUrl ? 'cursor-zoom-in' : 'cursor-default'
                }`}
              >
                <StaffPhotoFrame person={person} hoverZoom />

                {person.status === 'pensiun' && (
                  <span className="absolute top-2.5 right-2.5 rounded-full bg-amber-500/95 text-white px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider shadow-sm">
                    Purna Tugas
                  </span>
                )}
                {person.status === 'mutasi' && (
                  <span className="absolute top-2.5 right-2.5 rounded-full bg-indigo-600/95 text-white px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider shadow-sm">
                    Mutasi
                  </span>
                )}
              </button>

              <div className="px-3.5 pb-4 pt-2.5 sm:px-4 sm:pb-4.5 flex-1 flex flex-col items-center justify-start text-center gap-1.5 border-t border-slate-100">
                <h2 className="text-sm sm:text-[15px] font-bold text-brand-night leading-snug text-center">
                  {person.name}
                </h2>

                {person.subject ? (
                  <div className="inline-flex items-center justify-center gap-1.5 text-xs text-brand-blue-dark font-medium text-center">
                    <BookOpen className="w-3.5 h-3.5 shrink-0 text-brand-blue" />
                    <span className="leading-snug">{person.subject}</span>
                  </div>
                ) : (
                  <p className="text-xs text-slate-400 text-center">
                    {person.category === 'guru' ? 'Tenaga Pendidik' : 'Tenaga Kependidikan'}
                  </p>
                )}

                <div className="flex flex-wrap items-center justify-center gap-1">
                  {person.position && (
                    <span className="rounded-full bg-brand-blue/10 text-brand-blue-dark px-2.5 py-0.5 text-[11px] font-semibold">
                      {person.position}
                    </span>
                  )}
                  {isUnified && categoryFilter === 'all' && (
                    <span
                      className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                        person.category === 'guru'
                          ? 'bg-emerald-50 text-emerald-700 border border-emerald-200/70'
                          : 'bg-slate-100 text-slate-600 border border-slate-200/80'
                      }`}
                    >
                      {person.category === 'guru' ? 'Guru' : 'Pegawai'}
                    </span>
                  )}
                </div>

                {person.servicePeriod && (
                  <div className="inline-flex items-center justify-center gap-1 rounded-full bg-slate-100 text-slate-600 px-2.5 py-0.5 text-[11px] font-medium mt-0.5">
                    <Calendar className="w-3 h-3 text-slate-400 shrink-0" />
                    <span>Pengabdian: {person.servicePeriod}</span>
                  </div>
                )}
              </div>
            </article>
          ))}
          </div>

          <Pagination
            currentPage={staffPagination.currentPage}
            totalPages={staffPagination.totalPages}
            totalItems={staffPagination.totalItems}
            pageSize={staffPageSize}
            itemLabel="profil"
            onPageChange={(nextPage) => {
              setCurrentPage(nextPage);
              topRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
            }}
          />
        </>
      )}

      {/* Lightbox Foto */}
      {lightboxItem && lightboxItem.photoUrl && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setLightboxItem(null)}
        >
          <div
            className="relative max-w-md w-full bg-white rounded-3xl overflow-hidden shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setLightboxItem(null)}
              aria-label="Tutup pratinjau"
              className="absolute top-3 right-3 z-10 rounded-full bg-slate-900/70 text-white p-2 hover:bg-slate-900 transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
            <div className="aspect-[3/4] w-full bg-white">
              <StaffPhotoFrame person={lightboxItem} />
            </div>
            <div className="p-5 space-y-1.5 text-center border-t border-slate-100">
              <div className="flex flex-col items-center justify-center gap-1.5">
                <h3 className="font-display text-lg font-bold text-brand-night">
                  {lightboxItem.name}
                </h3>
                {lightboxItem.status === 'pensiun' && (
                  <span className="rounded-full bg-amber-100 text-amber-800 px-2.5 py-0.5 text-[11px] font-bold">
                    Purna Tugas
                  </span>
                )}
                {lightboxItem.status === 'mutasi' && (
                  <span className="rounded-full bg-indigo-100 text-indigo-800 px-2.5 py-0.5 text-[11px] font-bold">
                    Mutasi / Pindah Tugas
                  </span>
                )}
              </div>
              {lightboxItem.subject && (
                <p className="text-sm text-brand-blue-dark font-medium">
                  {lightboxItem.subject}
                </p>
              )}
              {lightboxItem.position && (
                <p className="text-xs font-semibold text-slate-700">
                  {lightboxItem.position}
                </p>
              )}
              {lightboxItem.rankGrade && (
                <p className="text-xs text-slate-500">
                  Pangkat / Golongan: <strong>{lightboxItem.rankGrade}</strong>
                  {lightboxItem.employmentStatus ? ` • ${lightboxItem.employmentStatus}` : ''}
                </p>
              )}
              {lightboxItem.servicePeriod && (
                <p className="text-xs text-slate-500">
                  Masa Pengabdian: <strong>{lightboxItem.servicePeriod}</strong>
                </p>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
