'use client';

import React, { useState } from 'react';
import { swalConfirm } from '@/lib/swal';
import {
  Save,
  Plus,
  Trash2,
  Upload,
  ExternalLink,
  CheckCircle2,
  AlertCircle,
  Archive,
  FileText,
  History,
  RotateCcw,
} from 'lucide-react';
import { compressImageForUpload } from '@/lib/imageClient';
import ImageCropRotateModal from '@/components/ImageCropRotateModal';
import {
  activateArchivedStudentOrgPeriod,
  addHistoricalStudentOrgArchive,
  startNewStudentOrgPeriod,
  suggestNextPeriodLabel,
  suggestPreviousPeriodLabel,
  type ExecutiveTier,
  type StudentOrgData,
  type StudentOrgDivision,
  type StudentOrgMember,
} from '@/lib/studentOrg';

interface StudentOrgAdminTabProps {
  initialData: StudentOrgData;
  settingKey?: 'osisStructureJson' | 'mpkStructureJson';
  saveEndpoint?: string;
  publicPath: string;
  onSaved: (serialized: string) => void;
}

export default function StudentOrgAdminTab({
  initialData,
  settingKey,
  saveEndpoint,
  publicPath,
  onSaved,
}: StudentOrgAdminTabProps) {
  const [data, setData] = useState<StudentOrgData>(initialData);
  const [editingArchiveId, setEditingArchiveId] = useState<string | null>(null);
  const [showNewPeriodPanel, setShowNewPeriodPanel] = useState(false);
  const [newPeriodInput, setNewPeriodInput] = useState(() =>
    suggestNextPeriodLabel(initialData.period)
  );
  const [showPastArchivePanel, setShowPastArchivePanel] = useState(false);
  const [pastArchiveInput, setPastArchiveInput] = useState(() =>
    suggestPreviousPeriodLabel(initialData.period)
  );
  const [keepAdvisorsOnNewPeriod, setKeepAdvisorsOnNewPeriod] = useState(true);
  const [keepTemplatesOnNewPeriod, setKeepTemplatesOnNewPeriod] = useState(true);
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');
  const [rosterSearch, setRosterSearch] = useState('');
  const [uploadingId, setUploadingId] = useState<string | null>(null);
  const [cropModal, setCropModal] = useState<{
    src: string;
    title: string;
    uploadingKey: string;
    onUploaded: (url: string) => void;
  } | null>(null);

  function closeCropModal() {
    if (cropModal?.src.startsWith('blob:')) {
      URL.revokeObjectURL(cropModal.src);
    }
    setCropModal(null);
  }

  function openPhotoCropper(
    file: File,
    uploadingKey: string,
    title: string,
    onUploaded: (url: string) => void
  ) {
    setError('');
    const blobUrl = URL.createObjectURL(file);
    setCropModal({ src: blobUrl, title, uploadingKey, onUploaded });
  }

  const isMpk = data.orgType === 'mpk';
  const isEkstra = data.orgType === 'ekstra';
  const orgLabel = isMpk ? 'MPK' : isEkstra ? 'Ekstrakurikuler' : 'OSIS';
  const archives = data.archives || [];
  const editingArchive = editingArchiveId
    ? archives.find((a) => a.id === editingArchiveId) || null
    : null;

  const workingData: StudentOrgData = editingArchive
    ? {
        ...data,
        title: editingArchive.title,
        subtitle: editingArchive.subtitle,
        period: editingArchive.period,
        description: editingArchive.description,
        logoUrl: editingArchive.logoUrl,
        advisors: editingArchive.advisors,
        executives: editingArchive.executives,
        divisions: editingArchive.divisions,
        rosterMembers: editingArchive.rosterMembers || [],
        workPrograms: editingArchive.workPrograms || [],
        workProgramPdfUrl: editingArchive.workProgramPdfUrl || '',
        workProgramPdfName: editingArchive.workProgramPdfName || '',
      }
    : data;

  const rosterList = Array.isArray(workingData.rosterMembers) ? workingData.rosterMembers : [];
  const workProgramList = Array.isArray(workingData.workPrograms) ? workingData.workPrograms : [];
  const filteredRosterEntries = rosterList
    .map((member, idx) => ({ member, idx }))
    .filter(({ member }) => {
      const q = rosterSearch.trim().toLowerCase();
      if (!q) return true;
      return (
        member.name.toLowerCase().includes(q) ||
        (member.className || '').toLowerCase().includes(q)
      );
    });

  function updateWorkingData(updater: (cur: StudentOrgData) => StudentOrgData) {
    setData((prev) => {
      if (!editingArchiveId) {
        return updater(prev);
      }
      const prevArchives = prev.archives || [];
      const target = prevArchives.find((a) => a.id === editingArchiveId);
      if (!target) return updater(prev);
      const asOrg: StudentOrgData = {
        ...prev,
        title: target.title,
        subtitle: target.subtitle,
        period: target.period,
        description: target.description,
        logoUrl: target.logoUrl,
        advisors: target.advisors,
        executives: target.executives,
        divisions: target.divisions,
        rosterMembers: target.rosterMembers || [],
        workPrograms: target.workPrograms || [],
        workProgramPdfUrl: target.workProgramPdfUrl || '',
        workProgramPdfName: target.workProgramPdfName || '',
      };
      const updated = updater(asOrg);
      return {
        ...prev,
        archives: prevArchives.map((a) =>
          a.id === editingArchiveId
            ? {
                ...a,
                period: updated.period,
                title: updated.title,
                subtitle: updated.subtitle,
                description: updated.description,
                logoUrl: updated.logoUrl,
                advisors: updated.advisors,
                executives: updated.executives,
                divisions: updated.divisions,
                rosterMembers: updated.rosterMembers || [],
                workPrograms: updated.workPrograms || [],
                workProgramPdfUrl: updated.workProgramPdfUrl || '',
                workProgramPdfName: updated.workProgramPdfName || '',
              }
            : a
        ),
      };
    });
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

  async function uploadPdf(file: File): Promise<string> {
    const isPdf =
      file.type === 'application/pdf' || file.name.toLowerCase().endsWith('.pdf');
    if (!isPdf) {
      throw new Error('File program kerja harus berformat PDF (.pdf).');
    }
    if (file.size > 12 * 1024 * 1024) {
      throw new Error('Ukuran file PDF maksimal 12 MB.');
    }
    const fd = new FormData();
    fd.append('file', file);
    const res = await fetch('/api/upload', { method: 'POST', body: fd });
    const json = await res.json();
    if (!res.ok) throw new Error(json.error || 'Gagal mengunggah file PDF');
    return json.url as string;
  }

  async function persistOrgData(targetData: StudentOrgData, successMsg: string) {
    if (!String(targetData.period || '').trim()) {
      setError('Masa bakti kepengurusan wajib diisi.');
      return false;
    }
    setSaving(true);
    setError('');
    setNotice('');
    try {
      const serialized = JSON.stringify(targetData);
      const endpoint = saveEndpoint || '/api/settings';
      const payload = saveEndpoint
        ? { structureJson: serialized }
        : { [settingKey || 'osisStructureJson']: serialized };

      const res = await fetch(endpoint, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(json.error || 'Gagal menyimpan struktur');
      const finalSerialized =
        typeof json.serialized === 'string' && json.serialized.trim()
          ? json.serialized
          : serialized;
      try {
        setData(JSON.parse(finalSerialized) as StudentOrgData);
      } catch {
        setData(targetData);
      }
      onSaved(finalSerialized);
      setNotice(successMsg);
      return true;
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal menyimpan');
      return false;
    } finally {
      setSaving(false);
    }
  }

  async function handleSave() {
    if (editingArchive && !String(editingArchive.period || '').trim()) {
      setError('Masa bakti pada arsip tidak boleh kosong.');
      return;
    }
    await persistOrgData(
      data,
      editingArchive
        ? `Arsip ${orgLabel} (${editingArchive.period}) berhasil diperbarui tanpa mengubah kepengurusan aktif.`
        : `Struktur ${orgLabel} berhasil disimpan.`
    );
  }

  async function handleStartNewPeriod() {
    const rawNew = newPeriodInput.trim();
    if (!rawNew) {
      setError('Masukkan label masa bakti baru terlebih dahulu.');
      return;
    }
    if (rawNew.toLowerCase() === data.period.trim().toLowerCase()) {
      setError('Masa bakti baru harus berbeda dari masa bakti aktif saat ini.');
      return;
    }
    const nextOrg = startNewStudentOrgPeriod(data, rawNew, {
      keepAdvisors: keepAdvisorsOnNewPeriod,
      keepDivisionTemplates: keepTemplatesOnNewPeriod,
    });
    const ok = await persistOrgData(
      nextOrg,
      `Kepengurusan "${data.period}" disimpan ke arsip permanen. Masa bakti baru "${nextOrg.period}" sekarang aktif.`
    );
    if (ok) {
      setEditingArchiveId(null);
      setShowNewPeriodPanel(false);
      setNewPeriodInput(suggestNextPeriodLabel(nextOrg.period));
    }
  }

  async function handleAddPastArchive() {
    const rawPast = pastArchiveInput.trim();
    if (!rawPast) {
      setError('Masukkan label masa bakti arsip terlebih dahulu (contoh: Masa Bakti 2025/2026).');
      return;
    }
    if (rawPast.toLowerCase() === data.period.trim().toLowerCase()) {
      setError('Label arsip harus berbeda dari masa bakti aktif saat ini.');
      return;
    }
    const { nextOrg, archiveId } = addHistoricalStudentOrgArchive(data, rawPast, {
      keepAdvisors: keepAdvisorsOnNewPeriod,
      keepDivisionTemplates: keepTemplatesOnNewPeriod,
    });
    const ok = await persistOrgData(
      nextOrg,
      `Arsip "${rawPast}" berhasil ditambahkan tanpa mengubah kepengurusan aktif (${data.period}). Anda sekarang mengedit arsip tersebut.`
    );
    if (ok) {
      setEditingArchiveId(archiveId);
      setShowPastArchivePanel(false);
      setPastArchiveInput(suggestPreviousPeriodLabel(rawPast));
    }
  }

  async function handleActivateArchive(archiveId: string, label: string) {
    const confirmed = await swalConfirm({
      title: 'Aktifkan Kepengurusan Arsip?',
      text: `Jadikan "${label}" sebagai kepengurusan aktif? Kepengurusan aktif saat ini ("${data.period}") akan tetap tersimpan di arsip.`,
      confirmText: 'Ya, Aktifkan',
      icon: 'question',
      variant: 'primary',
    });
    if (!confirmed) {
      return;
    }
    const nextOrg = activateArchivedStudentOrgPeriod(data, archiveId);
    const ok = await persistOrgData(
      nextOrg,
      `Kepengurusan "${label}" kini aktif, sedangkan periode sebelumnya tetap tersimpan di arsip.`
    );
    if (ok) {
      setEditingArchiveId(null);
      setNewPeriodInput(suggestNextPeriodLabel(nextOrg.period));
    }
  }

  function updateMemberList(
    field: 'advisors' | 'executives',
    idx: number,
    patch: Partial<StudentOrgMember>
  ) {
    updateWorkingData((prev) => ({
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
    updateWorkingData((prev) => ({ ...prev, [field]: [...prev[field], newItem] }));
  }

  function removeMember(field: 'advisors' | 'executives', idx: number) {
    updateWorkingData((prev) => ({
      ...prev,
      [field]: prev[field].filter((_, i) => i !== idx),
    }));
  }

  function updateDivision(idx: number, patch: Partial<StudentOrgDivision>) {
    updateWorkingData((prev) => ({
      ...prev,
      divisions: prev.divisions.map((d, i) => (i === idx ? { ...d, ...patch } : d)),
    }));
  }

  function addDivision() {
    const n = workingData.divisions.length + 1;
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
    updateWorkingData((prev) => ({ ...prev, divisions: [...prev.divisions, newDiv] }));
  }

  function removeDivision(idx: number) {
    updateWorkingData((prev) => ({
      ...prev,
      divisions: prev.divisions.filter((_, i) => i !== idx),
    }));
  }

  function addDivisionMember(divIdx: number) {
    updateWorkingData((prev) => ({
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
            Editor Bagan &amp; Pengurus {orgLabel}
          </h2>
          <p className="text-xs text-slate-600">
            Atur pengurus inti, jabatan, foto pengurus, dan{' '}
            {isMpk ? 'komisi-komisi MPK' : isEkstra ? 'divisi / bidang ekstrakurikuler' : 'seksi bidang OSIS'}.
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
            onClick={handleSave}
            disabled={saving}
            className="inline-flex items-center gap-1.5 rounded-xl bg-brand-blue-dark px-5 py-2 text-xs font-bold text-white hover:bg-brand-night disabled:opacity-60"
          >
            <Save className="w-3.5 h-3.5" />
            {saving ? 'Menyimpan...' : `Simpan Struktur ${orgLabel}`}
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

      {/* Panel Masa Bakti & Arsip Kepengurusan */}
      <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="space-y-0.5">
            <div className="flex items-center gap-2">
              <History className="w-4 h-4 text-brand-blue" />
              <h3 className="text-sm font-bold text-slate-900">
                Masa Bakti &amp; Arsip Kepengurusan
              </h3>
              <span className="rounded-full bg-slate-100 border border-slate-200 px-2.5 py-0.5 text-[11px] font-bold text-slate-700">
                {archives.length} arsip tersimpan
              </span>
            </div>
            <p className="text-xs text-slate-500">
              Pergantian kepengurusan otomatis menyimpan struktur lama ke arsip permanen; halaman publik default menampilkan kepengurusan terakhir.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => {
                setPastArchiveInput(suggestPreviousPeriodLabel(data.period));
                setShowPastArchivePanel((v) => !v);
                setShowNewPeriodPanel(false);
              }}
              className="inline-flex items-center gap-1.5 rounded-xl bg-sky-50 hover:bg-sky-100 border border-sky-300 px-3.5 py-2 text-xs font-bold text-sky-900 transition-colors"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Tambah Arsip Tahun Lalu</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setNewPeriodInput(suggestNextPeriodLabel(data.period));
                setShowNewPeriodPanel((v) => !v);
                setShowPastArchivePanel(false);
              }}
              className="inline-flex items-center gap-1.5 rounded-xl bg-amber-50 hover:bg-amber-100 border border-amber-300 px-3.5 py-2 text-xs font-bold text-amber-900 transition-colors"
            >
              <Archive className="w-3.5 h-3.5" />
              <span>Mulai Masa Bakti Baru</span>
            </button>
          </div>
        </div>

        {showPastArchivePanel && (
          <div className="rounded-xl border border-sky-200 bg-sky-50/70 p-4 space-y-3">
            <div className="text-xs font-bold text-sky-950">
              Tambah Arsip Tahun Kepengurusan Sebelumnya (Tanpa Mengubah Tahun Aktif &ldquo;{data.period}&rdquo;)
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 items-end">
              <div>
                <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                  Label Masa Bakti Arsip
                </label>
                <input
                  type="text"
                  value={pastArchiveInput}
                  onChange={(e) => setPastArchiveInput(e.target.value)}
                  placeholder="Contoh: Masa Bakti 2025/2026"
                  className="w-full rounded-xl border border-sky-300 bg-white px-3 py-2 text-xs font-semibold"
                />
              </div>
              <div className="space-y-1.5 text-xs text-slate-700">
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={keepAdvisorsOnNewPeriod}
                    onChange={(e) => setKeepAdvisorsOnNewPeriod(e.target.checked)}
                    className="rounded border-slate-300"
                  />
                  <span>Salin daftar Guru Pembina sebagai awal</span>
                </label>
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={keepTemplatesOnNewPeriod}
                    onChange={(e) => setKeepTemplatesOnNewPeriod(e.target.checked)}
                    className="rounded border-slate-300"
                  />
                  <span>Salin kerangka jabatan &amp; sekbid/komisi (nama siswa dikosongkan)</span>
                </label>
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-2 pt-1">
              <button
                type="button"
                disabled={saving}
                onClick={handleAddPastArchive}
                className="inline-flex items-center gap-1.5 rounded-xl bg-brand-blue-dark hover:bg-brand-night text-white px-4 py-2 text-xs font-bold disabled:opacity-60"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>{saving ? 'Menyimpan...' : 'Buat Arsip & Mulai Isi Pengurus'}</span>
              </button>
              <button
                type="button"
                onClick={() => setShowPastArchivePanel(false)}
                className="rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
              >
                Batal
              </button>
            </div>
          </div>
        )}

        {showNewPeriodPanel && (
          <div className="rounded-xl border border-amber-200 bg-amber-50/60 p-4 space-y-3">
            <div className="text-xs font-bold text-amber-950">
              Arsipkan &ldquo;{data.period}&rdquo; dan Buka Kepengurusan Baru
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 items-end">
              <div>
                <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                  Label Masa Bakti Baru
                </label>
                <input
                  type="text"
                  value={newPeriodInput}
                  onChange={(e) => setNewPeriodInput(e.target.value)}
                  placeholder="Contoh: Masa Bakti 2026/2027"
                  className="w-full rounded-xl border border-amber-300 bg-white px-3 py-2 text-xs font-semibold"
                />
              </div>
              <div className="space-y-1.5 text-xs text-slate-700">
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={keepAdvisorsOnNewPeriod}
                    onChange={(e) => setKeepAdvisorsOnNewPeriod(e.target.checked)}
                    className="rounded border-slate-300"
                  />
                  <span>Pertahankan daftar Guru Pembina</span>
                </label>
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={keepTemplatesOnNewPeriod}
                    onChange={(e) => setKeepTemplatesOnNewPeriod(e.target.checked)}
                    className="rounded border-slate-300"
                  />
                  <span>Pertahankan kerangka jabatan &amp; divisi (kosongkan nama siswa)</span>
                </label>
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-2 pt-1">
              <button
                type="button"
                disabled={saving}
                onClick={handleStartNewPeriod}
                className="inline-flex items-center gap-1.5 rounded-xl bg-amber-600 hover:bg-amber-700 text-white px-4 py-2 text-xs font-bold disabled:opacity-60"
              >
                <Archive className="w-3.5 h-3.5" />
                <span>{saving ? 'Menyimpan...' : 'Arsipkan & Mulai Periode Baru'}</span>
              </button>
              <button
                type="button"
                onClick={() => setShowNewPeriodPanel(false)}
                className="rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
              >
                Batal
              </button>
            </div>
          </div>
        )}

        {archives.length > 0 && (
          <div className="space-y-2 pt-2 border-t border-slate-100">
            <div className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
              Pilih Masa Bakti untuk Dilihat / Dikoreksi:
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setEditingArchiveId(null)}
                className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-bold border transition-colors ${
                  !editingArchiveId
                    ? 'bg-[#16163f] text-white border-[#16163f]'
                    : 'bg-white text-slate-700 border-slate-200 hover:border-brand-blue'
                }`}
              >
                <span>Aktif: {data.period}</span>
              </button>
              {archives.map((arch) => {
                const isSelected = editingArchiveId === arch.id;
                return (
                  <div
                    key={arch.id}
                    className={`inline-flex items-center rounded-xl border overflow-hidden ${
                      isSelected
                        ? 'border-amber-500 bg-amber-50'
                        : 'border-slate-200 bg-slate-50'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => setEditingArchiveId(arch.id)}
                      className={`px-3 py-1.5 text-xs font-semibold transition-colors ${
                        isSelected
                          ? 'text-amber-950 font-bold'
                          : 'text-slate-700 hover:text-brand-blue-dark'
                      }`}
                    >
                      Arsip: {arch.period}
                    </button>
                    <button
                      type="button"
                      disabled={saving}
                      onClick={() => handleActivateArchive(arch.id, arch.period)}
                      title="Jadikan masa bakti ini sebagai tahun berjalan default di halaman publik"
                      className="px-2.5 py-1.5 text-[11px] font-bold text-brand-blue-dark hover:bg-sky-100 border-l border-slate-200 disabled:opacity-50"
                    >
                      Jadikan Default Aktif
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {editingArchive && (
          <div className="rounded-xl border border-amber-300 bg-amber-50 px-4 py-2.5 text-xs text-amber-950 flex flex-wrap items-center justify-between gap-2">
            <div className="inline-flex items-center gap-2">
              <Archive className="w-4 h-4 text-amber-700 shrink-0" />
              <span>
                Sedang mengedit arsip <strong>{editingArchive.period}</strong> — tidak mengubah kepengurusan aktif (<strong>{data.period}</strong>).
              </span>
            </div>
            <button
              type="button"
              onClick={() => setEditingArchiveId(null)}
              className="inline-flex items-center gap-1 rounded-lg bg-white border border-amber-300 px-3 py-1 text-[11px] font-bold text-amber-900 hover:bg-amber-100"
            >
              <RotateCcw className="w-3 h-3" />
              <span>Kembali ke Kepengurusan Aktif</span>
            </button>
          </div>
        )}
      </div>

      {/* Identitas Organisasi */}
      <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs space-y-4">
        <h3 className="text-sm font-bold text-slate-900">
          Identitas &amp; Masa Bakti {editingArchive ? `(Arsip: ${editingArchive.period})` : '(Aktif)'}
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Judul Halaman</label>
            <input
              type="text"
              value={workingData.title}
              onChange={(e) => updateWorkingData((p) => ({ ...p, title: e.target.value }))}
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Masa Bakti</label>
            <input
              type="text"
              value={workingData.period}
              onChange={(e) => updateWorkingData((p) => ({ ...p, period: e.target.value }))}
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
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    e.target.value = '';
                    if (!f) return;
                    openPhotoCropper(f, 'logo', 'Potong & Putar Logo Organisasi', (url) => {
                      updateWorkingData((p) => ({ ...p, logoUrl: url }));
                    });
                  }}
                />
              </label>
              {workingData.logoUrl && (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={workingData.logoUrl} alt="Logo" className="w-8 h-8 object-contain rounded border" />
              )}
            </div>
          </div>
        </div>
        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1">Deskripsi Singkat</label>
          <textarea
            rows={2}
            value={workingData.description}
            onChange={(e) => updateWorkingData((p) => ({ ...p, description: e.target.value }))}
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
            {workingData[section.key].map((member, idx) => (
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
                        onChange={(e) => {
                          const f = e.target.files?.[0];
                          e.target.value = '';
                          if (!f) return;
                          openPhotoCropper(
                            f,
                            `member-${member.id}`,
                            `Potong & Putar Foto: ${member.name || 'Pengurus'}`,
                            (url) => {
                              updateMemberList(section.key, idx, { photoUrl: url });
                            }
                          );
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
            {isMpk ? 'Komisi-Komisi MPK' : isEkstra ? 'Divisi / Bidang Ekstrakurikuler' : 'Seksi Bidang OSIS'}
          </h3>
          <button
            type="button"
            onClick={addDivision}
            className="inline-flex items-center gap-1 rounded-xl bg-slate-100 px-3 py-1.5 text-xs font-semibold text-slate-800 hover:bg-slate-200"
          >
            <Plus className="w-3.5 h-3.5" />
            Tambah {isMpk ? 'Komisi' : isEkstra ? 'Divisi' : 'Seksi Bidang'}
          </button>
        </div>

        <div className="space-y-4">
          {workingData.divisions.map((div, dIdx) => (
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

              <div className="flex flex-wrap sm:flex-nowrap items-center gap-2.5">
                <div className="flex items-center gap-2 shrink-0">
                  <div className="w-10 h-10 rounded-full overflow-hidden bg-slate-100 border border-slate-200 flex items-center justify-center">
                    {div.coordinatorPhoto ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={div.coordinatorPhoto}
                        alt={div.coordinatorName || 'Koordinator'}
                        className="w-full h-full object-cover object-top"
                      />
                    ) : (
                      <span className="text-[11px] font-bold text-slate-400">
                        {(div.coordinatorName || 'K').slice(0, 2).toUpperCase()}
                      </span>
                    )}
                  </div>
                  <div className="flex flex-col gap-1">
                    <label className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2 py-1 text-[11px] font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer">
                      <Upload className="w-3 h-3" />
                      <span>{div.coordinatorPhoto ? 'Ganti' : 'Foto'}</span>
                      <input
                        type="file"
                        accept="image/*"
                        className="hidden"
                        onChange={(e) => {
                          const f = e.target.files?.[0];
                          e.target.value = '';
                          if (!f) return;
                          openPhotoCropper(
                            f,
                            `coord-${div.id}`,
                            `Potong & Putar Foto: ${div.coordinatorName || 'Koordinator'}`,
                            (url) => {
                              updateDivision(dIdx, { coordinatorPhoto: url });
                            }
                          );
                        }}
                      />
                    </label>
                    {div.coordinatorPhoto && (
                      <button
                        type="button"
                        onClick={() => updateDivision(dIdx, { coordinatorPhoto: '' })}
                        className="text-[10px] font-semibold text-rose-600 hover:underline text-left"
                      >
                        Hapus foto
                      </button>
                    )}
                  </div>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 flex-1 min-w-0">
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
                    <div className="flex items-center gap-1.5 shrink-0">
                      <div className="w-8 h-8 rounded-full overflow-hidden bg-slate-100 border border-slate-200 flex items-center justify-center">
                        {m.photoUrl ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img src={m.photoUrl} alt={m.name} className="w-full h-full object-cover object-top" />
                        ) : (
                          <span className="text-[10px] font-bold text-slate-400">
                            {(m.name || 'A').slice(0, 2).toUpperCase()}
                          </span>
                        )}
                      </div>
                      <label
                        title="Upload Foto Anggota"
                        className="cursor-pointer rounded-lg border border-slate-200 bg-white p-1.5 text-slate-600 hover:bg-sky-50 hover:text-brand-blue-dark transition-colors"
                      >
                        <Upload className="w-3.5 h-3.5" />
                        <input
                          type="file"
                          accept="image/*"
                          className="hidden"
                          onChange={(e) => {
                            const f = e.target.files?.[0];
                            e.target.value = '';
                            if (!f) return;
                            openPhotoCropper(
                              f,
                              `div-member-${m.id}`,
                              `Potong & Putar Foto: ${m.name || 'Anggota'}`,
                              (url) => {
                                updateDivision(dIdx, {
                                  members: div.members.map((x, j) =>
                                    j === mIdx ? { ...x, photoUrl: url } : x
                                  ),
                                });
                              }
                            );
                          }}
                        />
                      </label>
                    </div>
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

      {/* Daftar Anggota Ekstrakurikuler (Upload Foto per Anggota) */}
      {isEkstra && (
        <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="text-sm font-bold text-slate-900">
                Daftar Anggota Ekstrakurikuler ({rosterList.length} Siswa)
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Operator Web dapat mengunggah foto profil setiap anggota agar tampil di halaman ekstrakurikuler. Jangan lupa klik <strong>Simpan Bagan</strong> setelah mengunggah foto.
              </p>
            </div>
            <div className="flex items-center gap-2">
              {rosterList.length > 5 && (
                <input
                  type="text"
                  value={rosterSearch}
                  onChange={(e) => setRosterSearch(e.target.value)}
                  placeholder="Cari nama/kelas..."
                  className="w-44 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs focus:bg-white focus:border-brand-blue focus:outline-none"
                />
              )}
              <button
                type="button"
                onClick={() =>
                  updateWorkingData((prev) => ({
                    ...prev,
                    rosterMembers: [
                      ...(Array.isArray(prev.rosterMembers) ? prev.rosterMembers : []),
                      {
                        id: `roster-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
                        roleTitle: 'Anggota',
                        name: '',
                        className: '',
                        photoUrl: '',
                      },
                    ],
                  }))
                }
                className="inline-flex items-center gap-1 rounded-lg bg-sky-50 border border-sky-200 px-3 py-1.5 text-xs font-semibold text-brand-blue-dark hover:bg-sky-100"
              >
                <Plus className="w-3.5 h-3.5" /> Tambah Anggota
              </button>
            </div>
          </div>

          {rosterList.length === 0 ? (
            <p className="text-xs text-slate-500 italic">
              Belum ada daftar anggota. Klik &ldquo;Tambah Anggota&rdquo; atau sinkronkan anggota dari SIMAK DOSMAN.
            </p>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 max-h-[480px] overflow-y-auto pr-1">
              {filteredRosterEntries.map(({ member, idx }) => (
                <div
                  key={member.id}
                  className="flex items-center gap-2.5 rounded-xl border border-slate-200 bg-slate-50/70 p-2.5"
                >
                  <div className="w-11 h-11 rounded-full overflow-hidden bg-white border border-slate-200 flex items-center justify-center shrink-0">
                    {member.photoUrl ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={member.photoUrl}
                        alt={member.name}
                        className="w-full h-full object-cover object-top"
                      />
                    ) : (
                      <span className="text-xs font-bold text-slate-400">
                        {(member.name || 'A').slice(0, 2).toUpperCase()}
                      </span>
                    )}
                  </div>
                  <div className="flex-1 min-w-0 space-y-1">
                    <input
                      type="text"
                      value={member.name}
                      onChange={(e) =>
                        updateWorkingData((prev) => ({
                          ...prev,
                          rosterMembers: (prev.rosterMembers || []).map((x, j) =>
                            j === idx ? { ...x, name: e.target.value } : x
                          ),
                        }))
                      }
                      placeholder="Nama Anggota"
                      className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium"
                    />
                    <div className="flex items-center gap-1.5">
                      <input
                        type="text"
                        value={member.className}
                        onChange={(e) =>
                          updateWorkingData((prev) => ({
                            ...prev,
                            rosterMembers: (prev.rosterMembers || []).map((x, j) =>
                              j === idx ? { ...x, className: e.target.value } : x
                            ),
                          }))
                        }
                        placeholder="Kelas"
                        className="w-24 rounded-lg border border-slate-200 bg-white px-2 py-1 text-[11px]"
                      />
                      <label className="inline-flex items-center gap-1 cursor-pointer rounded-lg border border-sky-200 bg-sky-50 px-2.5 py-1 text-[11px] font-semibold text-brand-blue-dark hover:bg-sky-100">
                        <Upload className="w-3 h-3" />
                        <span>{member.photoUrl ? 'Ganti Foto' : 'Upload Foto'}</span>
                        <input
                          type="file"
                          accept="image/*"
                          className="hidden"
                          onChange={(e) => {
                            const f = e.target.files?.[0];
                            e.target.value = '';
                            if (!f) return;
                            openPhotoCropper(
                              f,
                              `roster-${member.id}`,
                              `Potong & Putar Foto: ${member.name || 'Anggota'}`,
                              (url) => {
                                updateWorkingData((prev) => ({
                                  ...prev,
                                  rosterMembers: (prev.rosterMembers || []).map((x, j) =>
                                    j === idx ? { ...x, photoUrl: url } : x
                                  ),
                                }));
                              }
                            );
                          }}
                        />
                      </label>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      updateWorkingData((prev) => ({
                        ...prev,
                        rosterMembers: (prev.rosterMembers || []).filter((_, j) => j !== idx),
                      }))
                    }
                    className="rounded-lg p-1.5 text-rose-600 hover:bg-rose-50 shrink-0"
                    title="Hapus anggota"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Program Kerja & Deskripsi Singkat Ekstrakurikuler */}
      {isEkstra && (
        <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="text-sm font-bold text-slate-900">
                Program Kerja Ekstrakurikuler ({workProgramList.length})
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Wajib diisi oleh Pengelola Web / Admin: tuliskan daftar program kerja beserta deskripsi singkatnya agar tampil di bawah daftar anggota.
              </p>
            </div>
            <button
              type="button"
              onClick={() =>
                updateWorkingData((prev) => ({
                  ...prev,
                  workPrograms: [
                    ...(Array.isArray(prev.workPrograms) ? prev.workPrograms : []),
                    {
                      id: `proker-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
                      title: '',
                      schedule: '',
                      description: '',
                    },
                  ],
                }))
              }
              className="inline-flex items-center gap-1 rounded-lg bg-sky-50 border border-sky-200 px-3 py-1.5 text-xs font-semibold text-brand-blue-dark hover:bg-sky-100"
            >
              <Plus className="w-3.5 h-3.5" /> Tambah Program Kerja
            </button>
          </div>

          {workProgramList.length === 0 ? (
            <p className="text-xs text-slate-500 italic">
              Belum ada program kerja yang ditambahkan. Klik &ldquo;Tambah Program Kerja&rdquo; untuk mulai menyusun.
            </p>
          ) : (
            <div className="space-y-3">
              {workProgramList.map((wp, idx) => (
                <div
                  key={wp.id}
                  className="rounded-xl border border-slate-200 bg-slate-50/70 p-3.5 space-y-2.5"
                >
                  <div className="flex flex-wrap sm:flex-nowrap items-center gap-2">
                    <span className="inline-flex items-center justify-center w-6 h-6 rounded-lg bg-[#16163f] text-white text-[11px] font-bold shrink-0">
                      {idx + 1}
                    </span>
                    <input
                      type="text"
                      value={wp.title}
                      onChange={(e) =>
                        updateWorkingData((prev) => ({
                          ...prev,
                          workPrograms: (prev.workPrograms || []).map((x, j) =>
                            j === idx ? { ...x, title: e.target.value } : x
                          ),
                        }))
                      }
                      placeholder="Nama Program Kerja (mis. Latihan Rutin Mingguan / Lomba Kabupaten)"
                      className="flex-1 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold"
                    />
                    <input
                      type="text"
                      value={wp.schedule || ''}
                      onChange={(e) =>
                        updateWorkingData((prev) => ({
                          ...prev,
                          workPrograms: (prev.workPrograms || []).map((x, j) =>
                            j === idx ? { ...x, schedule: e.target.value } : x
                          ),
                        }))
                      }
                      placeholder="Jadwal / Target (opsional)"
                      className="w-44 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs"
                    />
                    <button
                      type="button"
                      onClick={() =>
                        updateWorkingData((prev) => ({
                          ...prev,
                          workPrograms: (prev.workPrograms || []).filter((_, j) => j !== idx),
                        }))
                      }
                      className="rounded-lg p-1.5 text-rose-600 hover:bg-rose-50 shrink-0"
                      title="Hapus program kerja"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                  <textarea
                    rows={2}
                    value={wp.description}
                    onChange={(e) =>
                      updateWorkingData((prev) => ({
                        ...prev,
                        workPrograms: (prev.workPrograms || []).map((x, j) =>
                          j === idx ? { ...x, description: e.target.value } : x
                        ),
                      }))
                    }
                    placeholder="Deskripsi singkat tujuan & pelaksanaan program kerja..."
                    className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs"
                  />
                </div>
              ))}
            </div>
          )}

          <div className="pt-3 border-t border-slate-200/80 flex flex-wrap items-center justify-between gap-3">
            <div className="space-y-0.5">
              <div className="flex items-center gap-1.5 text-xs font-bold text-slate-800">
                <FileText className="w-3.5 h-3.5 text-brand-blue-dark" />
                <span>Dokumen PDF Program Kerja Tahunan (Opsional / Formal)</span>
              </div>
              <p className="text-[11px] text-slate-500">
                Unggah file PDF program kerja resmi (maks. 12 MB) agar dapat dilihat/diunduh dari halaman ekstra.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <label className="inline-flex items-center gap-1.5 rounded-xl border border-sky-200 bg-sky-50 hover:bg-sky-100 px-3 py-1.5 text-xs font-bold text-brand-blue-dark cursor-pointer">
                <Upload className="w-3.5 h-3.5" />
                <span>{workingData.workProgramPdfUrl ? 'Ganti PDF Proker' : 'Upload PDF Proker'}</span>
                <input
                  type="file"
                  accept="application/pdf,.pdf"
                  className="hidden"
                  onChange={async (e) => {
                    const f = e.target.files?.[0];
                    e.target.value = '';
                    if (!f) return;
                    setUploadingId('proker-pdf');
                    setError('');
                    try {
                      const url = await uploadPdf(f);
                      updateWorkingData((prev) => ({
                        ...prev,
                        workProgramPdfUrl: url,
                        workProgramPdfName: f.name,
                      }));
                    } catch (err) {
                      setError(err instanceof Error ? err.message : 'Gagal mengunggah file PDF');
                    } finally {
                      setUploadingId(null);
                    }
                  }}
                />
              </label>
              {workingData.workProgramPdfUrl && (
                <>
                  <a
                    href={workingData.workProgramPdfUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 px-2.5 py-1.5 text-xs font-semibold text-slate-700"
                  >
                    <ExternalLink className="w-3.5 h-3.5 text-brand-blue" />
                    <span className="max-w-[180px] truncate">
                      {workingData.workProgramPdfName || 'Lihat PDF Proker'}
                    </span>
                  </a>
                  <button
                    type="button"
                    onClick={() =>
                      updateWorkingData((prev) => ({
                        ...prev,
                        workProgramPdfUrl: '',
                        workProgramPdfName: '',
                      }))
                    }
                    className="text-xs font-semibold text-rose-600 hover:underline"
                  >
                    Hapus PDF
                  </button>
                </>
              )}
            </div>
          </div>
        </div>
      )}

      {uploadingId && (
        <div className="fixed bottom-4 right-4 z-40 rounded-xl bg-slate-900 px-3.5 py-2 text-xs font-semibold text-white shadow-lg">
          Menyimpan foto terpotong...
        </div>
      )}

      {cropModal && (
        <ImageCropRotateModal
          imageSrc={cropModal.src}
          title={cropModal.title}
          defaultAspect="1:1"
          onClose={closeCropModal}
          onApply={async (editedFile) => {
            setUploadingId(cropModal.uploadingKey);
            setError('');
            try {
              const url = await uploadPhoto(editedFile);
              cropModal.onUploaded(url);
              closeCropModal();
            } catch (err) {
              setError(err instanceof Error ? err.message : 'Gagal mengunggah gambar');
            } finally {
              setUploadingId(null);
            }
          }}
        />
      )}
    </div>
  );
}
