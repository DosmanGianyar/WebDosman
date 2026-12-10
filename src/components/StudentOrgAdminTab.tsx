'use client';

import React, { useState } from 'react';
import {
  Save,
  Plus,
  Trash2,
  Upload,
  ExternalLink,
  CheckCircle2,
  AlertCircle,
  RefreshCw,
} from 'lucide-react';
import { compressImageForUpload } from '@/lib/imageClient';
import type {
  ExecutiveTier,
  StudentOrgData,
  StudentOrgDivision,
  StudentOrgMember,
} from '@/lib/studentOrg';

interface StudentOrgAdminTabProps {
  initialData: StudentOrgData;
  settingKey: 'osisStructureJson' | 'mpkStructureJson';
  publicPath: string;
  onSaved: (serialized: string) => void;
}

export default function StudentOrgAdminTab({
  initialData,
  settingKey,
  publicPath,
  onSaved,
}: StudentOrgAdminTabProps) {
  const [data, setData] = useState<StudentOrgData>(initialData);
  const [saving, setSaving] = useState(false);
  const [syncing, setSyncing] = useState(false);
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');

  const isMpk = data.orgType === 'mpk';

  async function handleSyncSimak() {
    setSyncing(true);
    setError('');
    setNotice('');
    try {
      const res = await fetch('/api/sync/simak-student-org', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ orgType: data.orgType }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || `Gagal menarik data ${isMpk ? 'MPK' : 'OSIS'} dari SIMAK`);
      if (json.data) {
        setData(json.data as StudentOrgData);
      }
      if (json.serialized) {
        onSaved(json.serialized);
      }
      const st = json.stats || {};
      setNotice(
        `Berhasil sinkron ${isMpk ? 'MPK' : 'OSIS'} dari SIMAK (${st.advisors || 0} pembina, ${st.executives || 0} pengurus inti, ${st.divisions || 0} bidang/komisi, total ${st.totalMembers || 0} siswa). Foto yang sudah diunggah manual tetap dipertahankan.`
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal menarik data dari SIMAK');
    } finally {
      setSyncing(false);
    }
  }

  async function uploadPhoto(file: File): Promise<string> {
    const compressed = await compressImageForUpload(file, {
      maxDimension: 1000,
      quality: 0.85,
    });
    const fd = new FormData();
    fd.append('file', compressed);
    const res = await fetch('/api/upload', { method: 'POST', body: fd });
    const json = await res.json();
    if (!res.ok) throw new Error(json.error || 'Gagal mengunggah gambar');
    return json.url as string;
  }

  async function handleSave() {
    setSaving(true);
    setError('');
    setNotice('');
    try {
      const serialized = JSON.stringify(data);
      const res = await fetch('/api/settings', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ [settingKey]: serialized }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(json.error || 'Gagal menyimpan struktur');
      onSaved(serialized);
      setNotice(`Struktur ${isMpk ? 'MPK' : 'OSIS'} berhasil disimpan.`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal menyimpan');
    } finally {
      setSaving(false);
    }
  }

  function updateMemberList(
    field: 'advisors' | 'executives',
    idx: number,
    patch: Partial<StudentOrgMember>
  ) {
    setData((prev) => ({
      ...prev,
      [field]: prev[field].map((m, i) => (i === idx ? { ...m, ...patch } : m)),
    }));
  }

  function addMember(field: 'advisors' | 'executives') {
    const newItem: StudentOrgMember = {
      id: `${field}-${Date.now()}`,
      roleTitle: field === 'advisors' ? 'Pembina' : 'Pengurus Inti',
      name: '',
      className: '',
      photoUrl: '',
      ...(field === 'executives' ? { tier: 'sekretaris_bendahara' as ExecutiveTier } : {}),
    };
    setData((prev) => ({ ...prev, [field]: [...prev[field], newItem] }));
  }

  function removeMember(field: 'advisors' | 'executives', idx: number) {
    setData((prev) => ({
      ...prev,
      [field]: prev[field].filter((_, i) => i !== idx),
    }));
  }

  function updateDivision(idx: number, patch: Partial<StudentOrgDivision>) {
    setData((prev) => ({
      ...prev,
      divisions: prev.divisions.map((d, i) => (i === idx ? { ...d, ...patch } : d)),
    }));
  }

  function addDivision() {
    const n = data.divisions.length + 1;
    const newDiv: StudentOrgDivision = {
      id: `div-${Date.now()}`,
      name: isMpk ? `Komisi ${String.fromCharCode(64 + n)}` : `Seksi Bidang ${n}`,
      focus: '',
      coordinatorName: '',
      coordinatorRole: isMpk ? `Ketua Komisi` : `Koordinator Sekbid ${n}`,
      coordinatorClass: '',
      coordinatorPhoto: '',
      members: [],
    };
    setData((prev) => ({ ...prev, divisions: [...prev.divisions, newDiv] }));
  }

  function removeDivision(idx: number) {
    setData((prev) => ({
      ...prev,
      divisions: prev.divisions.filter((_, i) => i !== idx),
    }));
  }

  function addDivisionMember(divIdx: number) {
    setData((prev) => ({
      ...prev,
      divisions: prev.divisions.map((d, i) =>
        i === divIdx
          ? {
              ...d,
              members: [
                ...d.members,
                {
                  id: `m-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
                  roleTitle: 'Anggota',
                  name: '',
                  className: '',
                },
              ],
            }
          : d
      ),
    }));
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-lg font-bold text-slate-900">
            Editor Bagan &amp; Pengurus {isMpk ? 'MPK' : 'OSIS'}
          </h2>
          <p className="text-xs text-slate-600">
            Atur pengurus inti, jabatan, pembina, dan {isMpk ? 'komisi-komisi MPK' : 'seksi bidang OSIS'} beserta foto masing-masing.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <a
            href={publicPath}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
          >
            <ExternalLink className="w-3.5 h-3.5" />
            Lihat Bagan Publik
          </a>
          <button
            type="button"
            onClick={handleSyncSimak}
            disabled={syncing || saving}
            className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-bold text-white hover:bg-emerald-700 disabled:opacity-60"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${syncing ? 'animate-spin' : ''}`} />
            {syncing ? 'Menarik dari SIMAK...' : `Tarik Data ${isMpk ? 'MPK' : 'OSIS'} dari SIMAK`}
          </button>
          <button
            type="button"
            onClick={handleSave}
            disabled={saving || syncing}
            className="inline-flex items-center gap-1.5 rounded-xl bg-brand-blue-dark px-5 py-2 text-xs font-bold text-white hover:bg-brand-night disabled:opacity-60"
          >
            <Save className="w-3.5 h-3.5" />
            {saving ? 'Menyimpan...' : `Simpan Struktur ${isMpk ? 'MPK' : 'OSIS'}`}
          </button>
        </div>

        {error && (
          <div className="w-full rounded-xl bg-rose-50 border border-rose-200 px-4 py-2.5 text-xs text-rose-800 flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}
        {notice && (
          <div className="w-full rounded-xl bg-emerald-50 border border-emerald-200 px-4 py-2.5 text-xs text-emerald-800 flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>{notice}</span>
          </div>
        )}
      </div>

      {/* Identitas Organisasi */}
      <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs space-y-4">
        <h3 className="text-sm font-bold text-slate-900">Identitas &amp; Masa Bakti</h3>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Judul Halaman</label>
            <input
              type="text"
              value={data.title}
              onChange={(e) => setData((p) => ({ ...p, title: e.target.value }))}
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Masa Bakti</label>
            <input
              type="text"
              value={data.period}
              onChange={(e) => setData((p) => ({ ...p, period: e.target.value }))}
              placeholder="Masa Bakti 2025/2026"
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Logo Organisasi</label>
            <div className="flex items-center gap-2">
              <label className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-3 py-2 text-xs font-semibold text-white cursor-pointer hover:bg-slate-800">
                <Upload className="w-3.5 h-3.5" />
                Upload Logo
                <input
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={async (e) => {
                    const f = e.target.files?.[0];
                    if (!f) return;
                    try {
                      const url = await uploadPhoto(f);
                      setData((p) => ({ ...p, logoUrl: url }));
                    } catch (err) {
                      setError(err instanceof Error ? err.message : 'Gagal upload');
                    }
                    e.target.value = '';
                  }}
                />
              </label>
              {data.logoUrl && (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={data.logoUrl} alt="Logo" className="w-8 h-8 object-contain rounded border" />
              )}
            </div>
          </div>
        </div>
        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1">Deskripsi Singkat</label>
          <textarea
            rows={2}
            value={data.description}
            onChange={(e) => setData((p) => ({ ...p, description: e.target.value }))}
            className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs"
          />
        </div>
      </div>

      {/* Pembina & Pengurus Inti */}
      {(
        [
          { key: 'advisors' as const, title: 'Penanggung Jawab & Pembina', isExec: false },
          { key: 'executives' as const, title: 'Pengurus Inti / BPH (Ketua, Wakil, Sekretaris, Bendahara)', isExec: true },
        ]
      ).map((section) => (
        <div
          key={section.key}
          className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs space-y-4"
        >
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-sm font-bold text-slate-900">{section.title}</h3>
            <button
              type="button"
              onClick={() => addMember(section.key)}
              className="inline-flex items-center gap-1 rounded-xl bg-slate-100 px-3 py-1.5 text-xs font-semibold text-slate-800 hover:bg-slate-200"
            >
              <Plus className="w-3.5 h-3.5" />
              Tambah
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {data[section.key].map((member, idx) => (
              <div
                key={member.id}
                className="rounded-xl border border-slate-200 bg-slate-50/60 p-3.5 space-y-3"
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2.5">
                    <div className="w-10 h-10 rounded-full overflow-hidden bg-white border border-slate-200 flex items-center justify-center text-xs font-bold text-slate-500">
                      {member.photoUrl ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={member.photoUrl}
                          alt={member.name}
                          className="w-full h-full object-cover object-top"
                        />
                      ) : (
                        'Foto'
                      )}
                    </div>
                    <label className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-semibold text-slate-700 cursor-pointer hover:bg-slate-50">
                      <Upload className="w-3 h-3" />
                      Upload Foto
                      <input
                        type="file"
                        accept="image/*"
                        className="hidden"
                        onChange={async (e) => {
                          const f = e.target.files?.[0];
                          if (!f) return;
                          try {
                            const url = await uploadPhoto(f);
                            updateMemberList(section.key, idx, { photoUrl: url });
                          } catch (err) {
                            setError(err instanceof Error ? err.message : 'Gagal upload');
                          }
                          e.target.value = '';
                        }}
                      />
                    </label>
                  </div>
                  <button
                    type="button"
                    onClick={() => removeMember(section.key, idx)}
                    className="rounded-lg p-1.5 text-rose-600 hover:bg-rose-50"
                    title="Hapus"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <input
                    type="text"
                    value={member.roleTitle}
                    onChange={(e) =>
                      updateMemberList(section.key, idx, { roleTitle: e.target.value })
                    }
                    placeholder="Jabatan (mis. Ketua Umum)"
                    className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs"
                  />
                  <input
                    type="text"
                    value={member.name}
                    onChange={(e) => updateMemberList(section.key, idx, { name: e.target.value })}
                    placeholder="Nama Lengkap"
                    className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs"
                  />
                  <input
                    type="text"
                    value={member.className}
                    onChange={(e) =>
                      updateMemberList(section.key, idx, { className: e.target.value })
                    }
                    placeholder={section.isExec ? 'Kelas (mis. XI-1)' : 'Jabatan / Keterangan'}
                    className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs"
                  />
                  {section.isExec && (
                    <select
                      value={member.tier || 'sekretaris_bendahara'}
                      onChange={(e) =>
                        updateMemberList(section.key, idx, {
                          tier: e.target.value as ExecutiveTier,
                        })
                      }
                      className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs"
                    >
                      <option value="ketua">Tingkat 1: Ketua Umum</option>
                      <option value="wakil">Tingkat 2: Wakil Ketua</option>
                      <option value="sekretaris_bendahara">Tingkat 3: Sekretaris / Bendahara</option>
                    </select>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      ))}

      {/* Seksi Bidang / Komisi */}
      <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs space-y-4">
        <div className="flex items-center justify-between gap-2">
          <h3 className="text-sm font-bold text-slate-900">
            {isMpk ? 'Komisi-Komisi MPK' : 'Seksi Bidang OSIS'}
          </h3>
          <button
            type="button"
            onClick={addDivision}
            className="inline-flex items-center gap-1 rounded-xl bg-slate-100 px-3 py-1.5 text-xs font-semibold text-slate-800 hover:bg-slate-200"
          >
            <Plus className="w-3.5 h-3.5" />
            Tambah {isMpk ? 'Komisi' : 'Seksi Bidang'}
          </button>
        </div>

        <div className="space-y-4">
          {data.divisions.map((div, dIdx) => (
            <div
              key={div.id}
              className="rounded-xl border border-slate-200 bg-slate-50/60 p-4 space-y-3"
            >
              <div className="flex items-center justify-between gap-2">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 flex-1">
                  <input
                    type="text"
                    value={div.name}
                    onChange={(e) => updateDivision(dIdx, { name: e.target.value })}
                    placeholder={isMpk ? 'Nama Komisi' : 'Nama Seksi Bidang'}
                    className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold"
                  />
                  <input
                    type="text"
                    value={div.focus}
                    onChange={(e) => updateDivision(dIdx, { focus: e.target.value })}
                    placeholder="Bidang / Fokus Kerja"
                    className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs"
                  />
                </div>
                <button
                  type="button"
                  onClick={() => removeDivision(dIdx)}
                  className="rounded-lg p-1.5 text-rose-600 hover:bg-rose-50"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                <input
                  type="text"
                  value={div.coordinatorRole}
                  onChange={(e) => updateDivision(dIdx, { coordinatorRole: e.target.value })}
                  placeholder="Jabatan Koordinator"
                  className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs"
                />
                <input
                  type="text"
                  value={div.coordinatorName}
                  onChange={(e) => updateDivision(dIdx, { coordinatorName: e.target.value })}
                  placeholder="Nama Koordinator"
                  className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs"
                />
                <input
                  type="text"
                  value={div.coordinatorClass}
                  onChange={(e) => updateDivision(dIdx, { coordinatorClass: e.target.value })}
                  placeholder="Kelas Koordinator"
                  className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs"
                />
              </div>

              {/* Anggota */}
              <div className="pt-2 border-t border-slate-200/70 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-bold text-slate-600">
                    Anggota ({div.members.length})
                  </span>
                  <button
                    type="button"
                    onClick={() => addDivisionMember(dIdx)}
                    className="text-[11px] font-semibold text-brand-blue-dark hover:underline"
                  >
                    + Tambah Anggota
                  </button>
                </div>

                {div.members.map((m, mIdx) => (
                  <div key={m.id} className="flex flex-wrap sm:flex-nowrap items-center gap-2">
                    <input
                      type="text"
                      value={m.name}
                      onChange={(e) =>
                        updateDivision(dIdx, {
                          members: div.members.map((x, j) =>
                            j === mIdx ? { ...x, name: e.target.value } : x
                          ),
                        })
                      }
                      placeholder="Nama Anggota"
                      className="flex-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs"
                    />
                    <input
                      type="text"
                      value={m.roleTitle}
                      onChange={(e) =>
                        updateDivision(dIdx, {
                          members: div.members.map((x, j) =>
                            j === mIdx ? { ...x, roleTitle: e.target.value } : x
                          ),
                        })
                      }
                      placeholder="Jabatan"
                      className="w-36 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs"
                    />
                    <input
                      type="text"
                      value={m.className}
                      onChange={(e) =>
                        updateDivision(dIdx, {
                          members: div.members.map((x, j) =>
                            j === mIdx ? { ...x, className: e.target.value } : x
                          ),
                        })
                      }
                      placeholder="Kelas"
                      className="w-24 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs"
                    />
                    <button
                      type="button"
                      onClick={() =>
                        updateDivision(dIdx, {
                          members: div.members.filter((_, j) => j !== mIdx),
                        })
                      }
                      className="rounded-lg p-1 text-rose-600 hover:bg-rose-50"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
