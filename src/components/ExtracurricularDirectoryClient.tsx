'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { ArrowRight, Search, Sparkles, UserCheck, Users } from 'lucide-react';
import type { ExtracurricularDTO } from '@/lib/extracurriculars';
import Pagination from '@/components/Pagination';
import { paginateItems } from '@/lib/pagination';

interface ExtracurricularDirectoryClientProps {
  items: ExtracurricularDTO[];
}

export default function ExtracurricularDirectoryClient({
  items,
}: ExtracurricularDirectoryClientProps) {
  const topRef = useRef<HTMLDivElement>(null);
  const [search, setSearch] = useState('');
  const [currentPage, setCurrentPage] = useState(1);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return items;
    return items.filter(
      (item) =>
        item.name.toLowerCase().includes(q) ||
        item.pembinaNames.toLowerCase().includes(q) ||
        item.ketuaName.toLowerCase().includes(q) ||
        item.description.toLowerCase().includes(q)
    );
  }, [items, search]);

  useEffect(() => {
    setCurrentPage(1);
  }, [search]);

  const ekstraPageSize = 12;
  const ekstraPagination = useMemo(
    () => paginateItems(filtered, currentPage, ekstraPageSize),
    [filtered, currentPage]
  );

  return (
    <div ref={topRef} className="space-y-6">
      <div className="space-y-3 border-b border-slate-200/90 pb-5">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div className="space-y-2">
            <h1 className="font-display text-2xl sm:text-4xl font-extrabold text-brand-night tracking-tight">
              Ekstrakurikuler
            </h1>
            <div className="w-16 h-1 rounded-full bg-gradient-to-r from-brand-blue to-brand-gold" />
          </div>

          <span className="inline-flex items-center gap-2 rounded-full bg-brand-blue/10 border border-brand-blue/20 px-4 py-1.5 text-xs font-bold text-brand-blue-dark">
            <Sparkles className="w-3.5 h-3.5" />
            <span>{items.length} Ekstrakurikuler Aktif</span>
          </span>
        </div>

        <p className="text-sm text-slate-600">
          Wadah pengembangan minat, bakat, prestasi akademik, olahraga, seni, dan kepemimpinan peserta didik SMA Negeri 1 Gianyar.
        </p>
      </div>

      {/* Search */}
      <div className="relative max-w-md">
        <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Cari ekstrakurikuler, pembina, atau ketua..."
          className="w-full rounded-xl border border-slate-200 bg-slate-50/70 pl-10 pr-4 py-2.5 text-sm text-slate-800 placeholder:text-slate-400 focus:border-brand-blue focus:bg-white focus:outline-none transition-colors"
        />
      </div>

      {/* Grid */}
      {filtered.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-200 bg-slate-50/60 py-14 px-6 text-center space-y-2">
          <p className="text-sm font-semibold text-slate-700">
            {items.length === 0
              ? 'Data ekstrakurikuler sedang disiapkan.'
              : 'Tidak ada ekstrakurikuler yang cocok dengan pencarian Anda.'}
          </p>
          {search && (
            <button
              type="button"
              onClick={() => setSearch('')}
              className="text-xs font-semibold text-brand-blue-dark hover:underline"
            >
              Reset pencarian
            </button>
          )}
        </div>
      ) : (
        <>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {ekstraPagination.pageItems.map((item) => (
            <Link
              key={item.id}
              href={`/ekstrakurikuler/${item.id}`}
              className="group relative rounded-2xl border border-slate-200/90 bg-white p-5 shadow-xs hover:shadow-md hover:border-brand-blue/40 hover:-translate-y-0.5 transition-all flex flex-col items-center text-center gap-4 overflow-hidden"
            >
              <div
                aria-hidden="true"
                className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-brand-blue via-brand-blue-light to-brand-gold"
              />

              {/* Logo */}
              <div className="w-24 h-24 rounded-2xl bg-slate-50 border border-slate-200/80 p-2 flex items-center justify-center overflow-hidden shadow-xs group-hover:scale-105 transition-transform">
                {item.logoUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={item.logoUrl}
                    alt={`Logo ${item.name}`}
                    loading="lazy"
                    className="w-full h-full object-contain"
                  />
                ) : (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src="/images/logo-dosman.webp?v=2"
                    alt={item.name}
                    className="w-16 h-16 object-contain opacity-80"
                  />
                )}
              </div>

              <div className="space-y-1.5 flex-1 flex flex-col items-center w-full">
                <h2 className="font-display text-base sm:text-lg font-extrabold text-brand-night leading-snug">
                  {item.name}
                </h2>
                {item.description && (
                  <p className="text-xs text-slate-600 line-clamp-2 leading-relaxed">
                    {item.description}
                  </p>
                )}
              </div>

              {/* Pembina & Ketua */}
              <div className="w-full pt-3 border-t border-slate-100 space-y-2 text-left">
                <div className="flex items-start gap-2 text-xs">
                  <UserCheck className="w-3.5 h-3.5 text-brand-blue shrink-0 mt-0.5" />
                  <div className="min-w-0">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">
                      Pembina
                    </span>
                    <span className="font-semibold text-slate-800 leading-snug block">
                      {item.pembinaNames || '—'}
                    </span>
                  </div>
                </div>

                <div className="flex items-start gap-2 text-xs">
                  <Users className="w-3.5 h-3.5 text-amber-600 shrink-0 mt-0.5" />
                  <div className="min-w-0">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">
                      Ketua Ekstra
                    </span>
                    <span className="font-semibold text-slate-800 leading-snug block">
                      {item.ketuaName || '—'}
                    </span>
                  </div>
                </div>
              </div>

              <div className="w-full pt-2 border-t border-slate-100 flex items-center justify-center gap-1.5 text-xs font-bold text-brand-blue-dark group-hover:text-brand-blue">
                <span>Lihat Bagan &amp; Pengurus</span>
                <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform" />
              </div>
            </Link>
          ))}
          </div>

          <Pagination
            currentPage={ekstraPagination.currentPage}
            totalPages={ekstraPagination.totalPages}
            totalItems={ekstraPagination.totalItems}
            pageSize={ekstraPageSize}
            itemLabel="ekstrakurikuler"
            onPageChange={(nextPage) => {
              setCurrentPage(nextPage);
              topRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
            }}
          />
        </>
      )}
    </div>
  );
}
