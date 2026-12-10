'use client';

import React, { useMemo, useState } from 'react';
import { Search, Users, Award, BookOpen, X } from 'lucide-react';
import type { StaffCategory, StaffProfileDTO } from '@/lib/staff';

interface StaffDirectoryClientProps {
  category: StaffCategory;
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

export default function StaffDirectoryClient({
  category,
  title,
  items,
}: StaffDirectoryClientProps) {
  const [activeTab, setActiveTab] = useState<'aktif' | 'pensiun'>('aktif');
  const [search, setSearch] = useState('');
  const [selectedSubject, setSelectedSubject] = useState('');
  const [lightboxItem, setLightboxItem] = useState<StaffProfileDTO | null>(null);

  const isGuru = category === 'guru';

  const activeItems = useMemo(() => items.filter((i) => i.status === 'aktif'), [items]);
  const retiredItems = useMemo(() => items.filter((i) => i.status === 'pensiun'), [items]);

  const currentTabItems = activeTab === 'aktif' ? activeItems : retiredItems;

  const subjectOptions = useMemo(() => {
    const set = new Set<string>();
    for (const item of currentTabItems) {
      if (!item.subject) continue;
      for (const part of item.subject.split(/[,;]+/)) {
        const clean = part.trim();
        if (clean) set.add(clean);
      }
    }
    return Array.from(set).sort((a, b) => a.localeCompare(b, 'id'));
  }, [currentTabItems]);

  const filteredItems = useMemo(() => {
    const q = search.trim().toLowerCase();
    return currentTabItems.filter((item) => {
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
        item.subject.toLowerCase().includes(q)
      );
    });
  }, [currentTabItems, search, selectedSubject]);

  return (
    <div className="space-y-6">
      {/* Header Title */}
      <div className="space-y-3 border-b border-slate-200/90 pb-5">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div className="space-y-2">
            <h1 className="font-display text-2xl sm:text-4xl font-extrabold text-brand-night tracking-tight">
              {title}
            </h1>
            <div className="w-16 h-1 rounded-full bg-gradient-to-r from-brand-blue to-brand-gold" />
          </div>

          {/* Tab Switcher: Aktif | Purna Tugas */}
          <div className="inline-flex rounded-2xl bg-slate-100 p-1 border border-slate-200/80">
            <button
              type="button"
              onClick={() => {
                setActiveTab('aktif');
                setSelectedSubject('');
              }}
              className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs sm:text-sm font-semibold transition-all ${
                activeTab === 'aktif'
                  ? 'bg-white text-brand-night shadow-sm'
                  : 'text-slate-600 hover:text-brand-night'
              }`}
            >
              <Users className="w-4 h-4 text-brand-blue-dark" />
              <span>{isGuru ? 'Guru Aktif' : 'Pegawai Aktif'}</span>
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
              className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs sm:text-sm font-semibold transition-all ${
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
          </div>
        </div>

        <p className="text-sm text-slate-600">
          {activeTab === 'aktif'
            ? isGuru
              ? 'Daftar tenaga pendidik aktif SMA Negeri 1 Gianyar beserta mata pelajaran yang diampu.'
              : 'Daftar tenaga kependidikan dan pegawai aktif SMA Negeri 1 Gianyar.'
            : isGuru
              ? 'Penghargaan dan apresiasi bagi Bapak/Ibu Guru SMA Negeri 1 Gianyar yang telah memasuki masa purna tugas.'
              : 'Penghargaan dan apresiasi bagi pegawai SMA Negeri 1 Gianyar yang telah memasuki masa purna tugas.'}
        </p>
      </div>

      {/* Filter & Search Bar */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={
              isGuru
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
            aria-label={isGuru ? 'Filter mata pelajaran' : 'Filter bidang tugas'}
            className="rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-2.5 text-sm text-slate-700 focus:border-brand-blue focus:bg-white focus:outline-none sm:w-64"
          >
            <option value="">
              {isGuru ? 'Semua Mata Pelajaran' : 'Semua Bidang Tugas'}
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
              ? `Belum ada data ${isGuru ? 'guru' : 'pegawai'} purna tugas.`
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
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4 sm:gap-5">
          {filteredItems.map((person) => (
            <article
              key={person.id}
              className="group rounded-2xl border border-slate-200/90 bg-white overflow-hidden shadow-xs hover:shadow-md hover:border-brand-blue/40 transition-all flex flex-col"
            >
              <button
                type="button"
                onClick={() => person.photoUrl && setLightboxItem(person)}
                className={`relative aspect-[3/4] w-full overflow-hidden bg-gradient-to-br from-slate-100 to-sky-50 ${
                  person.photoUrl ? 'cursor-zoom-in' : 'cursor-default'
                }`}
              >
                {person.photoUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={person.photoUrl}
                    alt={person.name}
                    loading="lazy"
                    className="h-full w-full object-cover object-top group-hover:scale-[1.03] transition-transform duration-300"
                  />
                ) : (
                  <div className="h-full w-full flex flex-col items-center justify-center gap-2 text-brand-blue-dark/70">
                    <div className="w-16 h-16 rounded-full bg-brand-blue/15 flex items-center justify-center font-display text-xl font-bold text-brand-blue-dark">
                      {getInitials(person.name)}
                    </div>
                  </div>
                )}

                {person.status === 'pensiun' && (
                  <span className="absolute top-2.5 right-2.5 rounded-full bg-amber-500/95 text-white px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider shadow-sm">
                    Purna Tugas
                  </span>
                )}
              </button>

              <div className="p-3.5 sm:p-4 flex-1 flex flex-col justify-between gap-2">
                <h2 className="text-sm sm:text-[15px] font-bold text-brand-night leading-snug">
                  {person.name}
                </h2>

                {person.subject ? (
                  <div className="inline-flex items-start gap-1.5 text-xs text-brand-blue-dark font-medium">
                    <BookOpen className="w-3.5 h-3.5 shrink-0 mt-0.5 text-brand-blue" />
                    <span className="leading-snug">{person.subject}</span>
                  </div>
                ) : (
                  <p className="text-xs text-slate-400">
                    {isGuru ? 'Tenaga Pendidik' : 'Tenaga Kependidikan'}
                  </p>
                )}
              </div>
            </article>
          ))}
        </div>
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
            <div className="aspect-[3/4] w-full bg-slate-100">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={lightboxItem.photoUrl}
                alt={lightboxItem.name}
                className="w-full h-full object-cover object-top"
              />
            </div>
            <div className="p-5 space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <h3 className="font-display text-lg font-bold text-brand-night">
                  {lightboxItem.name}
                </h3>
                {lightboxItem.status === 'pensiun' && (
                  <span className="rounded-full bg-amber-100 text-amber-800 px-2.5 py-0.5 text-[11px] font-bold">
                    Purna Tugas
                  </span>
                )}
              </div>
              {lightboxItem.subject && (
                <p className="text-sm text-brand-blue-dark font-medium">
                  {lightboxItem.subject}
                </p>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
