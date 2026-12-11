'use client';

import React from 'react';
import { Archive, History, RotateCcw } from 'lucide-react';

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
  if (!archives || archives.length === 0) return null;

  const isViewingArchive = selectedId !== 'current';
  const activeArchive = isViewingArchive
    ? archives.find((a) => a.id === selectedId) || null
    : null;
  const totalCount = 1 + archives.length;

  return (
    <div className="pt-2 space-y-2.5">
      <div className="flex flex-wrap items-center justify-center gap-2">
        <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-slate-500">
          <History className="w-3.5 h-3.5 text-brand-blue" />
          <span>Riwayat Masa Bakti:</span>
        </span>

        {totalCount <= 4 ? (
          <div className="flex flex-wrap items-center justify-center gap-1.5">
            <button
              type="button"
              onClick={() => onSelect('current')}
              className={`rounded-full px-3 py-1 text-xs font-bold border transition-colors ${
                !isViewingArchive
                  ? 'bg-brand-night text-white border-brand-night shadow-xs'
                  : 'bg-white text-slate-700 border-slate-200 hover:border-brand-blue hover:text-brand-blue-dark'
              }`}
            >
              {currentLabel} (Terbaru)
            </button>
            {archives.map((arch) => {
              const active = selectedId === arch.id;
              return (
                <button
                  key={arch.id}
                  type="button"
                  onClick={() => onSelect(arch.id)}
                  className={`rounded-full px-3 py-1 text-xs font-semibold border transition-colors ${
                    active
                      ? 'bg-amber-600 text-white border-amber-600 shadow-xs'
                      : 'bg-white text-slate-600 border-slate-200 hover:border-amber-400 hover:text-amber-800'
                  }`}
                >
                  {arch.label}
                </button>
              );
            })}
          </div>
        ) : (
          <div className="flex flex-wrap items-center justify-center gap-2">
            <select
              aria-label="Pilih Masa Bakti Kepengurusan"
              value={selectedId}
              onChange={(e) => onSelect(e.target.value)}
              className="rounded-full border border-slate-300 bg-white px-3.5 py-1 text-xs font-semibold text-slate-800 focus:outline-none focus:border-brand-blue"
            >
              <option value="current">{currentLabel} (Kepengurusan Terakhir)</option>
              {archives.map((arch) => (
                <option key={arch.id} value={arch.id}>
                  Arsip: {arch.label}
                </option>
              ))}
            </select>
            {isViewingArchive && (
              <button
                type="button"
                onClick={() => onSelect('current')}
                className="inline-flex items-center gap-1 rounded-full bg-brand-night text-white px-3 py-1 text-xs font-bold hover:bg-brand-blue-dark transition-colors"
              >
                <RotateCcw className="w-3 h-3" />
                <span>Kepengurusan Terakhir</span>
              </button>
            )}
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
            <span>Kembali ke Kepengurusan Terakhir</span>
          </button>
        </div>
      )}
    </div>
  );
}
