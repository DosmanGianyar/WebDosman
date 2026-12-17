'use client';

import React, { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { swalConfirm, swalError, swalWarning } from '@/lib/swal';
import {
  ArrowUpRight,
  Check,
  Code2,
  ExternalLink,
  FilePlus2,
  FileText,
  Folder,
  Globe,
  GripVertical,
  Link2,
  Loader2,
  Network,
  Plus,
  Save,
  Search,
  ShieldAlert,
  Trash2,
  X,
} from 'lucide-react';
import RichTextEditor from '@/components/RichTextEditor';
import type { MenuItemDTO, MenuTreeNode, NavigationPageDTO } from '@/lib/data';

interface NavPagesAdminTabProps {
  uploadFile: (file: File) => Promise<string | null>;
  onNotify: (msg: string) => void;
  onOpenStrukturTab: () => void;
}

const SPECIAL_PAGE_INFO: Record<
  string,
  { badge: string; title: string; description: string; isStruktur?: boolean }
> = {
  'struktur-organisasi': {
    badge: 'Bagan',
    title: 'Struktur Organisasi Sekolah',
    description:
      'Halaman Struktur Organisasi memiliki editor bagan khusus agar pergantian nama, NIP, jabatan, dan foto tersusun rapi secara otomatis.',
    isStruktur: true,
  },
  'profil-guru': {
    badge: 'Direktori',
    title: 'Profil Guru & Pegawai',
    description:
      'Halaman gabungan Profil Guru & Pegawai dikelola melalui tab "Guru & Pegawai" (mendukung sinkronisasi SIMAK, urutan DUK, filter Guru/Pegawai, serta tab Aktif / Pensiun / Mutasi).',
  },
  'profil-pegawai': {
    badge: 'Direktori',
    title: 'Profil Guru & Pegawai',
    description:
      'Tautan ini menampilkan halaman gabungan Profil Guru & Pegawai yang dikelola melalui tab "Guru & Pegawai".',
  },
  'profil-guru-pegawai': {
    badge: 'Direktori',
    title: 'Profil Guru & Pegawai',
    description:
      'Halaman gabungan Profil Guru & Pegawai dikelola melalui tab "Guru & Pegawai" (mendukung sinkronisasi SIMAK, urutan DUK, dan unggah foto manual).',
  },
  ekstrakulikuler: {
    badge: 'Direktori',
    title: 'Ekstrakurikuler',
    description:
      'Daftar Ekstrakurikuler dan halaman pengurus masing-masing ekstra disinkronkan dari SIMAK dan dikelola melalui tab "Ekstrakurikuler".',
  },
  ekstrakurikuler: {
    badge: 'Direktori',
    title: 'Ekstrakurikuler',
    description:
      'Daftar Ekstrakurikuler dan halaman pengurus masing-masing ekstra disinkronkan dari SIMAK dan dikelola melalui tab "Ekstrakurikuler".',
  },
  'pembina-osis': {
    badge: 'Bagan',
    title: 'Pembina OSIS',
    description:
      'Bagan Pembina OSIS dikelola melalui tab "OSIS & MPK" dan otomatis mengambil foto pembina dari data Guru.',
  },
  'pengurus-osis': {
    badge: 'Bagan',
    title: 'Pengurus OSIS',
    description:
      'Bagan Pengurus OSIS dikelola melalui tab "OSIS & MPK" (atau langsung oleh Ketua/Pengelola Konten OSIS).',
  },
  'pengurus-mpk': {
    badge: 'Bagan',
    title: 'Pengurus MPK',
    description:
      'Bagan Pengurus MPK dikelola melalui tab "OSIS & MPK" (atau langsung oleh Ketua/Pengelola Konten MPK).',
  },
};

function extractPageSlug(href: string): string | null {
  if (!href || !href.startsWith('/halaman/')) return null;
  const slug = href.replace('/halaman/', '').replace(/\/+$/, '').trim();
  return slug || null;
}

function isExternalHref(href: string): boolean {
  return href.startsWith('http://') || href.startsWith('https://');
}

function slugifyLabel(input: string): string {
  return input
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9\s-]/g, '')
    .trim()
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '');
}

type SelectionTarget =
  | { kind: 'parent'; parentId: string }
  | { kind: 'child'; parentId: string; childId: string }
  | null;

type DragPayload =
  | { kind: 'parent'; parentId: string }
  | { kind: 'child'; parentId: string; childId: string }
  | null;

export default function NavPagesAdminTab({
  uploadFile,
  onNotify,
  onOpenStrukturTab,
}: NavPagesAdminTabProps) {
  const [menus, setMenus] = useState<MenuTreeNode[]>([]);
  const [pagesBySlug, setPagesBySlug] = useState<Record<string, NavigationPageDTO>>({});
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [search, setSearch] = useState('');

  const [selected, setSelected] = useState<SelectionTarget>(null);

  // Page editor state
  const [menuLabelInput, setMenuLabelInput] = useState('');
  const [linkHrefInput, setLinkHrefInput] = useState('');
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [editorMode, setEditorMode] = useState<'visual' | 'html'>('visual');
  const [editorResetKey, setEditorResetKey] = useState(0);
  const [saving, setSaving] = useState(false);
  const [savingMenu, setSavingMenu] = useState(false);
  const [menuSavedFlash, setMenuSavedFlash] = useState(false);

  // Drag-and-drop state
  const [dragItem, setDragItem] = useState<DragPayload>(null);
  const [dropTargetKey, setDropTargetKey] = useState<string | null>(null);

  // Add Parent modal
  const [showAddParent, setShowAddParent] = useState(false);
  const [newParentLabel, setNewParentLabel] = useState('');
  const [newParentType, setNewParentType] = useState<'dropdown' | 'link'>('dropdown');
  const [newParentHref, setNewParentHref] = useState('');

  // Add Child modal
  const [addChildParentId, setAddChildParentId] = useState<string | null>(null);
  const [newChildKind, setNewChildKind] = useState<'page' | 'link'>('page');
  const [newChildLabel, setNewChildLabel] = useState('');
  const [newChildSlug, setNewChildSlug] = useState('');
  const [newChildHref, setNewChildHref] = useState('');
  const [creatingItem, setCreatingItem] = useState(false);

  useEffect(() => {
    let active = true;
    setLoading(true);
    fetch('/api/pages')
      .then(async (res) => {
        const data = await res.json().catch(() => ({}));
        if (!res.ok) throw new Error(data.error || 'Gagal memuat daftar navigasi');
        return data as { pages: NavigationPageDTO[]; menus: MenuTreeNode[] };
      })
      .then(({ pages: pageList, menus: menuList }) => {
        if (!active) return;
        const map: Record<string, NavigationPageDTO> = {};
        for (const p of pageList || []) {
          map[p.slug] = p;
        }
        setPagesBySlug(map);
        setMenus(menuList || []);

        // Select first editable child page by default
        for (const parent of menuList || []) {
          for (const child of parent.children) {
            const slug = extractPageSlug(child.href);
            if (slug && !SPECIAL_PAGE_INFO[slug]) {
              setSelected({ kind: 'child', parentId: parent.id, childId: child.id });
              setMenuLabelInput(child.label);
              setLinkHrefInput(child.href);
              const page = map[slug];
              setTitle(page?.title || child.label);
              setContent(page?.content || '');
              setEditorResetKey((k) => k + 1);
              return;
            }
          }
        }
        if (menuList && menuList.length > 0) {
          setSelected({ kind: 'parent', parentId: menuList[0].id });
          setMenuLabelInput(menuList[0].label);
          setLinkHrefInput(menuList[0].href);
        }
      })
      .catch((err) => {
        if (!active) return;
        setLoadError(err instanceof Error ? err.message : 'Gagal memuat navigasi');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const persistMenus = async (nextMenus: MenuTreeNode[], notifyMessage?: string) => {
    setMenus(nextMenus);
    setSavingMenu(true);
    try {
      const res = await fetch('/api/menus', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ menus: nextMenus }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        void swalError(data.error || 'Gagal menyimpan struktur menu');
        return false;
      }
      if (Array.isArray(data.menus)) {
        setMenus(data.menus);
      }
      setMenuSavedFlash(true);
      setTimeout(() => setMenuSavedFlash(false), 1800);
      if (notifyMessage) onNotify(notifyMessage);
      return true;
    } finally {
      setSavingMenu(false);
    }
  };

  const selectedContext = useMemo(() => {
    if (!selected) return null;
    const parent = menus.find((m) => m.id === selected.parentId);
    if (!parent) return null;
    if (selected.kind === 'parent') {
      const slug = extractPageSlug(parent.href);
      return {
        kind: 'parent' as const,
        parent,
        item: parent as MenuItemDTO,
        slug,
        specialInfo: slug ? SPECIAL_PAGE_INFO[slug] || null : null,
      };
    }
    const child = parent.children.find((c) => c.id === selected.childId);
    if (!child) return null;
    const slug = extractPageSlug(child.href);
    return {
      kind: 'child' as const,
      parent,
      item: child,
      slug,
      specialInfo: slug ? SPECIAL_PAGE_INFO[slug] || null : null,
    };
  }, [menus, selected]);

  const selectMenuItem = (target: SelectionTarget, sourceMenus: MenuTreeNode[] = menus) => {
    setSelected(target);
    setEditorMode('visual');
    if (!target) return;
    const parent = sourceMenus.find((m) => m.id === target.parentId);
    if (!parent) return;
    const item =
      target.kind === 'parent'
        ? parent
        : parent.children.find((c) => c.id === target.childId);
    if (!item) return;

    setMenuLabelInput(item.label);
    setLinkHrefInput(item.href);

    const slug = extractPageSlug(item.href);
    if (slug) {
      const page = pagesBySlug[slug];
      setTitle(page?.title || item.label);
      setContent(page?.content || '');
      setEditorResetKey((k) => k + 1);
      // Fetch fresh page content if not cached yet
      if (!page && !SPECIAL_PAGE_INFO[slug]) {
        fetch(`/api/pages/${encodeURIComponent(slug)}`)
          .then((r) => (r.ok ? r.json() : null))
          .then((d) => {
            if (d?.page) {
              setPagesBySlug((prev) => ({
                ...prev,
                [slug]: {
                  slug,
                  group: parent.label,
                  menuLabel: item.label,
                  title: d.page.title,
                  content: d.page.content,
                  isSpecialStructure: slug === 'struktur-organisasi',
                },
              }));
              setTitle(d.page.title);
              setContent(d.page.content);
              setEditorResetKey((k) => k + 1);
            }
          })
          .catch(() => {});
      }
    }
  };

  const totalItemsCount = useMemo(
    () => menus.reduce((acc, p) => acc + p.children.length, 0),
    [menus]
  );

  const filteredMenus = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return menus;
    return menus
      .map((parent) => {
        const parentMatches =
          parent.label.toLowerCase().includes(q) || parent.href.toLowerCase().includes(q);
        const matchingChildren = parent.children.filter(
          (c) =>
            c.label.toLowerCase().includes(q) ||
            c.href.toLowerCase().includes(q) ||
            (pagesBySlug[extractPageSlug(c.href) || '']?.title || '')
              .toLowerCase()
              .includes(q)
        );
        if (parentMatches) return parent;
        if (matchingChildren.length > 0) {
          return { ...parent, children: matchingChildren };
        }
        return null;
      })
      .filter((x): x is MenuTreeNode => x !== null);
  }, [menus, search, pagesBySlug]);

  const isSearching = search.trim().length > 0;

  // --- Drag & Drop Handlers ---
  const handleDropOnParent = (targetParentId: string) => {
    if (!dragItem || isSearching) return;
    setDropTargetKey(null);

    if (dragItem.kind === 'parent') {
      if (dragItem.parentId === targetParentId) {
        setDragItem(null);
        return;
      }
      const next = [...menus];
      const fromIdx = next.findIndex((p) => p.id === dragItem.parentId);
      const toIdx = next.findIndex((p) => p.id === targetParentId);
      if (fromIdx === -1 || toIdx === -1) {
        setDragItem(null);
        return;
      }
      const [moved] = next.splice(fromIdx, 1);
      next.splice(toIdx, 0, moved);
      setDragItem(null);
      void persistMenus(next, `Urutan menu "${moved.label}" diperbarui`);
      return;
    }

    if (dragItem.kind === 'child') {
      // Move child to end of targetParentId
      const next = menus.map((p) => ({ ...p, children: [...p.children] }));
      const sourceParent = next.find((p) => p.id === dragItem.parentId);
      const targetParent = next.find((p) => p.id === targetParentId);
      if (!sourceParent || !targetParent) {
        setDragItem(null);
        return;
      }
      const childIdx = sourceParent.children.findIndex((c) => c.id === dragItem.childId);
      if (childIdx === -1) {
        setDragItem(null);
        return;
      }
      const [movedChild] = sourceParent.children.splice(childIdx, 1);
      movedChild.parent = targetParent.id;
      targetParent.children.push(movedChild);
      if (selected?.kind === 'child' && selected.childId === movedChild.id) {
        setSelected({ kind: 'child', parentId: targetParent.id, childId: movedChild.id });
      }
      setDragItem(null);
      void persistMenus(next, `Sub-menu "${movedChild.label}" dipindahkan ke ${targetParent.label}`);
    }
  };

  const handleDropOnChild = (targetParentId: string, targetChildId: string) => {
    if (!dragItem || dragItem.kind !== 'child' || isSearching) return;
    setDropTargetKey(null);
    if (dragItem.parentId === targetParentId && dragItem.childId === targetChildId) {
      setDragItem(null);
      return;
    }

    const next = menus.map((p) => ({ ...p, children: [...p.children] }));
    const sourceParent = next.find((p) => p.id === dragItem.parentId);
    const targetParent = next.find((p) => p.id === targetParentId);
    if (!sourceParent || !targetParent) {
      setDragItem(null);
      return;
    }
    const fromIdx = sourceParent.children.findIndex((c) => c.id === dragItem.childId);
    if (fromIdx === -1) {
      setDragItem(null);
      return;
    }
    const [movedChild] = sourceParent.children.splice(fromIdx, 1);
    movedChild.parent = targetParent.id;
    const toIdx = targetParent.children.findIndex((c) => c.id === targetChildId);
    if (toIdx === -1) {
      targetParent.children.push(movedChild);
    } else {
      targetParent.children.splice(toIdx, 0, movedChild);
    }

    if (selected?.kind === 'child' && selected.childId === movedChild.id) {
      setSelected({ kind: 'child', parentId: targetParent.id, childId: movedChild.id });
    }
    setDragItem(null);
    void persistMenus(next, `Urutan sub-menu "${movedChild.label}" diperbarui`);
  };

  // --- Save Content / Menu Item ---
  const handleSavePage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedContext || !selectedContext.slug || selectedContext.specialInfo) return;
    if (!title.trim()) {
      void swalWarning('Judul halaman wajib diisi.');
      return;
    }
    const nextMenuLabel = menuLabelInput.trim() || title.trim();

    setSaving(true);
    try {
      const res = await fetch(`/api/pages/${encodeURIComponent(selectedContext.slug)}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: title.trim(),
          content,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        void swalError(data.error || 'Gagal menyimpan perubahan halaman');
        return;
      }

      setPagesBySlug((prev) => ({
        ...prev,
        [selectedContext.slug!]: {
          slug: selectedContext.slug!,
          group: selectedContext.parent.label,
          menuLabel: nextMenuLabel,
          title: title.trim(),
          content,
          isSpecialStructure: selectedContext.slug === 'struktur-organisasi',
        },
      }));

      // If menu label changed, update menu tree too
      if (nextMenuLabel !== selectedContext.item.label) {
        const nextMenus = menus.map((p) => {
          if (selectedContext.kind === 'parent' && p.id === p.id && p.id === selectedContext.parent.id) {
            return { ...p, label: nextMenuLabel };
          }
          if (selectedContext.kind === 'child' && p.id === selectedContext.parent.id) {
            return {
              ...p,
              children: p.children.map((c) =>
                c.id === selectedContext.item.id ? { ...c, label: nextMenuLabel } : c
              ),
            };
          }
          return p;
        });
        await persistMenus(nextMenus);
      }

      onNotify(`Halaman "${title.trim()}" berhasil disimpan`);
    } finally {
      setSaving(false);
    }
  };

  const handleSaveLinkOrLabelOnly = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedContext) return;
    const cleanLabel = menuLabelInput.trim();
    const cleanHref = selectedContext.specialInfo
      ? selectedContext.item.href
      : linkHrefInput.trim() || '#';
    if (!cleanLabel) {
      void swalWarning('Nama menu wajib diisi.');
      return;
    }

    const nextMenus = menus.map((p) => {
      if (selectedContext.kind === 'parent' && p.id === selectedContext.parent.id) {
        return { ...p, label: cleanLabel, href: cleanHref };
      }
      if (selectedContext.kind === 'child' && p.id === selectedContext.parent.id) {
        return {
          ...p,
          children: p.children.map((c) =>
            c.id === selectedContext.item.id
              ? { ...c, label: cleanLabel, href: cleanHref }
              : c
          ),
        };
      }
      return p;
    });

    await persistMenus(nextMenus, `Menu "${cleanLabel}" berhasil diperbarui`);
  };

  // --- Create Parent ---
  const handleCreateParent = async (e: React.FormEvent) => {
    e.preventDefault();
    const label = newParentLabel.trim();
    if (!label) return;
    const href = newParentType === 'dropdown' ? '#' : newParentHref.trim() || '/';
    const newId = `p-${Date.now()}`;
    const newNode: MenuTreeNode = {
      id: newId,
      parent: '0',
      label,
      href,
      order: menus.length + 1,
      children: [],
    };
    const nextMenus = [...menus, newNode];
    const ok = await persistMenus(nextMenus, `Menu utama "${label}" ditambahkan`);
    if (ok) {
      setShowAddParent(false);
      setNewParentLabel('');
      setNewParentHref('');
      setNewParentType('dropdown');
      selectMenuItem({ kind: 'parent', parentId: newId }, nextMenus);
    }
  };

  // --- Create Child ---
  const handleCreateChild = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!addChildParentId) return;
    const label = newChildLabel.trim();
    if (!label) return;

    setCreatingItem(true);
    try {
      let childHref = newChildHref.trim();
      let createdPage: { slug: string; title: string; content: string } | null = null;

      if (newChildKind === 'page') {
        const res = await fetch('/api/pages', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            title: label,
            slug: newChildSlug.trim() || undefined,
            content: `<p>Isi halaman <strong>${label}</strong>.</p>`,
          }),
        });
        const data = await res.json().catch(() => ({}));
        if (!res.ok) {
          void swalError(data.error || 'Gagal membuat halaman baru');
          return;
        }
        createdPage = data.page;
        childHref = `/halaman/${data.page.slug}`;
      } else if (!childHref) {
        void swalWarning('URL tujuan wajib diisi untuk tautan khusus.');
        return;
      }

      const childId = `c-${Date.now()}`;
      const parentObj = menus.find((m) => m.id === addChildParentId);
      const nextMenus = menus.map((p) => {
        if (p.id !== addChildParentId) return p;
        return {
          ...p,
          children: [
            ...p.children,
            {
              id: childId,
              parent: p.id,
              label,
              href: childHref,
              order: p.children.length + 1,
            },
          ],
        };
      });

      if (createdPage) {
        setPagesBySlug((prev) => ({
          ...prev,
          [createdPage!.slug]: {
            slug: createdPage!.slug,
            group: parentObj?.label || '',
            menuLabel: label,
            title: createdPage!.title,
            content: createdPage!.content,
            isSpecialStructure: false,
          },
        }));
      }

      const ok = await persistMenus(
        nextMenus,
        newChildKind === 'page'
          ? `Halaman & sub-menu "${label}" berhasil dibuat`
          : `Tautan sub-menu "${label}" ditambahkan`
      );
      if (ok) {
        const targetParentId = addChildParentId;
        setAddChildParentId(null);
        setNewChildLabel('');
        setNewChildSlug('');
        setNewChildHref('');
        setNewChildKind('page');

        setSelected({ kind: 'child', parentId: targetParentId, childId });
        setMenuLabelInput(label);
        setLinkHrefInput(childHref);
        if (createdPage) {
          setTitle(createdPage.title);
          setContent(createdPage.content);
          setEditorMode('visual');
          setEditorResetKey((k) => k + 1);
        }
      }
    } finally {
      setCreatingItem(false);
    }
  };

  // --- Delete Parent / Child ---
  const handleDeleteParent = async (parent: MenuTreeNode) => {
    if (menus.length <= 1) {
      void swalWarning('Minimal harus tersisa 1 menu utama.');
      return;
    }
    const msg =
      parent.children.length > 0
        ? `Hapus menu utama "${parent.label}" beserta ${parent.children.length} sub-menu di dalamnya dari top bar?`
        : `Hapus menu utama "${parent.label}" dari top bar?`;
    const confirmed = await swalConfirm({
      title: 'Hapus Menu Utama?',
      text: msg,
      confirmText: 'Ya, Hapus',
      icon: 'warning',
      variant: 'danger',
    });
    if (!confirmed) return;

    const nextMenus = menus.filter((p) => p.id !== parent.id);
    const ok = await persistMenus(nextMenus, `Menu utama "${parent.label}" dihapus`);
    if (ok && selected?.parentId === parent.id) {
      setSelected(null);
    }
  };

  const handleDeleteChild = async (parent: MenuTreeNode, child: MenuItemDTO) => {
    const slug = extractPageSlug(child.href);
    const isSpecial = slug ? Boolean(SPECIAL_PAGE_INFO[slug]) : false;

    const msg = isSpecial
      ? `Hapus "${child.label}" dari menu top bar?\n\n(Catatan: Halaman bawaan sistem tetap aman dan datanya tidak dihapus.)`
      : slug
      ? `Hapus sub-menu "${child.label}" dari navigasi?`
      : `Hapus tautan "${child.label}" (${child.href}) dari menu top bar?`;

    const confirmed = await swalConfirm({
      title: 'Hapus Sub-Menu?',
      text: msg,
      confirmText: 'Ya, Hapus',
      icon: 'warning',
      variant: 'danger',
    });
    if (!confirmed) return;

    const nextMenus = menus.map((p) =>
      p.id === parent.id
        ? { ...p, children: p.children.filter((c) => c.id !== child.id) }
        : p
    );

    const ok = await persistMenus(nextMenus, `Sub-menu "${child.label}" dihapus dari navigasi`);
    if (ok && selected?.kind === 'child' && selected.childId === child.id) {
      setSelected(null);
    }
  };

  if (loading) {
    return (
      <div className="bg-white rounded-xl border border-slate-200 p-10 text-center text-sm text-slate-500 flex items-center justify-center gap-2">
        <Loader2 className="w-4 h-4 animate-spin text-[#058fd3]" />
        <span>Memuat daftar menu &amp; halaman navigasi...</span>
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

  const addChildTargetParent = addChildParentId
    ? menus.find((m) => m.id === addChildParentId) || null
    : null;

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      {/* Kiri: Pengelola Menu Parent & Child (Drag & Drop) */}
      <aside className="lg:col-span-4 bg-white rounded-xl border border-slate-200 p-4 shadow-sm space-y-3">
        <div className="flex items-start justify-between gap-2">
          <div>
            <h2 className="font-bold text-base text-[#16163f]">
              Navigasi &amp; Halaman ({totalItemsCount})
            </h2>
            <p className="text-[11px] text-slate-500 mt-0.5">
              Klik tahan ikon <strong>⋮⋮</strong> lalu geser untuk mengubah urutan.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setShowAddParent(true)}
            className="inline-flex items-center gap-1 rounded-lg bg-[#058fd3] hover:bg-[#16163f] text-white text-[11px] font-bold px-2.5 py-1.5 shrink-0 transition-colors"
            title="Tambah Menu Utama (Parent)"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Parent</span>
          </button>
        </div>

        {(savingMenu || menuSavedFlash) && (
          <div
            className={`text-[11px] font-semibold px-2.5 py-1.5 rounded-lg flex items-center gap-1.5 ${
              savingMenu
                ? 'bg-sky-50 text-sky-700 border border-sky-200'
                : 'bg-emerald-50 text-emerald-700 border border-emerald-200'
            }`}
          >
            {savingMenu ? (
              <>
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                <span>Menyimpan perubahan navigasi...</span>
              </>
            ) : (
              <>
                <Check className="w-3.5 h-3.5" />
                <span>Susunan top bar tersimpan</span>
              </>
            )}
          </div>
        )}

        <div className="relative">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Cari menu atau halaman..."
            className="w-full pl-9 pr-3 py-2 text-xs border border-slate-300 rounded-lg focus:outline-none focus:border-[#058fd3]"
          />
        </div>

        {isSearching && (
          <p className="text-[11px] text-amber-700 bg-amber-50 border border-amber-200 rounded-lg px-2.5 py-1.5">
            Kosongkan pencarian untuk menggunakan geser urutan (drag &amp; drop).
          </p>
        )}

        <div className="space-y-3 max-h-[68vh] overflow-y-auto pr-1">
          {filteredMenus.map((parent) => {
            const isParentSelected =
              selected?.kind === 'parent' && selected.parentId === parent.id;
            const isParentDropOver = dropTargetKey === `parent:${parent.id}`;
            const isDirectLinkParent =
              parent.children.length === 0 && parent.href && parent.href !== '#';

            return (
              <div key={parent.id} className="space-y-1">
                {/* Parent Row — rata kiri */}
                <div
                  draggable={!isSearching}
                  onDragStart={(e) => {
                    if (isSearching) return;
                    setDragItem({ kind: 'parent', parentId: parent.id });
                    e.dataTransfer.effectAllowed = 'move';
                  }}
                  onDragOver={(e) => {
                    if (!dragItem || isSearching) return;
                    e.preventDefault();
                    setDropTargetKey(`parent:${parent.id}`);
                  }}
                  onDragLeave={() => {
                    if (dropTargetKey === `parent:${parent.id}`) setDropTargetKey(null);
                  }}
                  onDrop={(e) => {
                    e.preventDefault();
                    handleDropOnParent(parent.id);
                  }}
                  onDragEnd={() => {
                    setDragItem(null);
                    setDropTargetKey(null);
                  }}
                  className={`group flex items-center gap-1 rounded-lg border px-1.5 py-1.5 transition-all ${
                    isParentDropOver
                      ? 'border-[#058fd3] bg-sky-50 ring-2 ring-[#058fd3]/30'
                      : isParentSelected
                      ? 'border-[#058fd3] bg-[#058fd3] text-white shadow-sm'
                      : 'border-slate-200/90 bg-slate-50/90 hover:bg-slate-100 text-[#16163f]'
                  }`}
                >
                  <span
                    className={`cursor-grab active:cursor-grabbing p-0.5 rounded ${
                      isParentSelected
                        ? 'text-white/80'
                        : 'text-slate-400 group-hover:text-slate-600'
                    }`}
                    title="Geser urutan parent"
                  >
                    <GripVertical className="w-3.5 h-3.5" />
                  </span>

                  <button
                    type="button"
                    onClick={() => selectMenuItem({ kind: 'parent', parentId: parent.id })}
                    className="flex-1 min-w-0 text-left flex items-center gap-1.5 py-0.5"
                  >
                    {isDirectLinkParent ? (
                      <Link2
                        className={`w-3.5 h-3.5 shrink-0 ${
                          isParentSelected ? 'text-white' : 'text-[#058fd3]'
                        }`}
                      />
                    ) : (
                      <Folder
                        className={`w-3.5 h-3.5 shrink-0 ${
                          isParentSelected ? 'text-white' : 'text-[#015F91]'
                        }`}
                      />
                    )}
                    <span className="text-xs font-bold uppercase tracking-wide truncate">
                      {parent.label}
                    </span>
                    {parent.children.length > 0 && (
                      <span
                        className={`text-[10px] font-semibold px-1.5 py-0.2 rounded-full shrink-0 ${
                          isParentSelected
                            ? 'bg-white/20 text-white'
                            : 'bg-white text-[#015F91] border border-slate-200'
                        }`}
                      >
                        {parent.children.length}
                      </span>
                    )}
                  </button>

                  <div className="flex items-center gap-0.5 shrink-0">
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        setAddChildParentId(parent.id);
                        setNewChildKind('page');
                        setNewChildLabel('');
                        setNewChildSlug('');
                        setNewChildHref('');
                      }}
                      title={`Tambah sub-menu di bawah ${parent.label}`}
                      className={`p-1 rounded transition-colors ${
                        isParentSelected
                          ? 'hover:bg-white/20 text-white'
                          : 'text-[#058fd3] hover:bg-sky-100'
                      }`}
                    >
                      <Plus className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        void handleDeleteParent(parent);
                      }}
                      title={`Hapus parent ${parent.label}`}
                      className={`p-1 rounded transition-colors ${
                        isParentSelected
                          ? 'hover:bg-white/20 text-white/90'
                          : 'text-slate-400 hover:text-red-600 hover:bg-red-50'
                      }`}
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                {/* Child Rows — menjorok ke kanan dengan garis tree */}
                {parent.children.length > 0 && (
                  <div className="ml-4 pl-2.5 border-l-2 border-slate-200 space-y-1">
                    {parent.children.map((child) => {
                      const isChildSelected =
                        selected?.kind === 'child' &&
                        selected.parentId === parent.id &&
                        selected.childId === child.id;
                      const childKey = `child:${parent.id}:${child.id}`;
                      const isChildDropOver = dropTargetKey === childKey;
                      const slug = extractPageSlug(child.href);
                      const special = slug ? SPECIAL_PAGE_INFO[slug] : null;
                      const isExternal = isExternalHref(child.href);
                      const isCustomRoute = !slug && !isExternal;

                      return (
                        <div
                          key={child.id}
                          draggable={!isSearching}
                          onDragStart={(e) => {
                            if (isSearching) return;
                            e.stopPropagation();
                            setDragItem({
                              kind: 'child',
                              parentId: parent.id,
                              childId: child.id,
                            });
                            e.dataTransfer.effectAllowed = 'move';
                          }}
                          onDragOver={(e) => {
                            if (!dragItem || dragItem.kind !== 'child' || isSearching) return;
                            e.preventDefault();
                            e.stopPropagation();
                            setDropTargetKey(childKey);
                          }}
                          onDragLeave={() => {
                            if (dropTargetKey === childKey) setDropTargetKey(null);
                          }}
                          onDrop={(e) => {
                            e.preventDefault();
                            e.stopPropagation();
                            handleDropOnChild(parent.id, child.id);
                          }}
                          onDragEnd={() => {
                            setDragItem(null);
                            setDropTargetKey(null);
                          }}
                          className={`group flex items-center gap-1 rounded-lg px-2 py-1.5 text-xs transition-all ${
                            isChildDropOver
                              ? 'border-t-2 border-[#058fd3] bg-sky-50'
                              : ''
                          } ${
                            isChildSelected
                              ? 'bg-[#058fd3] text-white font-bold shadow-sm'
                              : 'text-slate-700 hover:bg-slate-100 font-medium'
                          }`}
                        >
                          <span
                            className={`cursor-grab active:cursor-grabbing p-0.5 rounded shrink-0 ${
                              isChildSelected
                                ? 'text-white/80'
                                : 'text-slate-300 group-hover:text-slate-500'
                            }`}
                            title="Geser urutan child"
                          >
                            <GripVertical className="w-3.5 h-3.5" />
                          </span>

                          <button
                            type="button"
                            onClick={() =>
                              selectMenuItem({
                                kind: 'child',
                                parentId: parent.id,
                                childId: child.id,
                              })
                            }
                            className="flex-1 min-w-0 text-left flex items-center justify-between gap-1.5 py-0.5"
                          >
                            <span className="truncate">{child.label}</span>
                            {special ? (
                              <span
                                className={`text-[10px] px-1.5 py-0.5 rounded font-semibold shrink-0 ${
                                  isChildSelected
                                    ? 'bg-white/20 text-white'
                                    : 'bg-sky-50 text-sky-700'
                                }`}
                              >
                                {special.badge}
                              </span>
                            ) : isExternal ? (
                              <span
                                className={`inline-flex items-center gap-0.5 text-[10px] px-1.5 py-0.5 rounded font-semibold shrink-0 ${
                                  isChildSelected
                                    ? 'bg-white/20 text-white'
                                    : 'bg-amber-50 text-amber-700'
                                }`}
                                title={child.href}
                              >
                                <span>Link</span>
                                <ArrowUpRight className="w-2.5 h-2.5" />
                              </span>
                            ) : isCustomRoute ? (
                              <span
                                className={`text-[10px] px-1.5 py-0.5 rounded font-semibold shrink-0 ${
                                  isChildSelected
                                    ? 'bg-white/20 text-white'
                                    : 'bg-slate-100 text-slate-600'
                                }`}
                              >
                                Rute
                              </span>
                            ) : null}
                          </button>

                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              void handleDeleteChild(parent, child);
                            }}
                            title={`Hapus sub-menu ${child.label}`}
                            className={`p-1 rounded shrink-0 opacity-60 group-hover:opacity-100 transition-opacity ${
                              isChildSelected
                                ? 'hover:bg-white/20 text-white'
                                : 'text-slate-400 hover:text-red-600 hover:bg-red-50'
                            }`}
                          >
                            <Trash2 className="w-3 h-3" />
                          </button>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </aside>

      {/* Kanan: Panel Editor Konten / Pengaturan Item Terpilih */}
      <div className="lg:col-span-8">
        {!selectedContext ? (
          <div className="bg-white rounded-xl border border-slate-200 p-10 text-center text-sm text-slate-400">
            Pilih menu atau halaman di sebelah kiri untuk mulai mengedit.
          </div>
        ) : selectedContext.specialInfo ? (
          <div className="bg-white rounded-xl border border-slate-200 p-6 sm:p-8 shadow-sm space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-sky-50 border border-sky-200 px-3 py-1 text-xs font-bold text-sky-800">
                <Network className="w-3.5 h-3.5" />
                <span>
                  {selectedContext.parent.label} • Halaman Khusus ({selectedContext.specialInfo.badge})
                </span>
              </span>
              <code className="text-[11px] text-slate-500">{selectedContext.item.href}</code>
            </div>

            <div>
              <h3 className="text-xl font-bold text-[#16163f]">
                {selectedContext.specialInfo.title}
              </h3>
              <p className="text-sm text-slate-600 leading-relaxed mt-1.5">
                {selectedContext.specialInfo.description}
              </p>
            </div>

            <form
              onSubmit={handleSaveLinkOrLabelOnly}
              className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 space-y-3"
            >
              <label className="block text-xs font-semibold text-slate-600">
                Label Tampil di Menu Top Bar
              </label>
              <div className="flex flex-col sm:flex-row gap-2">
                <input
                  type="text"
                  required
                  value={menuLabelInput}
                  onChange={(e) => setMenuLabelInput(e.target.value)}
                  className="flex-1 border border-slate-300 bg-white rounded-lg px-3 py-2 text-sm font-semibold text-[#16163f] focus:outline-none focus:border-[#058fd3]"
                />
                <button
                  type="submit"
                  disabled={savingMenu}
                  className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-[#058fd3] hover:bg-[#16163f] text-white text-xs font-bold px-4 py-2 transition-colors disabled:opacity-60"
                >
                  <Save className="w-3.5 h-3.5" />
                  <span>Simpan Nama Menu</span>
                </button>
              </div>
            </form>

            <div className="flex flex-wrap gap-2 pt-1">
              {selectedContext.specialInfo.isStruktur && (
                <button
                  type="button"
                  onClick={onOpenStrukturTab}
                  className="inline-flex items-center gap-2 rounded-lg bg-[#058fd3] hover:bg-[#16163f] text-white text-xs font-bold px-4 py-2.5 transition-colors"
                >
                  <Network className="w-4 h-4" />
                  <span>Buka Editor Struktur Organisasi</span>
                </button>
              )}
              <Link
                href={selectedContext.item.href}
                target="_blank"
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold px-4 py-2.5"
              >
                <ExternalLink className="w-3.5 h-3.5" />
                <span>Lihat Halaman Publik</span>
              </Link>
            </div>
          </div>
        ) : selectedContext.slug ? (
          <form
            onSubmit={handleSavePage}
            className="bg-white rounded-xl border border-slate-200 p-6 shadow-sm space-y-5"
          >
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-4">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="inline-flex items-center rounded-full bg-sky-50 border border-sky-200 px-2.5 py-0.5 text-[11px] font-bold text-[#015F91]">
                    {selectedContext.parent.label}
                  </span>
                  <code className="text-[11px] text-slate-500">
                    /halaman/{selectedContext.slug}
                  </code>
                </div>
                <h3 className="font-bold text-lg text-[#16163f] mt-1">
                  Edit Halaman: {selectedContext.item.label}
                </h3>
              </div>

              <div className="flex flex-wrap items-center gap-2 shrink-0">
                <Link
                  href={`/halaman/${selectedContext.slug}`}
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

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Label di Menu Top Bar
                </label>
                <input
                  type="text"
                  required
                  value={menuLabelInput}
                  onChange={(e) => setMenuLabelInput(e.target.value)}
                  className="w-full border border-slate-300 rounded-lg px-3.5 py-2 text-sm font-semibold text-[#16163f] focus:outline-none focus:border-[#058fd3]"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Judul Halaman (Tampil di Atas Konten)
                </label>
                <input
                  type="text"
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  className="w-full border border-slate-300 rounded-lg px-3.5 py-2 text-sm font-semibold text-[#16163f] focus:outline-none focus:border-[#058fd3]"
                />
              </div>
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
                  resetKey={`${selectedContext.slug}-${editorResetKey}`}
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
                Klik tombol <strong>PDF</strong> di toolbar editor untuk langsung mengunggah &amp; menampilkan file PDF (maks. 12 MB), atau klik <strong>Embed Link</strong> untuk menempelkan tautan Google Drive / YouTube.
              </p>
            </div>
          </form>
        ) : (
          /* Parent dropdown atau Tautan Eksternal / Rute Khusus */
          <form
            onSubmit={handleSaveLinkOrLabelOnly}
            className="bg-white rounded-xl border border-slate-200 p-6 sm:p-8 shadow-sm space-y-5"
          >
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4">
              <div>
                <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-50 border border-amber-200 px-2.5 py-0.5 text-[11px] font-bold text-amber-800">
                  {selectedContext.kind === 'parent' ? (
                    <>
                      <Folder className="w-3.5 h-3.5" />
                      <span>Menu Utama (Parent)</span>
                    </>
                  ) : (
                    <>
                      <Globe className="w-3.5 h-3.5" />
                      <span>{selectedContext.parent.label} • Tautan / Link</span>
                    </>
                  )}
                </span>
                <h3 className="font-bold text-lg text-[#16163f] mt-1">
                  Pengaturan Menu: {selectedContext.item.label}
                </h3>
              </div>

              <div className="flex items-center gap-2">
                {selectedContext.item.href && selectedContext.item.href !== '#' && (
                  <a
                    href={selectedContext.item.href}
                    target={isExternalHref(selectedContext.item.href) ? '_blank' : undefined}
                    rel={
                      isExternalHref(selectedContext.item.href)
                        ? 'noopener noreferrer'
                        : undefined
                    }
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700"
                  >
                    <ExternalLink className="w-3.5 h-3.5" />
                    <span>Buka Tautan</span>
                  </a>
                )}
                <button
                  type="submit"
                  disabled={savingMenu}
                  className="inline-flex items-center gap-1.5 px-5 py-2 rounded-lg bg-[#058fd3] hover:bg-[#16163f] text-white text-xs font-bold transition-colors disabled:opacity-60"
                >
                  <Save className="w-3.5 h-3.5" />
                  <span>Simpan Menu</span>
                </button>
              </div>
            </div>

            <div className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Nama Menu di Top Bar
                </label>
                <input
                  type="text"
                  required
                  value={menuLabelInput}
                  onChange={(e) => setMenuLabelInput(e.target.value)}
                  className="w-full border border-slate-300 rounded-lg px-3.5 py-2.5 text-sm font-semibold text-[#16163f] focus:outline-none focus:border-[#058fd3]"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  URL Tujuan
                </label>
                <input
                  type="text"
                  value={linkHrefInput}
                  onChange={(e) => setLinkHrefInput(e.target.value)}
                  placeholder="Isi # untuk grup dropdown, /galeri, atau https://..."
                  className="w-full border border-slate-300 rounded-lg px-3.5 py-2.5 text-sm font-mono text-slate-700 focus:outline-none focus:border-[#058fd3]"
                />
                <p className="text-[11px] text-slate-500 mt-1">
                  {selectedContext.kind === 'parent' && selectedContext.parent.children.length > 0
                    ? 'Karena menu utama ini memiliki sub-menu (child), saat diklik di top bar akan membuka daftar sub-menu.'
                    : 'Gunakan URL lengkap (https://...) untuk tautan luar, atau awali dengan / untuk halaman internal web.'}
                </p>
              </div>

              {selectedContext.kind === 'parent' && (
                <div className="pt-2 border-t border-slate-100 flex flex-wrap items-center justify-between gap-3">
                  <div className="text-xs text-slate-500">
                    Memiliki <strong>{selectedContext.parent.children.length}</strong> sub-menu (child).
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setAddChildParentId(selectedContext.parent.id);
                      setNewChildKind('page');
                      setNewChildLabel('');
                      setNewChildSlug('');
                      setNewChildHref('');
                    }}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-sky-50 hover:bg-sky-100 border border-sky-200 text-[#015F91] text-xs font-bold px-3.5 py-2 transition-colors"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Tambah Sub-Menu (Child) ke {selectedContext.parent.label}</span>
                  </button>
                </div>
              )}
            </div>
          </form>
        )}
      </div>

      {/* Modal Tambah Parent */}
      {showAddParent && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setShowAddParent(false)}
        >
          <form
            onSubmit={handleCreateParent}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md bg-white rounded-2xl shadow-2xl border border-slate-200 overflow-hidden"
          >
            <div className="flex items-center justify-between px-5 py-4 bg-[#16163f] text-white">
              <div className="flex items-center gap-2">
                <Folder className="w-4 h-4 text-sky-300" />
                <h3 className="font-bold text-sm">Tambah Menu Utama (Parent)</h3>
              </div>
              <button
                type="button"
                onClick={() => setShowAddParent(false)}
                className="p-1 rounded-lg hover:bg-white/10"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-5 space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Nama Menu Parent
                </label>
                <input
                  type="text"
                  required
                  autoFocus
                  value={newParentLabel}
                  onChange={(e) => setNewParentLabel(e.target.value)}
                  placeholder="Contoh: PPDB, Layanan, Alumni..."
                  className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-[#058fd3]"
                />
              </div>

              <div className="space-y-2">
                <label className="block text-xs font-semibold text-slate-600">
                  Jenis Menu Parent
                </label>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setNewParentType('dropdown')}
                    className={`rounded-xl border p-3 text-left transition ${
                      newParentType === 'dropdown'
                        ? 'border-[#058fd3] bg-sky-50 text-[#015F91]'
                        : 'border-slate-200 hover:bg-slate-50 text-slate-700'
                    }`}
                  >
                    <div className="text-xs font-bold">Grup Dropdown</div>
                    <div className="text-[11px] opacity-80 mt-0.5">Berisi sub-menu child</div>
                  </button>
                  <button
                    type="button"
                    onClick={() => setNewParentType('link')}
                    className={`rounded-xl border p-3 text-left transition ${
                      newParentType === 'link'
                        ? 'border-[#058fd3] bg-sky-50 text-[#015F91]'
                        : 'border-slate-200 hover:bg-slate-50 text-slate-700'
                    }`}
                  >
                    <div className="text-xs font-bold">Tautan Langsung</div>
                    <div className="text-[11px] opacity-80 mt-0.5">Langsung buka URL</div>
                  </button>
                </div>
              </div>

              {newParentType === 'link' && (
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">
                    URL Tujuan
                  </label>
                  <input
                    type="text"
                    required
                    value={newParentHref}
                    onChange={(e) => setNewParentHref(e.target.value)}
                    placeholder="Contoh: /galeri atau https://..."
                    className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm font-mono focus:outline-none focus:border-[#058fd3]"
                  />
                </div>
              )}

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowAddParent(false)}
                  className="px-4 py-2 rounded-lg border border-slate-300 text-xs font-semibold text-slate-600 hover:bg-slate-50"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={savingMenu}
                  className="px-4 py-2 rounded-lg bg-[#058fd3] hover:bg-[#16163f] text-white text-xs font-bold transition-colors disabled:opacity-60"
                >
                  Tambah Parent
                </button>
              </div>
            </div>
          </form>
        </div>
      )}

      {/* Modal Tambah Child */}
      {addChildTargetParent && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setAddChildParentId(null)}
        >
          <form
            onSubmit={handleCreateChild}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md bg-white rounded-2xl shadow-2xl border border-slate-200 overflow-hidden"
          >
            <div className="flex items-center justify-between px-5 py-4 bg-[#16163f] text-white">
              <div className="flex items-center gap-2">
                <FilePlus2 className="w-4 h-4 text-sky-300" />
                <div>
                  <h3 className="font-bold text-sm">Tambah Sub-Menu (Child)</h3>
                  <p className="text-[11px] text-slate-300">
                    Di bawah parent: <strong>{addChildTargetParent.label}</strong>
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setAddChildParentId(null)}
                className="p-1 rounded-lg hover:bg-white/10"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 space-y-4">
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setNewChildKind('page')}
                  className={`rounded-xl border p-3 text-left transition ${
                    newChildKind === 'page'
                      ? 'border-[#058fd3] bg-sky-50 text-[#015F91]'
                      : 'border-slate-200 hover:bg-slate-50 text-slate-700'
                  }`}
                >
                  <div className="text-xs font-bold flex items-center gap-1.5">
                    <FileText className="w-3.5 h-3.5" />
                    <span>Halaman Baru</span>
                  </div>
                  <div className="text-[11px] opacity-80 mt-0.5">
                    Buat halaman &amp; langsung isi konten
                  </div>
                </button>
                <button
                  type="button"
                  onClick={() => setNewChildKind('link')}
                  className={`rounded-xl border p-3 text-left transition ${
                    newChildKind === 'link'
                      ? 'border-[#058fd3] bg-sky-50 text-[#015F91]'
                      : 'border-slate-200 hover:bg-slate-50 text-slate-700'
                  }`}
                >
                  <div className="text-xs font-bold flex items-center gap-1.5">
                    <Link2 className="w-3.5 h-3.5" />
                    <span>Tautan / Link</span>
                  </div>
                  <div className="text-[11px] opacity-80 mt-0.5">
                    Arahkan ke URL eksternal / internal
                  </div>
                </button>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  {newChildKind === 'page' ? 'Nama Menu / Judul Halaman' : 'Nama Menu'}
                </label>
                <input
                  type="text"
                  required
                  autoFocus
                  value={newChildLabel}
                  onChange={(e) => {
                    setNewChildLabel(e.target.value);
                    if (newChildKind === 'page') {
                      setNewChildSlug(slugifyLabel(e.target.value));
                    }
                  }}
                  placeholder={
                    newChildKind === 'page'
                      ? 'Contoh: Kalender Akademik'
                      : 'Contoh: Portal PPDB Bali'
                  }
                  className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-[#058fd3]"
                />
              </div>

              {newChildKind === 'page' ? (
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">
                    Alamat URL Otomatis (Slug)
                  </label>
                  <div className="flex items-center border border-slate-300 rounded-lg overflow-hidden bg-slate-50 focus-within:border-[#058fd3] focus-within:bg-white">
                    <span className="px-2.5 py-2 text-xs text-slate-500 border-r border-slate-200 select-none">
                      /halaman/
                    </span>
                    <input
                      type="text"
                      value={newChildSlug}
                      onChange={(e) => setNewChildSlug(slugifyLabel(e.target.value))}
                      placeholder="kalender-akademik"
                      className="flex-1 px-2.5 py-2 text-xs font-mono bg-transparent focus:outline-none"
                    />
                  </div>
                  <p className="text-[11px] text-slate-500 mt-1 flex items-center gap-1">
                    <ShieldAlert className="w-3 h-3 text-[#058fd3] shrink-0" />
                    <span>Setelah dibuat, editor konten akan langsung terbuka di sebelah kanan.</span>
                  </p>
                </div>
              ) : (
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">
                    URL Tujuan
                  </label>
                  <input
                    type="text"
                    required
                    value={newChildHref}
                    onChange={(e) => setNewChildHref(e.target.value)}
                    placeholder="https://... atau /berita, /galeri"
                    className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm font-mono focus:outline-none focus:border-[#058fd3]"
                  />
                </div>
              )}

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setAddChildParentId(null)}
                  className="px-4 py-2 rounded-lg border border-slate-300 text-xs font-semibold text-slate-600 hover:bg-slate-50"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={creatingItem}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#058fd3] hover:bg-[#16163f] text-white text-xs font-bold transition-colors disabled:opacity-60"
                >
                  {creatingItem && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  <span>
                    {newChildKind === 'page' ? 'Buat & Edit Halaman' : 'Tambah Tautan'}
                  </span>
                </button>
              </div>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
