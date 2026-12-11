'use client';

import React, { useState } from 'react';
import { Award, Building2, GraduationCap, ShieldCheck, Trophy } from 'lucide-react';
import type { PtnYearRecord } from '@/lib/ptnStats';

interface PtnStatsClientProps {
  records: PtnYearRecord[];
}

export default function PtnStatsClient({ records }: PtnStatsClientProps) {
  const [activeId, setActiveId] = useState<string>(records[0]?.id || '');

  if (records.length === 0) {
    return (
      <div className="rounded-2xl border border-dashed border-slate-200 bg-slate-50/70 py-14 px-6 text-center space-y-2">
        <GraduationCap className="w-10 h-10 text-slate-300 mx-auto" />
        <p className="text-sm font-semibold text-slate-600">
          Data sebaran lulusan PTN sedang disiapkan oleh pihak sekolah.
        </p>
      </div>
    );
  }

  const current = records.find((r) => r.id === activeId) || records[0];
  const totalAccepted =
    current.snbp + current.snbt + current.mandiri + current.kedinasan;
  const maxCampusCount = Math.max(1, ...current.campuses.map((c) => c.count));

  return (
    <div className="space-y-7">
      {/* Switcher Tahun Lulus */}
      {records.length > 1 && (
        <div className="flex flex-wrap items-center gap-2">
          {records.map((rec) => (
            <button
              key={rec.id}
              type="button"
              onClick={() => setActiveId(rec.id)}
              className={`rounded-full px-4 py-1.5 text-xs font-bold transition-colors ${
                current.id === rec.id
                  ? 'bg-brand-night text-white shadow-xs'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              Lulusan {rec.year}
            </button>
          ))}
        </div>
      )}

      {/* 4 Kartu Ringkasan KPI */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-2xl bg-gradient-to-br from-brand-night to-brand-blue-dark text-white p-5 shadow-sm">
          <div className="flex items-center justify-between text-brand-gold-light text-xs font-bold uppercase tracking-wider">
            <span>Total Diterima</span>
            <GraduationCap className="w-4 h-4" />
          </div>
          <div className="font-display text-3xl sm:text-4xl font-extrabold mt-2">
            {totalAccepted}
          </div>
          <div className="text-[11px] text-slate-300 mt-1">
            Siswa Lulusan {current.year}
          </div>
        </div>

        <div className="rounded-2xl bg-sky-50/80 border border-sky-200/80 p-5">
          <div className="flex items-center justify-between text-brand-blue-dark text-xs font-bold uppercase tracking-wider">
            <span>Jalur SNBP</span>
            <Award className="w-4 h-4" />
          </div>
          <div className="font-display text-3xl sm:text-4xl font-extrabold text-brand-night mt-2">
            {current.snbp}
          </div>
          <div className="text-[11px] text-slate-500 mt-1">Seleksi Prestasi</div>
        </div>

        <div className="rounded-2xl bg-emerald-50/80 border border-emerald-200/80 p-5">
          <div className="flex items-center justify-between text-emerald-700 text-xs font-bold uppercase tracking-wider">
            <span>Jalur SNBT</span>
            <Trophy className="w-4 h-4" />
          </div>
          <div className="font-display text-3xl sm:text-4xl font-extrabold text-brand-night mt-2">
            {current.snbt}
          </div>
          <div className="text-[11px] text-slate-500 mt-1">Seleksi Berbasis Tes</div>
        </div>

        <div className="rounded-2xl bg-amber-50/80 border border-amber-200/80 p-5">
          <div className="flex items-center justify-between text-amber-800 text-xs font-bold uppercase tracking-wider">
            <span>Kedinasan &amp; Mandiri</span>
            <ShieldCheck className="w-4 h-4" />
          </div>
          <div className="font-display text-3xl sm:text-4xl font-extrabold text-brand-night mt-2">
            {current.kedinasan + current.mandiri}
          </div>
          <div className="text-[11px] text-slate-500 mt-1">
            {current.kedinasan} Kedinasan · {current.mandiri} Mandiri
          </div>
        </div>
      </div>

      {current.note && (
        <div className="rounded-2xl bg-slate-50 border border-slate-200/80 px-4 py-3 text-xs sm:text-sm text-slate-600 leading-relaxed">
          {current.note}
        </div>
      )}

      {/* Daftar Sebaran Perguruan Tinggi */}
      {current.campuses.length > 0 && (
        <div className="space-y-3">
          <div className="flex items-center gap-2">
            <Building2 className="w-4 h-4 text-brand-blue-dark" />
            <h2 className="font-display text-base sm:text-lg font-extrabold text-brand-night">
              Perguruan Tinggi Tujuan — Angkatan {current.year}
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {current.campuses.map((campus, idx) => {
              const pct = Math.max(8, Math.round((campus.count / maxCampusCount) * 100));
              return (
                <div
                  key={`${campus.name}-${idx}`}
                  className="rounded-xl border border-slate-200/85 bg-white p-3.5 space-y-2"
                >
                  <div className="flex items-center justify-between gap-2 text-xs sm:text-sm">
                    <span className="font-bold text-brand-night truncate">
                      {idx + 1}. {campus.name}
                    </span>
                    <span className="font-extrabold text-brand-blue-dark shrink-0">
                      {campus.count} siswa
                    </span>
                  </div>
                  <div className="h-2 w-full rounded-full bg-slate-100 overflow-hidden">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-brand-blue-dark to-brand-blue"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
