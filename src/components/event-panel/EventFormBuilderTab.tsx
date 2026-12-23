'use client';

import React, { useState } from 'react';
import {
  Plus,
  Trash2,
  ArrowUp,
  ArrowDown,
  Copy,
  Save,
  Eye,
  Lock,
  Loader2,
  Sparkles,
} from 'lucide-react';
import {
  MACDOS_STARTER_FORM_FIELDS,
  type EventFormField,
  type EventFormFieldType,
} from '@/lib/competitionEvents';
import { swalError, swalToast } from '@/lib/swal';
import type { BranchDTO, EventDetailDTO } from '@/components/event-panel/types';

const FIELD_TYPE_LABELS: Array<{ value: EventFormFieldType; label: string }> = [
  { value: 'short_text', label: 'Jawaban Singkat' },
  { value: 'paragraph', label: 'Paragraf / Teks Panjang' },
  { value: 'number', label: 'Angka' },
  { value: 'dropdown', label: 'Dropdown (Pilihan Menu)' },
  { value: 'radio', label: 'Pilihan Ganda (Satu Jawaban)' },
  { value: 'checkbox', label: 'Kotak Centang (Banyak Jawaban)' },
  { value: 'date', label: 'Tanggal' },
  { value: 'file', label: 'Upload Berkas (JPG/PNG/PDF)' },
  { value: 'section', label: 'Judul Bagian / Pembatas Seksi' },
];

export default function EventFormBuilderTab({
  event,
  branches,
  onEventUpdated,
}: {
  event: EventDetailDTO;
  branches: BranchDTO[];
  onEventUpdated: (next: EventDetailDTO) => void;
}) {
  const [fields, setFields] = useState<EventFormField[]>(event.formSchema);
  const [showPreview, setShowPreview] = useState(false);
  const [saving, setSaving] = useState(false);

  const addField = (type: EventFormFieldType = 'short_text') => {
    const id = `q_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 5)}`;
    const next: EventFormField = {
      id,
      type,
      label: type === 'section' ? 'Bagian Baru' : 'Pertanyaan Baru',
      description: '',
      placeholder: '',
      required: false,
      options: ['dropdown', 'radio', 'checkbox'].includes(type) ? ['Opsi 1', 'Opsi 2'] : [],
      acceptedFileTypes: ['.jpg', '.jpeg', '.png', '.webp', '.pdf'],
      maxFileSizeMb: 5,
    };
    setFields((prev) => [...prev, next]);
  };

  const updateField = (idx: number, patch: Partial<EventFormField>) => {
    setFields((prev) => prev.map((f, i) => (i === idx ? { ...f, ...patch } : f)));
  };

  const moveField = (idx: number, dir: -1 | 1) => {
    setFields((prev) => {
      const target = idx + dir;
      if (target < 0 || target >= prev.length) return prev;
      const copy = [...prev];
      const [item] = copy.splice(idx, 1);
      copy.splice(target, 0, item);
      return copy;
    });
  };

  const duplicateField = (idx: number) => {
    setFields((prev) => {
      const orig = prev[idx];
      const dup: EventFormField = {
        ...orig,
        id: `q_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 5)}`,
        label: `${orig.label} (Salinan)`,
        options: orig.options ? [...orig.options] : [],
      };
      const copy = [...prev];
      copy.splice(idx + 1, 0, dup);
      return copy;
    });
  };

  const removeField = (idx: number) => {
    setFields((prev) => prev.filter((_, i) => i !== idx));
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      const res = await fetch(`/api/event-panel/${event.slug}/settings`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ formSchema: fields }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Gagal menyimpan Form Builder');
      onEventUpdated(data.event);
      setFields(data.event.formSchema);
      swalToast('Formulir pendaftaran berhasil disimpan');
    } catch (err) {
      swalError(err instanceof Error ? err.message : 'Gagal menyimpan formulir');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Toolbar */}
      <div className="rounded-2xl bg-white border border-slate-200 p-4 flex flex-wrap items-center justify-between gap-3 shadow-sm">
        <div>
          <h2 className="font-bold text-slate-900">Form Builder Pendaftaran (Ala Google Form)</h2>
          <p className="text-xs text-slate-500">
            Field inti berbasis NISN sudah otomatis disediakan; tambahkan pertanyaan kustom sesuai
            kebutuhan kegiatan.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setShowPreview((v) => !v)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-300 text-xs font-bold text-slate-700 hover:bg-slate-50"
          >
            <Eye className="w-4 h-4" /> {showPreview ? 'Tutup Preview' : 'Preview Formulir'}
          </button>
          <button
            type="button"
            onClick={handleSave}
            disabled={saving}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-brand-blue hover:bg-brand-blue-dark text-white text-xs font-bold shadow disabled:opacity-60"
          >
            {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
            Simpan Formulir
          </button>
        </div>
      </div>

      {showPreview ? (
        <div className="rounded-2xl bg-white border border-slate-200 p-6 max-w-3xl mx-auto space-y-5 shadow-sm">
          <div className="border-b border-slate-100 pb-3">
            <span className="text-[11px] font-bold uppercase tracking-wider text-brand-blue">
              Mode Pratinjau Formulir Peserta
            </span>
            <h3 className="text-xl font-bold text-slate-900 mt-0.5">{event.name}</h3>
          </div>

          <div className="rounded-xl bg-sky-50/70 border border-sky-200 p-4 space-y-2 text-xs text-sky-950">
            <div className="font-bold flex items-center gap-1.5">
              <Lock className="w-3.5 h-3.5" /> Field Inti Otomatis (Selalu Ada):
            </div>
            <p>
              NISN (10 digit, Kunci Utama) • Nama Lengkap Peserta • Tanggal Lahir (Verifikasi
              Keamanan Cek Status &amp; Kartu) • Cabang Lomba ({branches.length} cabang) • Nama Tim
              &amp; Anggota Tim (otomatis jika cabang Beregu) • Pas Foto Peserta{' '}
              {event.requireParticipantPhoto ? '(Wajib)' : '(Opsional)'} • Asal Sekolah • Kelas •
              No. WhatsApp • Email • Bukti Transfer Pembayaran (otomatis jika cabang berbayar).
            </p>
          </div>

          {fields.length === 0 ? (
            <p className="text-sm text-slate-500 text-center py-6">
              Belum ada pertanyaan tambahan kustom.
            </p>
          ) : (
            <div className="space-y-4">
              {fields.map((f) =>
                f.type === 'section' ? (
                  <div key={f.id} className="pt-3 border-t border-slate-200">
                    <h4 className="font-bold text-base text-brand-night">{f.label}</h4>
                    {f.description && <p className="text-xs text-slate-500 mt-0.5">{f.description}</p>}
                  </div>
                ) : (
                  <div key={f.id} className="space-y-1.5">
                    <label className="block text-sm font-bold text-slate-800">
                      {f.label} {f.required && <span className="text-rose-600">*</span>}
                    </label>
                    {f.description && <p className="text-xs text-slate-500">{f.description}</p>}
                    {f.type === 'paragraph' ? (
                      <textarea
                        disabled
                        rows={3}
                        placeholder={f.placeholder || 'Jawaban panjang...'}
                        className="w-full rounded-xl border border-slate-300 bg-slate-50 px-3 py-2 text-sm"
                      />
                    ) : f.type === 'dropdown' ? (
                      <select
                        disabled
                        className="w-full rounded-xl border border-slate-300 bg-slate-50 px-3 py-2 text-sm"
                      >
                        <option>-- Pilih --</option>
                        {(f.options || []).map((o, i) => (
                          <option key={i}>{o}</option>
                        ))}
                      </select>
                    ) : f.type === 'radio' || f.type === 'checkbox' ? (
                      <div className="space-y-1.5">
                        {(f.options || []).map((o, i) => (
                          <label key={i} className="flex items-center gap-2 text-sm text-slate-700">
                            <input
                              type={f.type}
                              disabled
                              className="border-slate-300"
                            />
                            {o}
                          </label>
                        ))}
                      </div>
                    ) : f.type === 'file' ? (
                      <div className="rounded-xl border border-dashed border-slate-300 bg-slate-50 p-3 text-xs text-slate-500">
                        Area Upload Berkas (Maks. {f.maxFileSizeMb || 5} MB)
                      </div>
                    ) : (
                      <input
                        disabled
                        type={f.type === 'number' ? 'number' : f.type === 'date' ? 'date' : 'text'}
                        placeholder={f.placeholder || 'Jawaban singkat...'}
                        className="w-full rounded-xl border border-slate-300 bg-slate-50 px-3 py-2 text-sm"
                      />
                    )}
                  </div>
                )
              )}
            </div>
          )}
        </div>
      ) : (
        <div className="space-y-4">
          {/* Blok Field Inti Terkunci */}
          <div className="rounded-2xl bg-slate-100/80 border border-slate-200 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="space-y-1">
              <div className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-700">
                <Lock className="w-3.5 h-3.5 text-brand-blue" /> Field Inti Sistem (Terkunci &amp;
                Otomatis Aktif)
              </div>
              <p className="text-xs text-slate-600">
                <strong>NISN (Primary Key)</strong>, Nama Lengkap, Cabang Lomba (Individu/Tim +
                Anggota Tim), Pas Foto Peserta, Asal Sekolah, Kelas, No. WA, Email, dan Bukti
                Transfer (jika cabang berbayar).
              </p>
            </div>
            {fields.length === 0 && (
              <button
                type="button"
                onClick={() => setFields(MACDOS_STARTER_FORM_FIELDS)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white border border-sky-200 text-brand-blue text-xs font-bold hover:bg-sky-50 shrink-0"
              >
                <Sparkles className="w-3.5 h-3.5" /> Muat Template MACDOS
              </button>
            )}
          </div>

          {/* Daftar Field Kustom */}
          {fields.map((field, idx) => {
            const hasOptions = ['dropdown', 'radio', 'checkbox'].includes(field.type);
            return (
              <div
                key={field.id}
                className={`rounded-2xl bg-white border p-5 shadow-sm space-y-3 ${
                  field.type === 'section'
                    ? 'border-l-4 border-l-brand-gold border-slate-200 bg-amber-50/20'
                    : 'border-l-4 border-l-brand-blue border-slate-200'
                }`}
              >
                <div className="flex flex-col md:flex-row gap-3">
                  <div className="flex-1">
                    <label className="block text-[11px] font-bold uppercase text-slate-500 mb-1">
                      {field.type === 'section' ? 'Judul Seksi / Bagian' : `Pertanyaan #${idx + 1}`}
                    </label>
                    <input
                      type="text"
                      value={field.label}
                      onChange={(e) => updateField(idx, { label: e.target.value })}
                      className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm font-semibold"
                    />
                  </div>
                  <div className="md:w-64">
                    <label className="block text-[11px] font-bold uppercase text-slate-500 mb-1">
                      Tipe Input
                    </label>
                    <select
                      value={field.type}
                      onChange={(e) => {
                        const nextType = e.target.value as EventFormFieldType;
                        updateField(idx, {
                          type: nextType,
                          required: nextType === 'section' ? false : field.required,
                          options:
                            ['dropdown', 'radio', 'checkbox'].includes(nextType) &&
                            (!field.options || field.options.length === 0)
                              ? ['Opsi 1', 'Opsi 2']
                              : field.options,
                        });
                      }}
                      className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm bg-white"
                    >
                      {FIELD_TYPE_LABELS.map((opt) => (
                        <option key={opt.value} value={opt.value}>
                          {opt.label}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  <input
                    type="text"
                    value={field.description || ''}
                    onChange={(e) => updateField(idx, { description: e.target.value })}
                    placeholder="Teks bantuan / petunjuk pengisian (opsional)"
                    className="rounded-xl border border-slate-200 px-3 py-1.5 text-xs"
                  />
                  {field.type !== 'section' && field.type !== 'file' && !hasOptions && (
                    <input
                      type="text"
                      value={field.placeholder || ''}
                      onChange={(e) => updateField(idx, { placeholder: e.target.value })}
                      placeholder="Placeholder contoh jawaban (opsional)"
                      className="rounded-xl border border-slate-200 px-3 py-1.5 text-xs"
                    />
                  )}
                </div>

                {hasOptions && (
                  <div className="rounded-xl bg-slate-50 border border-slate-200 p-3 space-y-2">
                    <label className="block text-xs font-bold text-slate-700">
                      Daftar Pilihan (1 baris = 1 pilihan):
                    </label>
                    <textarea
                      rows={3}
                      value={(field.options || []).join('\n')}
                      onChange={(e) =>
                        updateField(idx, {
                          options: e.target.value.split('\n'),
                        })
                      }
                      onBlur={(e) =>
                        updateField(idx, {
                          options: e.target.value
                            .split('\n')
                            .map((s) => s.trim())
                            .filter(Boolean),
                        })
                      }
                      className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-mono"
                    />
                  </div>
                )}

                {field.type === 'file' && (
                  <div className="text-xs text-slate-600 bg-slate-50 rounded-xl px-3 py-2 border border-slate-200">
                    Format diizinkan: <strong>JPG, PNG, WebP, PDF</strong> (maks. 5 MB).
                  </div>
                )}

                <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-2.5">
                  <div>
                    {field.type !== 'section' && (
                      <label className="inline-flex items-center gap-2 text-xs font-bold text-slate-700 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={field.required}
                          onChange={(e) => updateField(idx, { required: e.target.checked })}
                          className="rounded border-slate-300"
                        />
                        Wajib diisi
                      </label>
                    )}
                  </div>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      disabled={idx === 0}
                      onClick={() => moveField(idx, -1)}
                      className="p-1.5 rounded-lg border border-slate-200 hover:bg-slate-100 disabled:opacity-30"
                      title="Naikkan"
                    >
                      <ArrowUp className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      disabled={idx === fields.length - 1}
                      onClick={() => moveField(idx, 1)}
                      className="p-1.5 rounded-lg border border-slate-200 hover:bg-slate-100 disabled:opacity-30"
                      title="Turunkan"
                    >
                      <ArrowDown className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => duplicateField(idx)}
                      className="p-1.5 rounded-lg border border-slate-200 hover:bg-slate-100"
                      title="Duplikat"
                    >
                      <Copy className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => removeField(idx)}
                      className="p-1.5 rounded-lg border border-rose-200 text-rose-600 hover:bg-rose-50"
                      title="Hapus"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}

          {/* Tombol Tambah Field */}
          <div className="flex flex-wrap items-center justify-center gap-2 pt-2">
            <button
              type="button"
              onClick={() => addField('short_text')}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-white border border-slate-300 hover:border-brand-blue hover:text-brand-blue text-xs font-bold shadow-sm"
            >
              <Plus className="w-4 h-4" /> Tambah Pertanyaan
            </button>
            <button
              type="button"
              onClick={() => addField('file')}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-white border border-slate-300 hover:border-brand-blue hover:text-brand-blue text-xs font-bold shadow-sm"
            >
              <Plus className="w-4 h-4" /> Tambah Upload Berkas
            </button>
            <button
              type="button"
              onClick={() => addField('section')}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-white border border-slate-300 hover:border-amber-500 hover:text-amber-700 text-xs font-bold shadow-sm"
            >
              <Plus className="w-4 h-4" /> Tambah Pembatas Seksi
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
