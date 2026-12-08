'use client';

import React, { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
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
  ArrowUpRight,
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
  const pathname = usePathname() || '/';
  const headerRef = useRef<HTMLElement>(null);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [openMobileSub, setOpenMobileSub] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const el = headerRef.current;
    if (!el) return;
    const updateHeight = () => {
      document.documentElement.style.setProperty('--site-header-h', `${el.offsetHeight}px`);
    };
    updateHeight();
    const ro = new ResizeObserver(updateHeight);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 12);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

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

  const rawLogo = settings.logoUrl?.trim();
  const logoSrc =
    !rawLogo || rawLogo.includes('Picture1-2.png')
      ? '/images/logo-dosman.webp?v=2'
      : rawLogo;

  const isHrefActive = (href: string) => {
    if (!href || isExternalUrl(href)) return false;
    if (href === '/') return pathname === '/';
    return pathname === href || pathname.startsWith(`${href}/`);
  };

  const isItemActive = (item: MenuItemDTO & { children: MenuItemDTO[] }) =>
    isHrefActive(item.href) || item.children?.some((sub) => isHrefActive(sub.href));

  return (
    <header ref={headerRef} className="sticky top-0 z-40 w-full">
      {/* Topbar Brand Night */}
      <div className="bg-brand-night text-white text-xs border-b border-white/10">
        <div className="max-w-7xl mx-auto px-4 py-1.5 flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-x-5 gap-y-1">
            <a
              href={`tel:${(settings.phone || '(0361) 943034').replace(/[^0-9+]/g, '')}`}
              className="inline-flex items-center gap-1.5 text-slate-200 hover:text-brand-gold-light transition-colors"
            >
              <Phone className="w-3.5 h-3.5 text-brand-gold" />
              <span>{settings.phone || '(0361) 943034'}</span>
            </a>
            <a
              href={`mailto:${settings.email || 'sman1.gianyar1963@gmail.com'}`}
              className="inline-flex items-center gap-1.5 text-slate-200 hover:text-brand-gold-light transition-colors"
            >
              <Mail className="w-3.5 h-3.5 text-brand-gold" />
              <span>{settings.email || 'sman1.gianyar1963@gmail.com'}</span>
            </a>
            <span className="hidden md:inline-flex items-center gap-1.5 text-slate-300">
              <MapPin className="w-3.5 h-3.5 text-brand-gold" />
              <span>{settings.address || 'Jl. Ratna Tegal Tugu, Gianyar, Bali'}</span>
            </span>
          </div>

          <div className="flex items-center gap-2 ml-auto">
            <form
              onSubmit={handleSearch}
              className="hidden sm:flex items-center bg-white/10 hover:bg-white/15 focus-within:bg-white/15 rounded-full px-3.5 py-1 border border-white/15 focus-within:border-brand-gold/70 focus-within:ring-2 focus-within:ring-brand-gold/20 transition-all"
            >
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Cari berita..."
                className="bg-transparent text-white placeholder-slate-300 text-xs focus:outline-none w-32 lg:w-44"
              />
              <button
                type="submit"
                aria-label="Cari"
                className="text-slate-200 hover:text-brand-gold transition-colors"
              >
                <Search className="w-3.5 h-3.5" />
              </button>
            </form>

            <Link
              href="/halaman/media-sosial"
              title="Media Sosial"
              className="p-1.5 rounded-full text-slate-200 hover:bg-white/10 hover:text-brand-gold transition-colors"
            >
              <Share2 className="w-3.5 h-3.5" />
            </Link>
            <Link
              href="/halaman/kontak"
              title="Kontak Sekolah"
              className="p-1.5 rounded-full text-slate-200 hover:bg-white/10 hover:text-brand-gold transition-colors"
            >
              <Globe className="w-3.5 h-3.5" />
            </Link>
            <Link
              href="/admin"
              title="Portal Admin CMS"
              className="inline-flex items-center gap-1.5 rounded-full bg-brand-gold/15 text-brand-gold-light border border-brand-gold/30 hover:bg-brand-gold hover:text-brand-ink px-3 py-1 text-[11px] font-semibold transition-all"
            >
              <ShieldCheck className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Admin</span>
            </Link>
          </div>
        </div>
      </div>

      {/* Main Glass Navbar */}
      <nav
        className={`transition-all duration-200 border-b ${
          scrolled
            ? 'bg-white/90 backdrop-blur-xl border-brand-blue/15 shadow-[0_8px_30px_rgba(6,26,46,0.08)]'
            : 'bg-white/95 backdrop-blur-md border-slate-200/80 shadow-sm'
        }`}
      >
        <div className="max-w-7xl mx-auto px-4 h-[74px] flex items-center justify-between gap-4">
          {/* Logo */}
          <Link href="/" className="flex items-center gap-3 shrink-0 group">
            <img
              src={logoSrc}
              alt="Logo SMA Negeri 1 Gianyar"
              width={44}
              height={44}
              className="h-11 w-11 object-contain drop-shadow-[0_2px_6px_rgba(1,95,145,0.16)] group-hover:scale-105 transition-transform duration-200"
            />
            <div className="hidden sm:block leading-tight">
              <div className="font-display font-bold text-brand-night text-sm xl:text-[15px] tracking-tight group-hover:text-brand-blue transition-colors">
                {settings.siteName || 'SMA Negeri 1 Gianyar'}
              </div>
              <div className="text-[10.5px] font-semibold text-brand-gold-dark tracking-[0.14em] uppercase">
                {settings.siteSubtitle || 'Widya Wahana Bhakti'}
              </div>
            </div>
          </Link>

          {/* Desktop Nav */}
          <div className="hidden lg:flex items-center gap-0.5 xl:gap-1">
            {displayMenus.map((item) => {
              const hasChildren = item.children && item.children.length > 0;
              const active = isItemActive(item);
              const linkClass = `relative inline-flex items-center gap-1 whitespace-nowrap px-2.5 xl:px-3 py-2 text-[13px] xl:text-sm font-semibold rounded-lg transition-colors after:absolute after:left-2.5 after:right-2.5 after:bottom-1 after:h-[2px] after:rounded-full after:transition-all after:duration-200 ${
                active
                  ? 'text-brand-blue after:bg-gradient-to-r after:from-brand-blue after:to-brand-gold after:scale-x-100'
                  : 'text-brand-night hover:text-brand-blue after:bg-brand-blue/70 after:scale-x-0 group-hover:after:scale-x-100'
              }`;

              return (
                <div key={item.id} className="relative group">
                  {isExternalUrl(item.href) ? (
                    <a
                      href={item.href}
                      target="_blank"
                      rel="noopener noreferrer"
                      className={linkClass}
                    >
                      <span>{item.label}</span>
                      {hasChildren && (
                        <ChevronDown className="w-3.5 h-3.5 opacity-70 shrink-0 transition-transform duration-200 group-hover:rotate-180" />
                      )}
                    </a>
                  ) : (
                    <Link href={item.href} className={linkClass}>
                      <span>{item.label}</span>
                      {hasChildren && (
                        <ChevronDown className="w-3.5 h-3.5 opacity-70 shrink-0 transition-transform duration-200 group-hover:rotate-180" />
                      )}
                    </Link>
                  )}

                  {hasChildren && (
                    <div className="invisible opacity-0 translate-y-1.5 group-hover:visible group-hover:opacity-100 group-hover:translate-y-0 group-focus-within:visible group-focus-within:opacity-100 group-focus-within:translate-y-0 transition-all duration-200 absolute left-0 top-full pt-2 z-50">
                      <div className="w-64 max-h-[70vh] overflow-y-auto rounded-2xl bg-white/95 backdrop-blur-xl text-brand-night shadow-[0_18px_45px_rgba(6,26,46,0.14)] ring-1 ring-slate-200/90 border-t-2 border-t-brand-blue p-1.5">
                        {item.children.map((sub) => {
                          const subActive = isHrefActive(sub.href);
                          const subClass = `flex items-center justify-between gap-2 rounded-xl px-3.5 py-2.5 text-[13.5px] transition-colors ${
                            subActive
                              ? 'bg-brand-blue/10 text-brand-blue-dark font-semibold'
                              : 'font-medium text-slate-700 hover:text-brand-blue-dark hover:bg-brand-blue/[0.07]'
                          }`;

                          return isExternalUrl(sub.href) ? (
                            <a
                              key={sub.id}
                              href={sub.href}
                              target="_blank"
                              rel="noopener noreferrer"
                              className={subClass}
                            >
                              <span>{sub.label}</span>
                              <ArrowUpRight className="w-3.5 h-3.5 opacity-50 shrink-0" />
                            </a>
                          ) : (
                            <Link key={sub.id} href={sub.href} className={subClass}>
                              <span>{sub.label}</span>
                            </Link>
                          );
                        })}
                      </div>
                    </div>
                  )}
                </div>
              );
            })}

            <Link
              href="/berita"
              className="ml-2 shrink-0 whitespace-nowrap px-5 py-2 rounded-full bg-gradient-to-r from-brand-blue-dark via-brand-blue to-brand-blue-light text-white text-[13px] xl:text-sm font-semibold shadow-[0_6px_18px_rgba(1,146,220,0.25)] hover:shadow-[0_8px_22px_rgba(1,146,220,0.38)] hover:-translate-y-0.5 transition-all"
            >
              Warta Dosman
            </Link>
          </div>

          {/* Mobile Menu Toggle */}
          <button
            type="button"
            onClick={() => setMobileOpen(!mobileOpen)}
            aria-label="Toggle Menu"
            className="lg:hidden p-2 rounded-xl border border-slate-200/80 text-brand-night hover:bg-brand-blue/5 hover:border-brand-blue/30 transition-colors"
          >
            {mobileOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
          </button>
        </div>

        {/* Mobile Drawer */}
        {mobileOpen && (
          <div className="lg:hidden bg-white/98 backdrop-blur-xl border-t border-slate-200/80 max-h-[82vh] overflow-y-auto px-4 py-4 space-y-2 shadow-2xl">
            <form onSubmit={handleSearch} className="flex items-center gap-2 mb-3">
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Cari berita atau pengumuman..."
                className="flex-1 rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm text-slate-800 focus:outline-none focus:border-brand-blue focus:ring-2 focus:ring-brand-blue/15"
              />
              <button
                type="submit"
                className="px-4 py-2.5 rounded-xl bg-gradient-to-r from-brand-blue-dark to-brand-blue text-white text-sm font-semibold shadow-sm"
              >
                Cari
              </button>
            </form>

            {displayMenus.map((item) => {
              const hasChildren = item.children && item.children.length > 0;
              const isOpen = openMobileSub === item.id;
              const active = isItemActive(item);
              return (
                <div key={item.id} className="border-b border-slate-100 pb-1">
                  <div
                    className={`flex items-center justify-between rounded-xl px-3 py-1 transition-colors ${
                      active ? 'bg-brand-blue/10' : 'hover:bg-slate-50'
                    }`}
                  >
                    {isExternalUrl(item.href) ? (
                      <a
                        href={item.href}
                        target="_blank"
                        rel="noopener noreferrer"
                        onClick={() => setMobileOpen(false)}
                        className="py-2 text-sm font-semibold text-brand-night flex-1"
                      >
                        {item.label}
                      </a>
                    ) : (
                      <Link
                        href={item.href}
                        onClick={() => setMobileOpen(false)}
                        className={`py-2 text-sm font-semibold flex-1 ${
                          active ? 'text-brand-blue-dark' : 'text-brand-night'
                        }`}
                      >
                        {item.label}
                      </Link>
                    )}
                    {hasChildren && (
                      <button
                        type="button"
                        onClick={() => setOpenMobileSub(isOpen ? null : item.id)}
                        aria-label={`Submenu ${item.label}`}
                        className="p-2 text-slate-500 hover:text-brand-blue"
                      >
                        <ChevronRight
                          className={`w-4 h-4 transition-transform duration-200 ${
                            isOpen ? 'rotate-90 text-brand-blue' : ''
                          }`}
                        />
                      </button>
                    )}
                  </div>
                  {hasChildren && isOpen && (
                    <div className="ml-3 pl-3 my-1.5 border-l-2 border-brand-blue/25 space-y-1">
                      {item.children.map((sub) => {
                        const subActive = isHrefActive(sub.href);
                        return isExternalUrl(sub.href) ? (
                          <a
                            key={sub.id}
                            href={sub.href}
                            target="_blank"
                            rel="noopener noreferrer"
                            onClick={() => setMobileOpen(false)}
                            className="flex items-center justify-between py-2 px-2.5 rounded-lg text-xs font-medium text-slate-700 hover:text-brand-blue-dark hover:bg-brand-blue/5"
                          >
                            <span>{sub.label}</span>
                            <ArrowUpRight className="w-3.5 h-3.5 opacity-50 shrink-0" />
                          </a>
                        ) : (
                          <Link
                            key={sub.id}
                            href={sub.href}
                            onClick={() => setMobileOpen(false)}
                            className={`block py-2 px-2.5 rounded-lg text-xs transition-colors ${
                              subActive
                                ? 'bg-brand-blue/10 text-brand-blue-dark font-semibold'
                                : 'font-medium text-slate-700 hover:text-brand-blue-dark hover:bg-brand-blue/5'
                            }`}
                          >
                            {sub.label}
                          </Link>
                        );
                      })}
                    </div>
                  )}
                </div>
              );
            })}

            <div className="pt-3 flex gap-2">
              <Link
                href="/berita"
                onClick={() => setMobileOpen(false)}
                className="flex-1 text-center py-2.5 rounded-xl bg-gradient-to-r from-brand-blue-dark to-brand-blue text-white text-sm font-semibold shadow-sm"
              >
                Warta Dosman
              </Link>
              <Link
                href="/admin"
                onClick={() => setMobileOpen(false)}
                className="px-4 py-2.5 rounded-xl bg-brand-night text-white text-sm font-semibold"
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
