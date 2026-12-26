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
  Megaphone,
} from 'lucide-react';
import type { MenuItemDTO, SiteSettingsMap } from '@/lib/data';
import SchoolSocialLinks, { SCHOOL_MAPS_URL } from '@/components/SchoolSocialLinks';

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
  const utilityRef = useRef<HTMLDivElement>(null);
  const sentinelRef = useRef<HTMLDivElement>(null);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [openMobileSub, setOpenMobileSub] = useState<string | null>(null);
  const [openDesktopId, setOpenDesktopId] = useState<string | null>(null);
  const [hoverDesktopId, setHoverDesktopId] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const headerEl = headerRef.current;
    const utilityEl = utilityRef.current;
    if (!headerEl) return;
    const updateHeights = () => {
      const navH = headerEl.offsetHeight;
      const utilH = utilityEl?.offsetHeight || 0;
      document.documentElement.style.setProperty('--site-header-h', `${navH}px`);
      document.documentElement.style.setProperty('--site-header-initial-h', `${utilH + navH}px`);
    };
    updateHeights();
    const ro = new ResizeObserver(updateHeights);
    ro.observe(headerEl);
    if (utilityEl) ro.observe(utilityEl);
    return () => ro.disconnect();
  }, []);

  useEffect(() => {
    const sentinel = sentinelRef.current;
    if (sentinel && typeof IntersectionObserver !== 'undefined') {
      const observer = new IntersectionObserver(
        ([entry]) => {
          setScrolled(!entry.isIntersecting);
        },
        { threshold: 0 }
      );
      observer.observe(sentinel);
      return () => observer.disconnect();
    }
    const onScroll = () => setScrolled(window.scrollY > 36);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  // Tutup dropdown/drawer otomatis saat berpindah halaman, klik luar header, atau tekan Escape
  useEffect(() => {
    setOpenDesktopId(null);
    setHoverDesktopId(null);
    setMobileOpen(false);
    setOpenMobileSub(null);
  }, [pathname]);

  useEffect(() => {
    const handlePointerDown = (e: MouseEvent) => {
      if (headerRef.current && !headerRef.current.contains(e.target as Node)) {
        setOpenDesktopId(null);
        setHoverDesktopId(null);
      }
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setOpenDesktopId(null);
        setHoverDesktopId(null);
        setMobileOpen(false);
      }
    };
    document.addEventListener('mousedown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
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
    !rawLogo || rawLogo.includes('Picture1-2.png') || rawLogo.includes('logo-dosman.webp')
      ? '/images/logo-dosman.webp?v=3'
      : rawLogo;

  const isHrefActive = (href: string) => {
    if (!href || href === '#' || isExternalUrl(href)) return false;
    if (href === '/') return pathname === '/';
    return pathname === href || pathname.startsWith(`${href}/`);
  };

  const isItemActive = (item: MenuItemDTO & { children: MenuItemDTO[] }) =>
    isHrefActive(item.href) || item.children?.some((sub) => isHrefActive(sub.href));

  const showAnnouncement =
    settings.announcementActive === '1' && Boolean(settings.announcementText?.trim());
  const announcementTone = settings.announcementTone || 'gold';
  const announcementStyle =
    announcementTone === 'blue'
      ? 'bg-gradient-to-r from-[#015F91] via-[#058fd3] to-[#015F91] text-white'
      : announcementTone === 'emerald'
        ? 'bg-gradient-to-r from-emerald-800 via-emerald-700 to-emerald-800 text-white'
        : 'bg-gradient-to-r from-amber-50 via-[#FFF8E1] to-amber-50 text-[#16163f] border-b border-amber-200/80';
  const announcementHref = (settings.announcementUrl || '').trim();

  return (
    <>
      {/* Blok Utilitas Non-Sticky: ikut tergulir hilang saat halaman digulir */}
      <div ref={utilityRef} className="w-full">
        {/* Pita Pengumuman Cepat (Opsional ON/OFF dari Admin) */}
        {showAnnouncement && (
          <div className={`text-xs ${announcementStyle}`}>
            <div className="max-w-7xl mx-auto px-4 py-1.5 flex items-center justify-center gap-2 text-center">
              <Megaphone className="w-3.5 h-3.5 shrink-0 opacity-90" />
              <span className="font-semibold leading-snug">
                {settings.announcementText}
              </span>
              {announcementHref &&
                (isExternalUrl(announcementHref) ? (
                  <a
                    href={announcementHref}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-0.5 underline underline-offset-2 font-bold shrink-0 hover:opacity-80"
                  >
                    <span>Selengkapnya</span>
                    <ArrowUpRight className="w-3 h-3" />
                  </a>
                ) : (
                  <Link
                    href={announcementHref}
                    className="inline-flex items-center gap-0.5 underline underline-offset-2 font-bold shrink-0 hover:opacity-80"
                  >
                    <span>Selengkapnya →</span>
                  </Link>
                ))}
            </div>
          </div>
        )}

        {/* Topbar Brand Night */}
        <div className="bg-brand-night text-white text-xs border-b border-white/10">
          <div className="max-w-7xl mx-auto px-3 sm:px-4 py-1.5 flex items-center justify-between gap-2">
            <div className="flex items-center gap-x-2 sm:gap-x-5 min-w-0">
              <a
                href={`tel:${(settings.phone || '(0361) 943034').replace(/[^0-9+]/g, '')}`}
                className="inline-flex items-center gap-1.5 text-xs text-slate-200 hover:text-brand-gold-light transition-colors whitespace-nowrap"
              >
                <Phone className="w-3.5 h-3.5 text-brand-gold shrink-0" />
                <span>{settings.phone || '(0361) 943034'}</span>
              </a>
              <a
                href={`mailto:${settings.email || 'sman1.gianyar1963@gmail.com'}`}
                className="hidden sm:inline-flex items-center gap-1.5 text-slate-200 hover:text-brand-gold-light transition-colors truncate"
              >
                <Mail className="w-3.5 h-3.5 text-brand-gold shrink-0" />
                <span>{settings.email || 'sman1.gianyar1963@gmail.com'}</span>
              </a>
              <a
                href={SCHOOL_MAPS_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="hidden md:inline-flex items-center gap-1.5 text-slate-200 hover:text-brand-gold-light transition-colors"
                title="Buka Lokasi di Google Maps"
              >
                <MapPin className="w-3.5 h-3.5 text-brand-gold shrink-0" />
                <span>{settings.address || 'Jl. Ratna Tegal Tugu, Gianyar, Bali'}</span>
              </a>
            </div>

            <div className="flex items-center gap-1 sm:gap-2 shrink-0">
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

              <SchoolSocialLinks variant="dark" includeMaps={false} />
              <Link
                href="/login"
                title="Portal Pengelola & Kontributor"
                className="inline-flex items-center gap-1 rounded-full bg-brand-gold/15 text-brand-gold-light border border-brand-gold/30 hover:bg-brand-gold hover:text-brand-ink px-2 sm:px-3 py-1 text-xs font-semibold transition-all shrink-0"
              >
                <ShieldCheck className="w-3.5 h-3.5 shrink-0" />
                <span className="hidden sm:inline">Portal</span>
              </Link>
            </div>
          </div>
        </div>
      </div>

      {/* Sentinel untuk deteksi stuck header */}
      <div ref={sentinelRef} aria-hidden="true" className="h-px w-full -mb-px pointer-events-none" />

      {/* Main Glass Navbar (Satu-satunya baris yang sticky) */}
      <header ref={headerRef} className="sticky top-0 z-40 w-full">
        <nav
          aria-label="Navigasi utama"
          className={`transition-all duration-200 border-b ${
            scrolled
              ? 'bg-white/95 backdrop-blur-xl border-brand-blue/15 shadow-[0_8px_28px_rgba(6,26,46,0.10)]'
              : 'bg-white/95 backdrop-blur-md border-slate-200/80 shadow-sm'
          }`}
        >
          <div
            className={`max-w-7xl mx-auto px-3 sm:px-4 flex items-center justify-between gap-3 sm:gap-4 transition-all duration-200 ${
              scrolled ? 'h-14 sm:h-[62px]' : 'h-16 sm:h-[76px]'
            }`}
          >
            {/* Logo */}
            <Link href="/" className="flex items-center gap-2.5 sm:gap-3 min-w-0 group">
              <img
                src={logoSrc}
                alt="Logo SMA Negeri 1 Gianyar"
                width={52}
                height={52}
                className={`shrink-0 object-contain drop-shadow-[0_2px_6px_rgba(1,95,145,0.14)] group-hover:scale-105 transition-all duration-200 ${
                  scrolled ? 'h-9 w-9 sm:h-10 sm:w-10' : 'h-10 w-10 sm:h-12 sm:w-12'
                }`}
              />
              <div className="min-w-0 leading-tight">
                <div
                  className={`font-display font-extrabold text-brand-night tracking-tight truncate group-hover:text-brand-blue transition-all ${
                    scrolled
                      ? 'text-[14px] sm:text-[15px] lg:text-[16px] xl:text-[18px]'
                      : 'text-[15px] sm:text-base lg:text-[18px] xl:text-[20px]'
                  }`}
                >
                  {settings.siteName || 'SMA Negeri 1 Gianyar'}
                </div>
                <div
                  className={`text-xs font-bold text-brand-gold-text tracking-[0.12em] sm:tracking-[0.15em] uppercase truncate transition-all ${
                    scrolled ? 'mt-0 hidden sm:block' : 'mt-0.5'
                  }`}
                >
                  {settings.siteSubtitle || 'Widya Wahana Bhakti'}
                </div>
              </div>
            </Link>

          {/* Desktop Nav */}
          <div className="hidden lg:flex items-center gap-0.5 xl:gap-1">
            {displayMenus.map((item, idx) => {
              const hasChildren = Boolean(item.children && item.children.length > 0);
              const alignRight = idx >= displayMenus.length - 2;
              const isDropdownOpen =
                hasChildren && (openDesktopId === item.id || hoverDesktopId === item.id);
              const active = isItemActive(item);
              const closeDesktopMenu = () => {
                setOpenDesktopId(null);
                setHoverDesktopId(null);
              };

              const linkClass = `relative inline-flex items-center gap-1 whitespace-nowrap px-2.5 xl:px-3 py-2 text-[13px] xl:text-sm font-semibold rounded-lg transition-colors after:absolute after:left-2.5 after:right-2.5 after:bottom-1 after:h-[2px] after:rounded-full after:transition-all after:duration-200 ${
                active || isDropdownOpen
                  ? 'text-brand-blue after:bg-gradient-to-r after:from-brand-blue after:to-brand-gold after:scale-x-100'
                  : 'text-brand-night hover:text-brand-blue after:bg-brand-blue/70 after:scale-x-0 hover:after:scale-x-100'
              }`;

              const directHref =
                item.label.trim().toLowerCase() === 'beranda' ? '/' : item.href;

              return (
                <div
                  key={item.id}
                  className="relative"
                  onMouseEnter={() => {
                    if (hasChildren) setHoverDesktopId(item.id);
                  }}
                  onMouseLeave={() => {
                    if (hasChildren) {
                      setHoverDesktopId((cur) => (cur === item.id ? null : cur));
                    }
                  }}
                >
                  {hasChildren ? (
                    <button
                      type="button"
                      aria-expanded={isDropdownOpen}
                      aria-haspopup="menu"
                      onClick={() => {
                        if (openDesktopId === item.id) {
                          setOpenDesktopId(null);
                          setHoverDesktopId(null);
                        } else {
                          setOpenDesktopId(item.id);
                        }
                      }}
                      className={linkClass}
                    >
                      <span>{item.label}</span>
                      <ChevronDown
                        className={`w-3.5 h-3.5 opacity-70 shrink-0 transition-transform duration-200 ${
                          isDropdownOpen ? 'rotate-180' : ''
                        }`}
                      />
                    </button>
                  ) : isExternalUrl(directHref) ? (
                    <a
                      href={directHref}
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={closeDesktopMenu}
                      className={linkClass}
                    >
                      <span>{item.label}</span>
                    </a>
                  ) : (
                    <Link
                      href={directHref || '/'}
                      onClick={closeDesktopMenu}
                      className={linkClass}
                    >
                      <span>{item.label}</span>
                    </Link>
                  )}

                  {hasChildren && (
                    <div
                      className={`transition-all duration-200 absolute ${
                        alignRight ? 'right-0' : 'left-0'
                      } top-full pt-2 z-50 ${
                        isDropdownOpen
                          ? 'block opacity-100 translate-y-0'
                          : 'hidden opacity-0 translate-y-1.5 pointer-events-none'
                      }`}
                    >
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
                              onClick={closeDesktopMenu}
                              className={subClass}
                            >
                              <span>{sub.label}</span>
                              <ArrowUpRight className="w-3.5 h-3.5 opacity-50 shrink-0" />
                            </a>
                          ) : (
                            <Link
                              key={sub.id}
                              href={sub.href}
                              onClick={closeDesktopMenu}
                              className={subClass}
                            >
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
              const hasChildren = Boolean(item.children && item.children.length > 0);
              const isOpen = openMobileSub === item.id;
              const active = isItemActive(item);
              const directHref =
                item.label.trim().toLowerCase() === 'beranda' ? '/' : item.href;

              return (
                <div key={item.id} className="border-b border-slate-100 pb-1">
                  {hasChildren ? (
                    <button
                      type="button"
                      aria-expanded={isOpen}
                      onClick={() => setOpenMobileSub(isOpen ? null : item.id)}
                      className={`w-full flex items-center justify-between rounded-xl px-3 py-2.5 text-left transition-colors ${
                        active || isOpen ? 'bg-brand-blue/10' : 'hover:bg-slate-50'
                      }`}
                    >
                      <span
                        className={`text-sm font-semibold ${
                          active || isOpen ? 'text-brand-blue-dark' : 'text-brand-night'
                        }`}
                      >
                        {item.label}
                      </span>
                      <ChevronRight
                        className={`w-4 h-4 text-slate-500 transition-transform duration-200 ${
                          isOpen ? 'rotate-90 text-brand-blue' : ''
                        }`}
                      />
                    </button>
                  ) : (
                    <div
                      className={`flex items-center justify-between rounded-xl px-3 py-1 transition-colors ${
                        active ? 'bg-brand-blue/10' : 'hover:bg-slate-50'
                      }`}
                    >
                      {isExternalUrl(directHref) ? (
                        <a
                          href={directHref}
                          target="_blank"
                          rel="noopener noreferrer"
                          onClick={() => setMobileOpen(false)}
                          className="py-2 text-sm font-semibold text-brand-night flex-1"
                        >
                          {item.label}
                        </a>
                      ) : (
                        <Link
                          href={directHref || '/'}
                          onClick={() => setMobileOpen(false)}
                          className={`py-2 text-sm font-semibold flex-1 ${
                            active ? 'text-brand-blue-dark' : 'text-brand-night'
                          }`}
                        >
                          {item.label}
                        </Link>
                      )}
                    </div>
                  )}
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
                href="/login"
                onClick={() => setMobileOpen(false)}
                className="flex-1 text-center px-4 py-2.5 rounded-xl bg-brand-night text-white text-sm font-semibold"
              >
                Portal Login CMS
              </Link>
            </div>
          </div>
        )}
        </nav>
      </header>
    </>
  );
}
