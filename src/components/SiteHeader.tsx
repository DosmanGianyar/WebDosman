'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  Phone,
  Mail,
  MapPin,
  Search,
  Menu,
  X,
  ChevronDown,
  ChevronRight,
  Globe,
  Share2,
  ShieldCheck,
} from 'lucide-react';
import type { MenuItemDTO, SiteSettingsMap } from '@/lib/data';

interface SiteHeaderProps {
  settings: SiteSettingsMap;
  menus: Array<MenuItemDTO & { children: MenuItemDTO[] }>;
}

function isExternalUrl(href: string) {
  return href.startsWith('http://') || href.startsWith('https://');
}

export default function SiteHeader({ settings, menus }: SiteHeaderProps) {
  const router = useRouter();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [openMobileSub, setOpenMobileSub] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const q = searchQuery.trim();
    router.push(q ? `/berita?q=${encodeURIComponent(q)}` : '/berita');
    setMobileOpen(false);
  };

  const displayMenus =
    menus.length > 0
      ? menus
      : [
          { id: '1', parent: '0', label: 'Beranda', href: '/', order: 1, children: [] },
          { id: '2', parent: '0', label: 'Berita', href: '/berita', order: 2, children: [] },
        ];

  return (
    <header className="sticky top-0 z-40 w-full shadow-sm">
      {/* Topbar #16163f */}
      <div className="bg-[#16163f] text-white text-xs sm:text-[13px] border-b border-white/10">
        <div className="max-w-7xl mx-auto px-4 py-2 flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-x-5 gap-y-1">
            <a
              href={`tel:${(settings.phone || '(0361) 943034').replace(/[^0-9+]/g, '')}`}
              className="inline-flex items-center gap-1.5 hover:text-[#d3b574] transition-colors"
            >
              <Phone className="w-3.5 h-3.5 text-[#d3b574]" />
              <span>{settings.phone || '(0361) 943034'}</span>
            </a>
            <a
              href={`mailto:${settings.email || 'sman1.gianyar1963@gmail.com'}`}
              className="inline-flex items-center gap-1.5 hover:text-[#d3b574] transition-colors"
            >
              <Mail className="w-3.5 h-3.5 text-[#d3b574]" />
              <span>{settings.email || 'sman1.gianyar1963@gmail.com'}</span>
            </a>
            <span className="hidden md:inline-flex items-center gap-1.5 text-slate-200">
              <MapPin className="w-3.5 h-3.5 text-[#d3b574]" />
              <span>{settings.address || 'Jl. Ratna Tegal Tugu, Gianyar, Bali'}</span>
            </span>
          </div>

          <div className="flex items-center gap-3 ml-auto">
            <form onSubmit={handleSearch} className="hidden sm:flex items-center bg-white/10 rounded-full px-3 py-1 border border-white/15 focus-within:border-[#d3b574]">
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Cari berita..."
                className="bg-transparent text-white placeholder-slate-300 text-xs focus:outline-none w-32 lg:w-44"
              />
              <button type="submit" aria-label="Cari" className="text-slate-200 hover:text-[#d3b574]">
                <Search className="w-3.5 h-3.5" />
              </button>
            </form>

            <Link
              href="/halaman/media-sosial"
              title="Media Sosial"
              className="p-1 rounded hover:text-[#d3b574] transition-colors"
            >
              <Share2 className="w-3.5 h-3.5" />
            </Link>
            <Link
              href="/halaman/kontak"
              title="Kontak Sekolah"
              className="p-1 rounded hover:text-[#d3b574] transition-colors"
            >
              <Globe className="w-3.5 h-3.5" />
            </Link>
            <Link
              href="/admin"
              title="Portal Admin CMS"
              className="inline-flex items-center gap-1 bg-white/10 hover:bg-[#d3b574] hover:text-[#16163f] px-2.5 py-1 rounded text-[11px] font-semibold transition-colors"
            >
              <ShieldCheck className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Admin</span>
            </Link>
          </div>
        </div>
      </div>

      {/* Main White Navbar */}
      <nav className="bg-white/95 backdrop-blur-md border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 h-20 flex items-center justify-between gap-4">
          {/* Logo */}
          <Link href="/" className="flex items-center gap-3 shrink-0 group">
            <img
              src={settings.logoUrl || '/uploads/2022/09/Picture1-2.png'}
              alt="Logo SMA Negeri 1 Gianyar"
              className="h-12 w-auto object-contain"
            />
            <div className="hidden sm:block lg:hidden xl:block leading-tight">
              <div className="font-bold text-[#16163f] text-sm lg:text-base group-hover:text-[#058fd3] transition-colors">
                {settings.siteName || 'SMA Negeri 1 Gianyar'}
              </div>
              <div className="text-[11px] font-medium text-[#d3b574] tracking-wide uppercase">
                {settings.siteSubtitle || 'Widya Wahana Bhakti'}
              </div>
            </div>
          </Link>

          {/* Desktop Nav */}
          <div className="hidden lg:flex items-center gap-0.5 xl:gap-1">
            {displayMenus.map((item) => {
              const hasChildren = item.children && item.children.length > 0;
              return (
                <div key={item.id} className="relative group">
                  {isExternalUrl(item.href) ? (
                    <a
                      href={item.href}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 whitespace-nowrap px-2 xl:px-3 py-2 text-[13px] xl:text-sm font-semibold text-[#16163f] hover:text-[#d3b574] transition-colors rounded-md"
                    >
                      <span>{item.label}</span>
                      {hasChildren && <ChevronDown className="w-3.5 h-3.5 opacity-70 shrink-0" />}
                    </a>
                  ) : (
                    <Link
                      href={item.href}
                      className="inline-flex items-center gap-1 whitespace-nowrap px-2 xl:px-3 py-2 text-[13px] xl:text-sm font-semibold text-[#16163f] hover:text-[#d3b574] transition-colors rounded-md"
                    >
                      <span>{item.label}</span>
                      {hasChildren && <ChevronDown className="w-3.5 h-3.5 opacity-70 shrink-0" />}
                    </Link>
                  )}

                  {hasChildren && (
                    <div className="invisible opacity-0 group-hover:visible group-hover:opacity-100 transition-all duration-150 absolute left-0 top-full pt-1 z-50">
                      <div className="w-60 max-h-[70vh] overflow-y-auto rounded-lg bg-[#0C2B33] text-white shadow-xl border border-white/10 py-2">
                        {item.children.map((sub) =>
                          isExternalUrl(sub.href) ? (
                            <a
                              key={sub.id}
                              href={sub.href}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="block px-4 py-2 text-sm text-white hover:text-[#06E0F3] hover:bg-white/5 transition-colors"
                            >
                              {sub.label}
                            </a>
                          ) : (
                            <Link
                              key={sub.id}
                              href={sub.href}
                              className="block px-4 py-2 text-sm text-white hover:text-[#06E0F3] hover:bg-white/5 transition-colors"
                            >
                              {sub.label}
                            </Link>
                          )
                        )}
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
            <Link
              href="/berita"
              className="ml-2 shrink-0 whitespace-nowrap px-4 py-2 rounded-full bg-[#058fd3] hover:bg-[#16163f] text-white text-[13px] xl:text-sm font-semibold shadow-sm transition-colors"
            >
              Warta Dosman
            </Link>
          </div>

          {/* Mobile Menu Toggle */}
          <button
            type="button"
            onClick={() => setMobileOpen(!mobileOpen)}
            aria-label="Toggle Menu"
            className="lg:hidden p-2 rounded-lg text-[#16163f] hover:bg-slate-100"
          >
            {mobileOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
          </button>
        </div>

        {/* Mobile Drawer */}
        {mobileOpen && (
          <div className="lg:hidden bg-white border-t border-slate-200 max-h-[80vh] overflow-y-auto px-4 py-4 space-y-2 shadow-lg">
            <form onSubmit={handleSearch} className="flex items-center gap-2 mb-3">
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Cari berita atau pengumuman..."
                className="flex-1 rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-800 focus:outline-none focus:border-[#058fd3]"
              />
              <button
                type="submit"
                className="px-3 py-2 rounded-lg bg-[#058fd3] text-white text-sm font-semibold"
              >
                Cari
              </button>
            </form>

            {displayMenus.map((item) => {
              const hasChildren = item.children && item.children.length > 0;
              const isOpen = openMobileSub === item.id;
              return (
                <div key={item.id} className="border-b border-slate-100 pb-1">
                  <div className="flex items-center justify-between">
                    {isExternalUrl(item.href) ? (
                      <a
                        href={item.href}
                        target="_blank"
                        rel="noopener noreferrer"
                        onClick={() => setMobileOpen(false)}
                        className="py-2 text-sm font-semibold text-[#16163f] flex-1"
                      >
                        {item.label}
                      </a>
                    ) : (
                      <Link
                        href={item.href}
                        onClick={() => setMobileOpen(false)}
                        className="py-2 text-sm font-semibold text-[#16163f] flex-1"
                      >
                        {item.label}
                      </Link>
                    )}
                    {hasChildren && (
                      <button
                        type="button"
                        onClick={() => setOpenMobileSub(isOpen ? null : item.id)}
                        className="p-2 text-slate-500"
                      >
                        <ChevronRight
                          className={`w-4 h-4 transition-transform ${isOpen ? 'rotate-90' : ''}`}
                        />
                      </button>
                    )}
                  </div>
                  {hasChildren && isOpen && (
                    <div className="pl-4 pb-2 space-y-1 bg-slate-50 rounded-lg py-2">
                      {item.children.map((sub) =>
                        isExternalUrl(sub.href) ? (
                          <a
                            key={sub.id}
                            href={sub.href}
                            target="_blank"
                            rel="noopener noreferrer"
                            onClick={() => setMobileOpen(false)}
                            className="block py-1.5 px-2 text-xs font-medium text-slate-700 hover:text-[#058fd3]"
                          >
                            {sub.label}
                          </a>
                        ) : (
                          <Link
                            key={sub.id}
                            href={sub.href}
                            onClick={() => setMobileOpen(false)}
                            className="block py-1.5 px-2 text-xs font-medium text-slate-700 hover:text-[#058fd3]"
                          >
                            {sub.label}
                          </Link>
                        )
                      )}
                    </div>
                  )}
                </div>
              );
            })}

            <div className="pt-2 flex gap-2">
              <Link
                href="/berita"
                onClick={() => setMobileOpen(false)}
                className="flex-1 text-center py-2.5 rounded-lg bg-[#058fd3] text-white text-sm font-semibold"
              >
                Warta Dosman
              </Link>
              <Link
                href="/admin"
                onClick={() => setMobileOpen(false)}
                className="px-4 py-2.5 rounded-lg bg-[#16163f] text-white text-sm font-semibold"
              >
                Admin CMS
              </Link>
            </div>
          </div>
        )}
      </nav>
    </header>
  );
}
