'use client';

import React, { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import {
  Code2,
  ExternalLink,
  FileText,
  Loader2,
  Network,
  Save,
  Search,
} from 'lucide-react';
import RichTextEditor from '@/components/RichTextEditor';
import type { NavigationPageDTO } from '@/lib/data';

interface NavPagesAdminTabProps {
  uploadFile: (file: File) => Promise<string | null>;
  onNotify: (msg: string) => void;
  onOpenStrukturTab: () => void;
}

export default function NavPagesAdminTab({
  uploadFile,
  onNotify,
  onOpenStrukturTab,
}: NavPagesAdminTabProps) {
  const [pages, setPages] = useState<NavigationPageDTO[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [search, setSearch] = useState('');
  const [selectedSlug, setSelectedSlug] = useState<string>('');
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [editorMode, setEditorMode] = useState<'visual' | 'html'>('visual');
  const [editorResetKey, setEditorResetKey] = useState(0);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    let active = true;
    setLoading(true);
    fetch('/api/pages')
      .then(async (res) => {
        const data = await res.json().catch(() => ({}));
        if (!res.ok) throw new Error(data.error || 'Gagal memuat daftar halaman navigasi');
        return (data.pages || []) as NavigationPageDTO[];
      })
      .then((list) => {
        if (!active) return;
        setPages(list);
        if (list.length > 0) {
          const firstEditable = list.find((p) => !p.isSpecialStructure) || list[0];
          setSelectedSlug(firstEditable.slug);
          setTitle(firstEditable.title);
          setContent(firstEditable.content);
          setEditorResetKey((k) => k + 1);
        }
      })
      .catch((err) => {
        if (!active) return;
        setLoadError(err instanceof Error ? err.message : 'Gagal memuat halaman');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const selectedPage = useMemo(
    () => pages.find((p) => p.slug === selectedSlug) || null,
    [pages, selectedSlug]
  );

  const groupedPages = useMemo(() => {
    const q = search.trim().toLowerCase();
    const filtered = q
      ? pages.filter(
          (p) =>
            p.menuLabel.toLowerCase().includes(q) ||
            p.title.toLowerCase().includes(q) ||
            p.group.toLowerCase().includes(q) ||
            p.slug.toLowerCase().includes(q)
        )
      : pages;

    const groups: Array<{ group: string; items: NavigationPageDTO[] }> = [];
    const byGroup = new Map<string, NavigationPageDTO[]>();
    for (const p of filtered) {
      const arr = byGroup.get(p.group) || [];
      arr.push(p);
      byGroup.set(p.group, arr);
    }
    for (const [group, items] of byGroup.entries()) {
      groups.push({ group, items });
    }
    return groups;
  }, [pages, search]);

  const selectPage = (page: NavigationPageDTO) => {
    setSelectedSlug(page.slug);
    setTitle(page.title);
    setContent(page.content);
    setEditorMode('visual');
    setEditorResetKey((k) => k + 1);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedPage || selectedPage.isSpecialStructure) return;
    if (!title.trim()) {
      alert('Judul halaman wajib diisi.');
      return;
    }

    setSaving(true);
    try {
      const res = await fetch(`/api/pages/${encodeURIComponent(selectedPage.slug)}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: title.trim(),
          content,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        alert(data.error || 'Gagal menyimpan perubahan halaman');
        return;
      }

      setPages((prev) =>
        prev.map((p) =>
          p.slug === selectedPage.slug
            ? { ...p, title: title.trim(), content }
            : p
        )
      );
      onNotify(`Halaman "${title.trim()}" berhasil diperbarui`);
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="bg-white rounded-xl border border-slate-200 p-10 text-center text-sm text-slate-500 flex items-center justify-center gap-2">
        <Loader2 className="w-4 h-4 animate-spin text-[#058fd3]" />
        <span>Memuat daftar halaman navigasi...</span>
      </div>
    );
  }

  if (loadError) {
    return (
      <div className="bg-red-50 border border-red-200 text-red-700 rounded-xl p-6 text-sm">
        {loadError}
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      {/* Kiri: Daftar Halaman Berdasarkan Grup Navigasi */}
      <aside className="lg:col-span-4 bg-white rounded-xl border border-slate-200 p-4 shadow-sm space-y-3">
        <div>
          <h2 className="font-bold text-base text-[#16163f]">
            Daftar Halaman Navigasi ({pages.length})
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Khusus Admin. Pilih salah satu halaman menu top bar untuk diedit.
          </p>
        </div>

        <div className="relative">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Cari halaman (misal: Sejarah, Visi)..."
            className="w-full pl-9 pr-3 py-2 text-xs border border-slate-300 rounded-lg focus:outline-none focus:border-[#058fd3]"
          />
        </div>

        <div className="space-y-4 max-h-[65vh] overflow-y-auto pr-1">
          {groupedPages.map(({ group, items }) => (
            <div key={group} className="space-y-1">
              <div className="text-[11px] font-bold uppercase tracking-wider text-[#015F91] px-2 pt-1">
                {group} ({items.length})
              </div>
              {items.map((item) => {
                const isSelected = item.slug === selectedSlug;
                return (
                  <button
                    key={item.slug}
                    type="button"
                    onClick={() => selectPage(item)}
                    className={`w-full text-left rounded-lg px-3 py-2 text-xs transition-colors flex items-center justify-between gap-2 ${
                      isSelected
                        ? 'bg-[#058fd3] text-white font-bold shadow-sm'
                        : 'text-slate-700 hover:bg-slate-100 font-medium'
                    }`}
                  >
                    <span className="truncate">{item.menuLabel}</span>
                    {item.isSpecialStructure && (
                      <span
                        className={`text-[10px] px-1.5 py-0.5 rounded font-semibold shrink-0 ${
                          isSelected ? 'bg-white/20 text-white' : 'bg-sky-50 text-sky-700'
                        }`}
                      >
                        Bagan
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          ))}
        </div>
      </aside>

      {/* Kanan: Editor Halaman Terpilih */}
      <div className="lg:col-span-8">
        {!selectedPage ? (
          <div className="bg-white rounded-xl border border-slate-200 p-10 text-center text-sm text-slate-400">
            Pilih halaman navigasi di sebelah kiri untuk mulai mengedit.
          </div>
        ) : selectedPage.isSpecialStructure ? (
          <div className="bg-white rounded-xl border border-slate-200 p-8 shadow-sm space-y-4">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-sky-50 border border-sky-200 px-3 py-1 text-xs font-bold text-sky-800">
              <Network className="w-3.5 h-3.5" />
              <span>{selectedPage.group} • Bagan Interaktif</span>
            </span>
            <h3 className="text-xl font-bold text-[#16163f]">
              Struktur Organisasi Sekolah
            </h3>
            <p className="text-sm text-slate-600 leading-relaxed">
              Halaman <strong>Struktur Organisasi</strong> memiliki editor bagan khusus agar pergantian nama, NIP, jabatan, dan foto tersusun rapi secara otomatis.
            </p>
            <div className="flex flex-wrap gap-2 pt-2">
              <button
                type="button"
                onClick={onOpenStrukturTab}
                className="inline-flex items-center gap-2 rounded-lg bg-[#058fd3] hover:bg-[#16163f] text-white text-xs font-bold px-4 py-2.5 transition-colors"
              >
                <Network className="w-4 h-4" />
                <span>Buka Editor Struktur Organisasi</span>
              </button>
              <Link
                href="/halaman/struktur-organisasi"
                target="_blank"
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold px-4 py-2.5"
              >
                <ExternalLink className="w-3.5 h-3.5" />
                <span>Lihat Halaman Publik</span>
              </Link>
            </div>
          </div>
        ) : (
          <form
            onSubmit={handleSave}
            className="bg-white rounded-xl border border-slate-200 p-6 shadow-sm space-y-5"
          >
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-4">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="inline-flex items-center rounded-full bg-sky-50 border border-sky-200 px-2.5 py-0.5 text-[11px] font-bold text-[#015F91]">
                    {selectedPage.group}
                  </span>
                  <code className="text-[11px] text-slate-500">
                    /halaman/{selectedPage.slug}
                  </code>
                </div>
                <h3 className="font-bold text-lg text-[#16163f] mt-1">
                  Edit Halaman: {selectedPage.menuLabel}
                </h3>
              </div>

              <div className="flex flex-wrap items-center gap-2 shrink-0">
                <Link
                  href={`/halaman/${selectedPage.slug}`}
                  target="_blank"
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700"
                >
                  <ExternalLink className="w-3.5 h-3.5" />
                  <span>Lihat Halaman</span>
                </Link>
                <button
                  type="submit"
                  disabled={saving}
                  className="inline-flex items-center gap-1.5 px-5 py-2 rounded-lg bg-[#058fd3] hover:bg-[#16163f] text-white text-xs font-bold transition-colors disabled:opacity-60"
                >
                  {saving ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <Save className="w-3.5 h-3.5" />
                  )}
                  <span>{saving ? 'Menyimpan...' : 'Simpan Halaman'}</span>
                </button>
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">
                Judul Halaman
              </label>
              <input
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="w-full border border-slate-300 rounded-lg px-3.5 py-2.5 text-sm font-semibold text-[#16163f] focus:outline-none focus:border-[#058fd3]"
              />
            </div>

            <div className="space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <label className="block text-xs font-semibold text-slate-600">
                  Isi Halaman
                </label>
                <div className="inline-flex rounded-lg bg-slate-100 p-0.5 text-xs">
                  <button
                    type="button"
                    onClick={() => {
                      setEditorMode('visual');
                      setEditorResetKey((k) => k + 1);
                    }}
                    className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1 font-semibold transition ${
                      editorMode === 'visual'
                        ? 'bg-white text-[#16163f] shadow-sm'
                        : 'text-slate-500 hover:text-slate-700'
                    }`}
                  >
                    <FileText className="w-3.5 h-3.5" />
                    <span>Editor Visual</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setEditorMode('html')}
                    className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1 font-semibold transition ${
                      editorMode === 'html'
                        ? 'bg-white text-[#16163f] shadow-sm'
                        : 'text-slate-500 hover:text-slate-700'
                    }`}
                  >
                    <Code2 className="w-3.5 h-3.5" />
                    <span>Mode HTML</span>
                  </button>
                </div>
              </div>

              {editorMode === 'visual' ? (
                <RichTextEditor
                  value={content}
                  onChange={setContent}
                  resetKey={`${selectedPage.slug}-${editorResetKey}`}
                  onUploadImage={uploadFile}
                  placeholder="Edit isi halaman di sini..."
                />
              ) : (
                <textarea
                  rows={16}
                  value={content}
                  onChange={(e) => setContent(e.target.value)}
                  className="w-full font-mono text-xs border border-slate-300 rounded-xl p-3.5 bg-slate-50 focus:bg-white focus:outline-none focus:border-[#058fd3]"
                  placeholder="<p>Isi HTML halaman...</p>"
                />
              )}

              <p className="text-[11px] text-slate-500">
                Gunakan <strong>Mode HTML</strong> bila halaman memuat embed PDF atau iframe Google Drive agar struktur embed tetap utuh.
              </p>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
