'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Download, ExternalLink, FileText, Search } from 'lucide-react';
import { DOWNLOAD_CATEGORIES, type DownloadDocumentItem } from '@/lib/downloads';
import Pagination from '@/components/Pagination';
import { paginateItems } from '@/lib/pagination';

interface DownloadsClientProps {
  items: DownloadDocumentItem[];
}

export default function DownloadsClient({ items }: DownloadsClientProps) {
  const topRef = useRef<HTMLDivElement>(null);
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState<string>('Semua');
  const [currentPage, setCurrentPage] = useState(1);

  const availableCategories = useMemo(() => {
    const used = new Set(items.map((i) => i.category));
    const ordered = DOWNLOAD_CATEGORIES.filter((c) => used.has(c));
    const extras = Array.from(used).filter(
      (c) => !(DOWNLOAD_CATEGORIES as readonly string[]).includes(c)
    );
    return ['Semua', ...ordered, ...extras];
  }, [items]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return items.filter((doc) => {
      if (category !== 'Semua' && doc.category !== category) return false;
      if (!q) return true;
      return (
        doc.title.toLowerCase().includes(q) ||
        doc.description.toLowerCase().includes(q) ||
        doc.category.toLowerCase().includes(q) ||
        doc.year.toLowerCase().includes(q)
      );
    });
  }, [items, search, category]);

  useEffect(() => {
    setCurrentPage(1);
  }, [search, category]);

  const docsPageSize = 10;
  const docsPagination = useMemo(
    () => paginateItems(filtered, currentPage, docsPageSize),
    [filtered, currentPage]
  );

  return (
    <div ref={topRef} className="space-y-6">
      {/* Filter & Search */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-2">
          {availableCategories.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setCategory(cat)}
              className={`rounded-full px-3.5 py-1.5 text-xs font-bold transition-colors ${
                category === cat
                  ? 'bg-brand-blue text-white shadow-xs'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        <div className="relative w-full md:w-72">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Cari brosur, kalender, surat edaran..."
            className="w-full rounded-xl border border-slate-200 bg-slate-50/70 pl-10 pr-4 py-2 text-xs sm:text-sm text-slate-800 focus:border-brand-blue focus:bg-white focus:outline-none"
          />
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-200 bg-slate-50/70 py-14 px-6 text-center space-y-2">
          <FileText className="w-10 h-10 text-slate-300 mx-auto" />
          <p className="text-sm font-semibold text-slate-600">
            {items.length === 0
              ? 'Belum ada dokumen resmi yang diunggah.'
              : 'Tidak ada dokumen yang cocok dengan filter pencarian.'}
          </p>
        </div>
      ) : (
        <>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {docsPagination.pageItems.map((doc) => {
            const isExternal = /^https?:\/\//i.test(doc.fileUrl);
            const isPdf = doc.fileUrl.toLowerCase().includes('.pdf');
            return (
              <div
                key={doc.id}
                className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-xs hover:shadow-md hover:border-brand-blue/40 transition-all flex items-start justify-between gap-4"
              >
                <div className="flex items-start gap-3.5 min-w-0">
                  <div className="w-11 h-11 rounded-xl bg-sky-50 border border-sky-200/80 text-brand-blue-dark flex items-center justify-center shrink-0">
                    <FileText className="w-5 h-5" />
                  </div>
                  <div className="min-w-0 space-y-1">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="inline-block rounded-full bg-brand-blue/10 text-brand-blue-dark px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider">
                        {doc.category}
                      </span>
                      {doc.year && (
                        <span className="inline-block rounded-full bg-amber-50 text-amber-800 border border-amber-200/80 px-2 py-0.5 text-[10px] font-bold">
                          {doc.year}
                        </span>
                      )}
                      {isPdf && (
                        <span className="inline-block rounded bg-rose-50 text-rose-700 px-1.5 py-0.5 text-[10px] font-bold">
                          PDF
                        </span>
                      )}
                    </div>
                    <h2 className="font-bold text-sm sm:text-base text-brand-night leading-snug">
                      {doc.title}
                    </h2>
                    {doc.description && (
                      <p className="text-xs text-slate-600 leading-relaxed">
                        {doc.description}
                      </p>
                    )}
                  </div>
                </div>

                <a
                  href={doc.fileUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-xl bg-brand-blue hover:bg-brand-night text-white text-xs font-bold px-3.5 py-2 shrink-0 transition-colors"
                >
                  {isExternal ? (
                    <>
                      <span>Buka</span>
                      <ExternalLink className="w-3.5 h-3.5" />
                    </>
                  ) : (
                    <>
                      <Download className="w-3.5 h-3.5" />
                      <span>Unduh</span>
                    </>
                  )}
                </a>
              </div>
            );
          })}
          </div>

          <Pagination
            currentPage={docsPagination.currentPage}
            totalPages={docsPagination.totalPages}
            totalItems={docsPagination.totalItems}
            pageSize={docsPageSize}
            itemLabel="dokumen"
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
