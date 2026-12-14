'use client';

import React from 'react';
import { Archive, Calendar, ChevronDown, RotateCcw } from 'lucide-react';

export interface OrgPeriodOption {
  id: string;
  label: string;
}

interface OrgPeriodHistoryBarProps {
  currentLabel: string;
  archives: OrgPeriodOption[];
  selectedId: string;
  onSelect: (id: string) => void;
}

export default function OrgPeriodHistoryBar({
  currentLabel,
  archives,
  selectedId,
  onSelect,
}: OrgPeriodHistoryBarProps) {
  const hasArchives = Array.isArray(archives) && archives.length > 0;
  const isViewingArchive = hasArchives && selectedId !== 'current';
  const activeArchive = isViewingArchive
    ? archives.find((a) => a.id === selectedId) || null
    : null;

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-center gap-2.5">
        <div className="inline-flex items-center gap-2 rounded-2xl border border-slate-200 bg-slate-50/90 px-3.5 py-1.5 shadow-2xs">
          <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-slate-500">
            <Calendar className="w-3.5 h-3.5 text-brand-blue" />
            <span>Tahun Kepengurusan:</span>
          </span>

          {hasArchives ? (
            <div className="relative inline-flex items-center">
              <select
                aria-label="Pilih Tahun Kepengurusan"
                value={selectedId}
                onChange={(e) => onSelect(e.target.value)}
                className={`appearance-none rounded-xl border pl-3 pr-8 py-1 text-xs font-bold transition-colors cursor-pointer focus:outline-none focus:ring-2 focus:ring-brand-blue/25 ${
                  isViewingArchive
                    ? 'border-amber-400 bg-amber-50 text-amber-950'
                    : 'border-brand-blue/30 bg-white text-brand-night hover:border-brand-blue'
                }`}
              >
                <option value="current">{currentLabel} (Aktif)</option>
                {archives.map((arch) => (
                  <option key={arch.id} value={arch.id}>
                    {arch.label} (Arsip)
                  </option>
                ))}
              </select>
              <ChevronDown
                aria-hidden="true"
                className="w-3.5 h-3.5 text-slate-500 pointer-events-none absolute right-2.5"
              />
            </div>
          ) : (
            <span className="inline-flex items-center rounded-xl border border-brand-blue/25 bg-white px-3 py-1 text-xs font-bold text-brand-night">
              {currentLabel} (Aktif)
            </span>
          )}
        </div>

        {hasArchives && archives.length <= 3 && (
          <div className="hidden sm:inline-flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => onSelect('current')}
              className={`rounded-full px-3 py-1 text-[11px] font-bold border transition-colors ${
                !isViewingArchive
                  ? 'bg-brand-night text-white border-brand-night shadow-xs'
                  : 'bg-white text-slate-600 border-slate-200 hover:border-brand-blue hover:text-brand-blue-dark'
              }`}
            >
              {currentLabel.replace(/^Masa Bakti\s+/i, '')}
            </button>
            {archives.map((arch) => {
              const active = selectedId === arch.id;
              return (
                <button
                  key={arch.id}
                  type="button"
                  onClick={() => onSelect(arch.id)}
                  className={`rounded-full px-3 py-1 text-[11px] font-semibold border transition-colors ${
                    active
                      ? 'bg-amber-600 text-white border-amber-600 shadow-xs'
                      : 'bg-white text-slate-600 border-slate-200 hover:border-amber-400 hover:text-amber-800'
                  }`}
                >
                  {arch.label.replace(/^Masa Bakti\s+/i, '')}
                </button>
              );
            })}
          </div>
        )}
      </div>

      {isViewingArchive && activeArchive && (
        <div className="max-w-xl mx-auto rounded-2xl border border-amber-200 bg-amber-50/90 px-4 py-2.5 text-xs text-amber-950 flex flex-wrap items-center justify-between gap-2 text-left">
          <div className="inline-flex items-center gap-2">
            <Archive className="w-4 h-4 text-amber-700 shrink-0" />
            <span>
              Menampilkan Arsip Kepengurusan <strong>{activeArchive.label}</strong>
            </span>
          </div>
          <button
            type="button"
            onClick={() => onSelect('current')}
            className="inline-flex items-center gap-1 rounded-full bg-white border border-amber-300 px-3 py-1 text-[11px] font-bold text-amber-900 hover:bg-amber-100 transition-colors"
          >
            <RotateCcw className="w-3 h-3" />
            <span>Kembali ke Tahun Aktif ({currentLabel.replace(/^Masa Bakti\s+/i, '')})</span>
          </button>
        </div>
      )}
    </div>
  );
}
