'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { Layers } from 'lucide-react';
import StudentOrgAdminTab from '@/components/StudentOrgAdminTab';
import { matchesAnyUnit } from '@/lib/simak';
import { parseExtraOrg } from '@/lib/studentOrg';
import type { ExtracurricularDTO } from '@/lib/extracurriculars';

interface ExtraOrgAdminTabProps {
  adminUnit: string;
  isGlobalAdmin: boolean;
  onNotify: (msg: string) => void;
}

export default function ExtraOrgAdminTab({
  adminUnit,
  isGlobalAdmin,
  onNotify,
}: ExtraOrgAdminTabProps) {
  const [extras, setExtras] = useState<ExtracurricularDTO[]>([]);
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    fetch('/api/extracurriculars', { cache: 'no-store' })
      .then((res) => (res.ok ? res.json() : { extracurriculars: [] }))
      .then((data) => {
        const all = Array.isArray(data.extracurriculars)
          ? (data.extracurriculars as ExtracurricularDTO[])
          : [];
        const allowed = isGlobalAdmin
          ? all
          : all.filter((e) => matchesAnyUnit(adminUnit, e.name));
        setExtras(allowed);
        if (allowed.length > 0) {
          setSelectedId((prev) =>
            prev && allowed.some((e) => e.id === prev) ? prev : allowed[0].id
          );
        }
      })
      .finally(() => setLoading(false));
  }, [adminUnit, isGlobalAdmin]);

  const selected = useMemo(
    () => extras.find((e) => e.id === selectedId) || null,
    [extras, selectedId]
  );

  if (loading) {
    return (
      <div className="bg-white rounded-2xl border border-slate-200 p-10 text-center text-sm text-slate-500">
        Memuat data ekstrakurikuler Anda...
      </div>
    );
  }

  if (extras.length === 0) {
    return (
      <div className="bg-white rounded-2xl border border-slate-200 p-10 text-center space-y-2">
        <Layers className="w-8 h-8 text-slate-300 mx-auto" />
        <p className="text-sm font-semibold text-slate-700">
          Unit ekstrakurikuler Anda belum ditemukan di daftar website.
        </p>
        <p className="text-xs text-slate-500">
          Hubungi Admin Sekolah untuk menjalankan <strong>Sinkron SIMAK</strong> agar unit ekstrakurikuler Anda muncul di sini.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      {extras.length > 1 && (
        <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-xs flex flex-wrap items-center gap-3">
          <span className="text-xs font-bold text-slate-700">Pilih Ekstrakurikuler:</span>
          <div className="flex flex-wrap gap-1.5">
            {extras.map((ex) => (
              <button
                key={ex.id}
                type="button"
                onClick={() => setSelectedId(ex.id)}
                className={`rounded-xl px-3.5 py-1.5 text-xs font-bold transition-colors ${
                  selectedId === ex.id
                    ? 'bg-[#16163f] text-white'
                    : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                }`}
              >
                {ex.name}
              </button>
            ))}
          </div>
        </div>
      )}

      {selected && (
        <StudentOrgAdminTab
          key={`extra-org-${selected.id}`}
          initialData={parseExtraOrg(selected)}
          saveEndpoint={`/api/extracurriculars/${selected.id}/structure`}
          publicPath={`/ekstrakurikuler/${selected.id}`}
          onSaved={(serialized) => {
            setExtras((prev) =>
              prev.map((e) => (e.id === selected.id ? { ...e, structureJson: serialized } : e))
            );
            onNotify(`Bagan pengurus ${selected.name} berhasil disimpan`);
          }}
        />
      )}
    </div>
  );
}
