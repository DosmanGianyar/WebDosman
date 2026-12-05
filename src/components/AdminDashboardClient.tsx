'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  Newspaper,
  Image as ImageIcon,
  Settings,
  Mail,
  LogOut,
  Plus,
  Trash2,
  Edit3,
  Upload,
  ExternalLink,
  CheckCircle2,
  Save,
} from 'lucide-react';
import type { GalleryDTO, PostDTO, SiteSettingsMap } from '@/lib/data';

interface SubscriberDTO {
  id: number;
  email: string;
  name: string;
  message: string;
  createdAt: string;
}

interface AdminDashboardClientProps {
  adminName: string;
  initialPosts: PostDTO[];
  initialGalleries: GalleryDTO[];
  initialSettings: SiteSettingsMap;
  initialSubscribers: SubscriberDTO[];
}

export default function AdminDashboardClient({
  adminName,
  initialPosts,
  initialGalleries,
  initialSettings,
  initialSubscribers,
}: AdminDashboardClientProps) {
  const router = useRouter();
  const [tab, setTab] = useState<'posts' | 'gallery' | 'settings' | 'newsletter'>('posts');
  const [posts, setPosts] = useState<PostDTO[]>(initialPosts);
  const [galleries, setGalleries] = useState<GalleryDTO[]>(initialGalleries);
  const [settings, setSettings] = useState<SiteSettingsMap>(initialSettings);
  const [subscribers] = useState<SubscriberDTO[]>(initialSubscribers);
  const [toast, setToast] = useState('');

  // Post Form State
  const [editingPostId, setEditingPostId] = useState<number | null>(null);
  const [postTitle, setPostTitle] = useState('');
  const [postCategory, setPostCategory] = useState('Berita');
  const [postCover, setPostCover] = useState('/uploads/2025/06/SMAN-1-GIANYAR-2-scaled.png');
  const [postStatus, setPostStatus] = useState<'published' | 'draft'>('published');
  const [postContent, setPostContent] = useState('');
  const [savingPost, setSavingPost] = useState(false);

  // Gallery Form State
  const [galAlbum, setGalAlbum] = useState('TGM');
  const [galTitle, setGalTitle] = useState('');
  const [galUrl, setGalUrl] = useState('');
  const [savingGal, setSavingGal] = useState(false);

  // Settings Save State
  const [savingSettings, setSavingSettings] = useState(false);

  const notify = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(''), 3500);
  };

  const handleUpload = async (file: File, onUrl: (url: string) => void) => {
    const fd = new FormData();
    fd.append('file', file);
    const res = await fetch('/api/upload', { method: 'POST', body: fd });
    const data = await res.json();
    if (!res.ok) {
      alert(data.error || 'Gagal mengunggah file');
      return;
    }
    onUrl(data.url);
    notify('File berhasil diunggah');
  };

  const handleLogout = async () => {
    await fetch('/api/auth/logout', { method: 'POST' });
    router.push('/admin/login');
    router.refresh();
  };

  const resetPostForm = () => {
    setEditingPostId(null);
    setPostTitle('');
    setPostCategory('Berita');
    setPostCover('/uploads/2025/06/SMAN-1-GIANYAR-2-scaled.png');
    setPostStatus('published');
    setPostContent('');
  };

  const startEditPost = (p: PostDTO) => {
    setEditingPostId(p.id);
    setPostTitle(p.title);
    setPostCategory(p.category);
    setPostCover(p.coverImage);
    setPostStatus(p.status === 'draft' ? 'draft' : 'published');
    setPostContent(p.content);
  };

  const savePost = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingPost(true);
    try {
      const url = editingPostId ? `/api/posts/${editingPostId}` : '/api/posts';
      const method = editingPostId ? 'PUT' : 'POST';
      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: postTitle,
          category: postCategory,
          coverImage: postCover,
          status: postStatus,
          content: postContent,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        alert(data.error || 'Gagal menyimpan berita');
      } else {
        if (editingPostId) {
          setPosts((prev) => prev.map((p) => (p.id === editingPostId ? data.post : p)));
          notify('Berita berhasil diperbarui');
        } else {
          setPosts((prev) => [data.post, ...prev]);
          notify('Berita baru berhasil diterbitkan');
        }
        resetPostForm();
      }
    } finally {
      setSavingPost(false);
    }
  };

  const deletePost = async (id: number) => {
    if (!confirm('Yakin ingin menghapus berita ini?')) return;
    const res = await fetch(`/api/posts/${id}`, { method: 'DELETE' });
    if (res.ok) {
      setPosts((prev) => prev.filter((p) => p.id !== id));
      notify('Berita dihapus');
    }
  };

  const addGallery = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingGal(true);
    try {
      const res = await fetch('/api/gallery', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ album: galAlbum, title: galTitle, imageUrl: galUrl }),
      });
      const data = await res.json();
      if (!res.ok) {
        alert(data.error || 'Gagal menambah galeri');
      } else {
        setGalleries((prev) => [data.item, ...prev]);
        setGalTitle('');
        setGalUrl('');
        notify('Foto berhasil ditambahkan ke galeri');
      }
    } finally {
      setSavingGal(false);
    }
  };

  const deleteGallery = async (id: number) => {
    if (!confirm('Hapus foto dari galeri?')) return;
    const res = await fetch(`/api/gallery/${id}`, { method: 'DELETE' });
    if (res.ok) {
      setGalleries((prev) => prev.filter((g) => g.id !== id));
      notify('Foto dihapus');
    }
  };

  const saveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingSettings(true);
    try {
      const res = await fetch('/api/settings', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ settings }),
      });
      if (res.ok) {
        notify('Pengaturan beranda tersimpan');
      } else {
        alert('Gagal menyimpan pengaturan');
      }
    } finally {
      setSavingSettings(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#f4f6f9] text-slate-800">
      {/* Top Bar */}
      <header className="bg-[#16163f] text-white sticky top-0 z-30 shadow">
        <div className="max-w-7xl mx-auto px-4 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <img
              src="/uploads/2022/09/cropped-lOGO-dOSMAN-jpg-depositphotos-bgremover-1.png"
              alt="Logo"
              className="h-9 w-auto object-contain"
            />
            <div>
              <div className="font-bold text-sm sm:text-base">Admin CMS DOSMAN</div>
              <div className="text-[11px] text-[#d3b574]">Masuk sebagai {adminName}</div>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <Link
              href="/"
              target="_blank"
              className="inline-flex items-center gap-1.5 text-xs font-semibold bg-white/10 hover:bg-[#058fd3] px-3 py-2 rounded-lg transition-colors"
            >
              <ExternalLink className="w-3.5 h-3.5" />
              <span>Lihat Web</span>
            </Link>
            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex items-center gap-1.5 text-xs font-semibold bg-red-600/80 hover:bg-red-600 px-3 py-2 rounded-lg transition-colors"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>Keluar</span>
            </button>
          </div>
        </div>
      </header>

      {toast && (
        <div className="fixed bottom-5 right-5 z-50 bg-emerald-600 text-white px-4 py-3 rounded-xl shadow-xl flex items-center gap-2 text-sm font-semibold">
          <CheckCircle2 className="w-4 h-4" />
          <span>{toast}</span>
        </div>
      )}

      <div className="max-w-7xl mx-auto px-4 py-6 space-y-6">
        {/* Tabs */}
        <div className="flex flex-wrap gap-2 bg-white p-2 rounded-xl border border-slate-200 shadow-sm">
          {[
            { id: 'posts', label: `Berita & Pengumuman (${posts.length})`, icon: Newspaper },
            { id: 'gallery', label: `Galeri Kegiatan (${galleries.length})`, icon: ImageIcon },
            { id: 'settings', label: 'Pengaturan Beranda & Popup', icon: Settings },
            { id: 'newsletter', label: `Newsletter (${subscribers.length})`, icon: Mail },
          ].map((item) => {
            const Icon = item.icon;
            const active = tab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setTab(item.id as typeof tab)}
                className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-lg text-sm font-semibold transition-colors ${
                  active
                    ? 'bg-[#16163f] text-white'
                    : 'text-slate-600 hover:bg-slate-100'
                }`}
              >
                <Icon className="w-4 h-4" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </div>

        {/* TAB 1: POSTS */}
        {tab === 'posts' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <form
              onSubmit={savePost}
              className="lg:col-span-5 bg-white rounded-xl border border-slate-200 p-6 shadow-sm space-y-4 h-fit"
            >
              <div className="flex items-center justify-between">
                <h2 className="font-bold text-lg text-[#16163f]">
                  {editingPostId ? 'Edit Berita' : 'Tambah Berita Baru'}
                </h2>
                {editingPostId && (
                  <button
                    type="button"
                    onClick={resetPostForm}
                    className="text-xs text-[#058fd3] font-semibold"
                  >
                    + Buat Baru
                  </button>
                )}
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">Judul Berita</label>
                <input
                  type="text"
                  required
                  value={postTitle}
                  onChange={(e) => setPostTitle(e.target.value)}
                  className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm"
                  placeholder="Judul berita atau pengumuman..."
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">Kategori</label>
                  <select
                    value={postCategory}
                    onChange={(e) => setPostCategory(e.target.value)}
                    className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm"
                  >
                    <option value="Berita">Berita</option>
                    <option value="Pengumuman">Pengumuman</option>
                    <option value="Kurikulum">Kurikulum</option>
                    <option value="Kesiswaan">Kesiswaan</option>
                    <option value="Prestasi">Prestasi</option>
                    <option value="PRISMA">PRISMA</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">Status</label>
                  <select
                    value={postStatus}
                    onChange={(e) => setPostStatus(e.target.value as 'published' | 'draft')}
                    className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm"
                  >
                    <option value="published">Published</option>
                    <option value="draft">Draft</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">Gambar Cover</label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={postCover}
                    onChange={(e) => setPostCover(e.target.value)}
                    className="flex-1 border border-slate-300 rounded-lg px-3 py-2 text-xs"
                  />
                  <label className="cursor-pointer inline-flex items-center gap-1 bg-slate-100 hover:bg-slate-200 px-3 py-2 rounded-lg text-xs font-semibold border border-slate-300">
                    <Upload className="w-3.5 h-3.5" />
                    <span>Upload</span>
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={(e) => {
                        const f = e.target.files?.[0];
                        if (f) handleUpload(f, setPostCover);
                      }}
                    />
                  </label>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Konten Berita (mendukung teks / HTML)
                </label>
                <textarea
                  required
                  rows={8}
                  value={postContent}
                  onChange={(e) => setPostContent(e.target.value)}
                  className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm font-mono"
                  placeholder="<p>Tulis isi berita di sini...</p>"
                />
              </div>

              <button
                type="submit"
                disabled={savingPost}
                className="w-full py-2.5 rounded-lg bg-[#058fd3] hover:bg-[#16163f] text-white font-semibold text-sm inline-flex items-center justify-center gap-2 transition-colors disabled:opacity-60"
              >
                <Plus className="w-4 h-4" />
                <span>{savingPost ? 'Menyimpan...' : editingPostId ? 'Perbarui Berita' : 'Terbitkan Berita'}</span>
              </button>
            </form>

            <div className="lg:col-span-7 bg-white rounded-xl border border-slate-200 p-6 shadow-sm space-y-4">
              <h2 className="font-bold text-lg text-[#16163f]">Daftar Berita ({posts.length})</h2>
              <div className="divide-y divide-slate-100 max-h-[75vh] overflow-y-auto">
                {posts.map((p) => (
                  <div key={p.id} className="py-3 flex items-center justify-between gap-4">
                    <div className="flex items-center gap-3 min-w-0">
                      <img
                        src={p.coverImage}
                        alt={p.title}
                        className="w-16 h-12 rounded-lg object-cover bg-slate-100 shrink-0"
                      />
                      <div className="min-w-0">
                        <div className="font-semibold text-sm text-[#16163f] truncate">{p.title}</div>
                        <div className="text-xs text-slate-500 flex items-center gap-2">
                          <span className="text-[#058fd3] font-medium">{p.category}</span>
                          <span>•</span>
                          <span>{p.status}</span>
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => startEditPost(p)}
                        className="p-2 rounded-lg text-slate-600 hover:bg-slate-100 hover:text-[#058fd3]"
                        title="Edit"
                      >
                        <Edit3 className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => deletePost(p.id)}
                        className="p-2 rounded-lg text-slate-600 hover:bg-red-50 hover:text-red-600"
                        title="Hapus"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* TAB 2: GALLERY */}
        {tab === 'gallery' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <form
              onSubmit={addGallery}
              className="lg:col-span-4 bg-white rounded-xl border border-slate-200 p-6 shadow-sm space-y-4 h-fit"
            >
              <h2 className="font-bold text-lg text-[#16163f]">Tambah Foto Galeri</h2>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">Album</label>
                <select
                  value={galAlbum}
                  onChange={(e) => setGalAlbum(e.target.value)}
                  className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm"
                >
                  <option value="TGM">TGM</option>
                  <option value="SISPALA">SISPALA</option>
                  <option value="Kegiatan Sekolah">Kegiatan Sekolah</option>
                  <option value="Prestasi">Prestasi</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">Judul / Keterangan</label>
                <input
                  type="text"
                  required
                  value={galTitle}
                  onChange={(e) => setGalTitle(e.target.value)}
                  className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm"
                  placeholder="Contoh: Upacara Bendera..."
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">URL Gambar</label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    required
                    value={galUrl}
                    onChange={(e) => setGalUrl(e.target.value)}
                    className="flex-1 border border-slate-300 rounded-lg px-3 py-2 text-xs"
                    placeholder="/uploads/..."
                  />
                  <label className="cursor-pointer inline-flex items-center gap-1 bg-slate-100 hover:bg-slate-200 px-3 py-2 rounded-lg text-xs font-semibold border border-slate-300">
                    <Upload className="w-3.5 h-3.5" />
                    <span>Upload</span>
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={(e) => {
                        const f = e.target.files?.[0];
                        if (f) handleUpload(f, setGalUrl);
                      }}
                    />
                  </label>
                </div>
              </div>
              <button
                type="submit"
                disabled={savingGal}
                className="w-full py-2.5 rounded-lg bg-[#058fd3] hover:bg-[#16163f] text-white font-semibold text-sm"
              >
                {savingGal ? 'Menyimpan...' : 'Tambah ke Galeri'}
              </button>
            </form>

            <div className="lg:col-span-8 bg-white rounded-xl border border-slate-200 p-6 shadow-sm">
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
                {galleries.map((g) => (
                  <div key={g.id} className="border border-slate-200 rounded-xl overflow-hidden bg-slate-50">
                    <img src={g.imageUrl} alt={g.title} className="w-full h-36 object-cover" />
                    <div className="p-3 flex items-center justify-between gap-2">
                      <div className="min-w-0">
                        <div className="text-[11px] font-bold text-[#058fd3]">{g.album}</div>
                        <div className="text-xs font-semibold text-[#16163f] truncate">{g.title}</div>
                      </div>
                      <button
                        type="button"
                        onClick={() => deleteGallery(g.id)}
                        className="p-1.5 text-slate-500 hover:text-red-600"
                        title="Hapus"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* TAB 3: SETTINGS */}
        {tab === 'settings' && (
          <form
            onSubmit={saveSettings}
            className="bg-white rounded-xl border border-slate-200 p-6 shadow-sm space-y-5 max-w-4xl"
          >
            <h2 className="font-bold text-lg text-[#16163f]">Pengaturan Beranda &amp; Identitas</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {[
                { key: 'siteName', label: 'Nama Sekolah' },
                { key: 'siteSubtitle', label: 'Subjudul / Motto' },
                { key: 'phone', label: 'Telepon' },
                { key: 'email', label: 'Email Resmi' },
                { key: 'address', label: 'Alamat' },
                { key: 'kepsekName', label: 'Nama Kepala Sekolah' },
              ].map((f) => (
                <div key={f.key}>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">{f.label}</label>
                  <input
                    type="text"
                    value={settings[f.key] || ''}
                    onChange={(e) => setSettings((s) => ({ ...s, [f.key]: e.target.value }))}
                    className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm"
                  />
                </div>
              ))}
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Banner Utama (Hero Image)</label>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={settings.heroImage || ''}
                  onChange={(e) => setSettings((s) => ({ ...s, heroImage: e.target.value }))}
                  className="flex-1 border border-slate-300 rounded-lg px-3 py-2 text-xs"
                />
                <label className="cursor-pointer inline-flex items-center gap-1 bg-slate-100 hover:bg-slate-200 px-3 py-2 rounded-lg text-xs font-semibold border border-slate-300">
                  <Upload className="w-3.5 h-3.5" />
                  <span>Upload Banner</span>
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      if (f) handleUpload(f, (url) => setSettings((s) => ({ ...s, heroImage: url })));
                    }}
                  />
                </label>
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Teks Visi Sekolah</label>
              <textarea
                rows={2}
                value={settings.visiText || ''}
                onChange={(e) => setSettings((s) => ({ ...s, visiText: e.target.value }))}
                className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Sekapur Sirih Kepala Sekolah</label>
              <textarea
                rows={4}
                value={settings.kepsekMessage || ''}
                onChange={(e) => setSettings((s) => ({ ...s, kepsekMessage: e.target.value }))}
                className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 border-t border-slate-100">
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">Tampilkan Popup Beranda</label>
                <select
                  value={settings.popupEnabled || 'true'}
                  onChange={(e) => setSettings((s) => ({ ...s, popupEnabled: e.target.value }))}
                  className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm"
                >
                  <option value="true">Aktif (Tampilkan Majalah Malini)</option>
                  <option value="false">Nonaktif</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">Judul Popup</label>
                <input
                  type="text"
                  value={settings.popupTitle || ''}
                  onChange={(e) => setSettings((s) => ({ ...s, popupTitle: e.target.value }))}
                  className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={savingSettings}
              className="px-6 py-2.5 rounded-lg bg-[#058fd3] hover:bg-[#16163f] text-white font-semibold text-sm inline-flex items-center gap-2"
            >
              <Save className="w-4 h-4" />
              <span>{savingSettings ? 'Menyimpan...' : 'Simpan Pengaturan'}</span>
            </button>
          </form>
        )}

        {/* TAB 4: NEWSLETTER */}
        {tab === 'newsletter' && (
          <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-sm">
            <h2 className="font-bold text-lg text-[#16163f] mb-4">Daftar Email Newsletter ({subscribers.length})</h2>
            {subscribers.length === 0 ? (
              <p className="text-sm text-slate-500">Belum ada pendaftar newsletter.</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm text-left border-collapse">
                  <thead>
                    <tr className="border-b border-slate-200 text-slate-500">
                      <th className="py-2 pr-4">Email</th>
                      <th className="py-2 pr-4">Nama</th>
                      <th className="py-2 pr-4">Pesan</th>
                      <th className="py-2">Tanggal</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {subscribers.map((s) => (
                      <tr key={s.id}>
                        <td className="py-2.5 pr-4 font-medium text-[#16163f]">{s.email}</td>
                        <td className="py-2.5 pr-4">{s.name || '-'}</td>
                        <td className="py-2.5 pr-4">{s.message || '-'}</td>
                        <td className="py-2.5 text-xs text-slate-500">
                          {new Date(s.createdAt).toLocaleString('id-ID')}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
