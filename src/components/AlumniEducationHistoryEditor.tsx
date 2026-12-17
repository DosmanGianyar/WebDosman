'use client';

import React from 'react';
import { GraduationCap, Plus, Trash2 } from 'lucide-react';
import {
  ADMISSION_PATH_OPTIONS,
  EDUCATION_LEVEL_OPTIONS,
  MIN_GRADUATION_YEAR,
  type AlumniEducationRecord,
} from '@/lib/tracerStudy';

interface AlumniEducationHistoryEditorProps {
  items: AlumniEducationRecord[];
  onChange: (next: AlumniEducationRecord[]) => void;
  title?: string;
  description?: string;
  compact?: boolean;
}

export default function AlumniEducationHistoryEditor({
  items,
  onChange,
  title = 'Riwayat Pendidikan Tinggi / Kuliah (Track Record Kampus)',
  description = 'Tambahkan semua jenjang kuliah yang pernah atau sedang dijalani (D1/D2/D3/D4, S1 lebih dari satu, Profesi, S2, S3, Kedinasan).',
  compact = false,
}: AlumniEducationHistoryEditorProps) {
  const maxYear = new Date().getFullYear() + 10;

  const addItem = () => {
    if (items.length >= 10) return;
    onChange([
      ...items,
      {
        id: `edu-${Date.now()}-${items.length + 1}`,
        level: 'S1 / Sarjana',
        institution: '',
        major: '',
        admissionPath: '',
        entryYear: null,
        graduationYear: null,
        isGraduated: true,
      },
    ]);
  };

  const updateItem = (idx: number, patch: Partial<AlumniEducationRecord>) => {
    onChange(items.map((item, i) => (i === idx ? { ...item, ...patch } : item)));
  };

  const removeItem = (idx: number) => {
    onChange(items.filter((_, i) => i !== idx));
  };

  return (
    <div
      className={`rounded-2xl border border-sky-200/80 bg-[#F7FBFF] ${
        compact ? 'p-3 space-y-2.5' : 'p-4 space-y-3'
      }`}
    >
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="space-y-0.5">
          <div className="flex items-center gap-1.5 text-xs font-bold text-[#16163f]">
            <GraduationCap className="w-4 h-4 text-[#058fd3] shrink-0" />
            <span>{title}</span>
          </div>
          <p className="text-[11px] text-slate-500 leading-snug">{description}</p>
        </div>
        <button
          type="button"
          onClick={addItem}
          disabled={items.length >= 10}
          className="inline-flex items-center gap-1 rounded-xl bg-[#058fd3] hover:bg-[#16163f] text-white font-bold text-[11px] px-3 py-1.5 transition disabled:opacity-50"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>Tambah Riwayat Kuliah</span>
        </button>
      </div>

      {items.length === 0 ? (
        <div className="rounded-xl border border-dashed border-sky-200 bg-white/80 px-3 py-3 text-center text-[11px] text-slate-500">
          Belum ada riwayat pendidikan tinggi ditambahkan. Klik{' '}
          <strong className="text-[#058fd3]">+ Tambah Riwayat Kuliah</strong> jika Anda pernah / sedang
          menempuh D1/D2/D3/D4, S1 (bisa lebih dari 1), Profesi, S2, atau S3.
        </div>
      ) : (
        <div className="space-y-2.5">
          {items.map((edu, idx) => (
            <div
              key={edu.id || idx}
              className="rounded-xl border border-slate-200 bg-white p-3 space-y-2.5"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-bold text-[#015F91]">
                  Riwayat Kuliah #{idx + 1}
                </span>
                <button
                  type="button"
                  onClick={() => removeItem(idx)}
                  className="inline-flex items-center gap-1 text-[11px] font-semibold text-red-600 hover:text-red-700"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>Hapus</span>
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                <div>
                  <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                    Jenjang Pendidikan
                  </label>
                  <select
                    value={edu.level}
                    onChange={(e) => updateItem(idx, { level: e.target.value })}
                    className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs"
                  >
                    {EDUCATION_LEVEL_OPTIONS.map((opt) => (
                      <option key={opt} value={opt}>
                        {opt}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                    Nama Universitas / Kampus / Politeknik <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    value={edu.institution}
                    onChange={(e) => updateItem(idx, { institution: e.target.value })}
                    placeholder="Contoh: Universitas Udayana, ITB, Poltek Negeri Bali"
                    className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <div>
                  <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                    Jurusan / Program Studi
                  </label>
                  <input
                    type="text"
                    value={edu.major}
                    onChange={(e) => updateItem(idx, { major: e.target.value })}
                    placeholder="Contoh: Pendidikan Matematika, Kedokteran, Teknik Sipil"
                    className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                    Jalur Masuk (opsional)
                  </label>
                  <select
                    value={edu.admissionPath}
                    onChange={(e) => updateItem(idx, { admissionPath: e.target.value })}
                    className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs"
                  >
                    <option value="">— Pilih jalur —</option>
                    {ADMISSION_PATH_OPTIONS.map((opt) => (
                      <option key={opt} value={opt}>
                        {opt}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 items-end">
                <div>
                  <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                    Status Studi
                  </label>
                  <select
                    value={edu.isGraduated ? 'lulus' : 'sedang'}
                    onChange={(e) => {
                      const grad = e.target.value === 'lulus';
                      updateItem(idx, {
                        isGraduated: grad,
                        graduationYear: grad ? edu.graduationYear : null,
                      });
                    }}
                    className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs"
                  >
                    <option value="lulus">Sudah Lulus / Tamat</option>
                    <option value="sedang">Masih / Sedang Kuliah</option>
                  </select>
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                    Tahun Masuk (opsional)
                  </label>
                  <input
                    type="number"
                    min={MIN_GRADUATION_YEAR}
                    max={maxYear}
                    value={edu.entryYear ?? ''}
                    onChange={(e) =>
                      updateItem(idx, {
                        entryYear: e.target.value.trim() ? Number(e.target.value) : null,
                      })
                    }
                    placeholder="Contoh: 2015"
                    className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                    Tahun Lulus {edu.isGraduated ? '(opsional)' : '(otomatis kosong)'}
                  </label>
                  <input
                    type="number"
                    min={MIN_GRADUATION_YEAR}
                    max={maxYear}
                    disabled={!edu.isGraduated}
                    value={edu.isGraduated ? (edu.graduationYear ?? '') : ''}
                    onChange={(e) =>
                      updateItem(idx, {
                        graduationYear: e.target.value.trim() ? Number(e.target.value) : null,
                      })
                    }
                    placeholder={edu.isGraduated ? 'Contoh: 2019' : 'Sedang kuliah'}
                    className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs disabled:bg-slate-100 disabled:text-slate-400"
                  />
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
