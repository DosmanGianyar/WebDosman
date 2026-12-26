'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import {
  ChevronLeft,
  ChevronRight,
  X,
  ZoomIn,
  Sparkles,
  BookOpen,
  Users,
  GraduationCap,
  ArrowRight,
  ArrowUpRight,
  FileCheck2,
  Library,
  Building2,
  Database,
  ClipboardCheck,
  UserPlus,
  School,
  Globe,
  Layers,
  Smartphone,
  Calculator,
  Play,
  Pause,
  Volume2,
  VolumeX,
  Music,
  Calendar,
  Camera,
  FolderOpen,
  Images,
  Vote,
  Lock,
} from 'lucide-react';
import type { AppShortcutDTO, GalleryDTO, SiteSettingsMap, StatSlide } from '@/lib/data';
import { groupGalleriesIntoFolders, type GalleryFolder } from '@/lib/galleryFolders';
import Pagination from '@/components/Pagination';
import { paginateItems } from '@/lib/pagination';

interface AppVisualMeta {
  Icon: React.ComponentType<{ className?: string }>;
  category: string;
  description: string;
  iconBoxClass: string;
  badgeClass: string;
}

const APP_VISUAL_RULES: Array<{ keywords: string[]; meta: AppVisualMeta }> = [
  {
    keywords: ['simak'],
    meta: {
      Icon: Smartphone,
      category: 'Super App • Mobile & Web',
      description: 'Presensi GPS, SIPINTER karakter, akademik, sarpras QR & portal orang tua',
      iconBoxClass: 'bg-brand-blue/10 text-brand-blue group-hover:bg-brand-blue group-hover:text-white',
      badgeClass: 'bg-brand-blue/10 text-brand-blue-dark border-brand-blue/25',
    },
  },
  {
    keywords: ['e-learning', 'moodle', 'lms'],
    meta: {
      Icon: GraduationCap,
      category: 'LMS Pembelajaran',
      description: 'Ruang kelas daring, materi ajar, & penugasan terstruktur',
      iconBoxClass: 'bg-brand-blue/10 text-brand-blue group-hover:bg-brand-blue group-hover:text-white',
      badgeClass: 'bg-sky-50 text-brand-blue-dark border-sky-200/80',
    },
  },
  {
    keywords: ['rapor'],
    meta: {
      Icon: FileCheck2,
      category: 'Penilaian Akademik',
      description: 'Pelaporan capaian hasil belajar & rapor semester digital',
      iconBoxClass: 'bg-emerald-50 text-emerald-600 group-hover:bg-emerald-600 group-hover:text-white',
      badgeClass: 'bg-emerald-50 text-emerald-700 border-emerald-200/80',
    },
  },
  {
    keywords: ['pustaka'],
    meta: {
      Icon: Library,
      category: 'Literasi Digital',
      description: 'Katalog koleksi buku & layanan perpustakaan sekolah',
      iconBoxClass: 'bg-amber-50 text-amber-600 group-hover:bg-amber-500 group-hover:text-white',
      badgeClass: 'bg-amber-50 text-amber-800 border-amber-200/80',
    },
  },
  {
    keywords: ['sarpras'],
    meta: {
      Icon: Building2,
      category: 'Manajemen Fasilitas',
      description: 'Pendataan sarana, ruangan, & fasilitas penunjang',
      iconBoxClass: 'bg-violet-50 text-violet-600 group-hover:bg-violet-600 group-hover:text-white',
      badgeClass: 'bg-violet-50 text-violet-700 border-violet-200/80',
    },
  },
  {
    keywords: ['dapodik'],
    meta: {
      Icon: Database,
      category: 'Data Pokok Pendidikan',
      description: 'Sinkronisasi data pokok pendidik & peserta didik',
      iconBoxClass: 'bg-indigo-50 text-indigo-600 group-hover:bg-indigo-600 group-hover:text-white',
      badgeClass: 'bg-indigo-50 text-indigo-700 border-indigo-200/80',
    },
  },
  {
    keywords: ['exam', 'ujian', 'tka'],
    meta: {
      Icon: ClipboardCheck,
      category: 'Asesmen & Ujian',
      description: 'Aplikasi ujian semi-offline anti-curang, scan QR peserta & live proctoring',
      iconBoxClass: 'bg-rose-50 text-brand-red group-hover:bg-brand-red group-hover:text-white',
      badgeClass: 'bg-rose-50 text-rose-700 border-rose-200/80',
    },
  },
  {
    keywords: ['e-voting', 'evoting', 'pemilihan osis', 'osis', 'mpk'],
    meta: {
      Icon: Vote,
      category: 'Demokrasi Digital',
      description: 'Pemilihan Ketua OSIS berbasis Kiosk Bilik Suara PC, integrasi DPT & Live Count real-time',
      iconBoxClass: 'bg-cyan-50 text-cyan-700 group-hover:bg-cyan-600 group-hover:text-white',
      badgeClass: 'bg-cyan-50 text-cyan-800 border-cyan-200/80',
    },
  },
  {
    keywords: ['spmb', 'ppdb'],
    meta: {
      Icon: UserPlus,
      category: 'Penerimaan Murid Baru',
      description: 'Informasi jalur seleksi, jadwal, & syarat pendaftaran',
      iconBoxClass: 'bg-brand-gold/15 text-brand-gold-dark group-hover:bg-brand-gold group-hover:text-brand-ink',
      badgeClass: 'bg-amber-50 text-amber-800 border-amber-200/80',
    },
  },
  {
    keywords: ['rumah pendidikan'],
    meta: {
      Icon: School,
      category: 'Kemendikdasmen',
      description: 'Super-app layanan pendidikan nasional terintegrasi',
      iconBoxClass: 'bg-sky-50 text-brand-blue-dark group-hover:bg-brand-blue-dark group-hover:text-white',
      badgeClass: 'bg-sky-50 text-brand-blue-dark border-sky-200/80',
    },
  },
  {
    keywords: ['kurikulum'],
    meta: {
      Icon: Sparkles,
      category: 'Kurikulum Nasional',
      description: 'Panduan perangkat ajar & implementasi pembelajaran',
      iconBoxClass: 'bg-teal-50 text-teal-600 group-hover:bg-teal-600 group-hover:text-white',
      badgeClass: 'bg-teal-50 text-teal-700 border-teal-200/80',
    },
  },
  {
    keywords: ['portal pendidikan', 'kemdikbud'],
    meta: {
      Icon: Globe,
      category: 'Informasi Nasional',
      description: 'Portal resmi berita & kebijakan pendidikan Indonesia',
      iconBoxClass: 'bg-slate-100 text-brand-night group-hover:bg-brand-night group-hover:text-white',
      badgeClass: 'bg-slate-100 text-slate-700 border-slate-200',
    },
  },
  {
    keywords: ['si-dd', 'sidd', 'dana dosman', 'rab', 'anggaran', 'keuangan'],
    meta: {
      Icon: Calculator,
      category: 'Tata Kelola & Anggaran',
      description: 'Aplikasi Dana Dosman (E-RAB): pengajuan anggaran, otorisasi, pencairan & LPJ',
      iconBoxClass: 'bg-emerald-50 text-emerald-700 group-hover:bg-emerald-600 group-hover:text-white',
      badgeClass: 'bg-emerald-50 text-emerald-800 border-emerald-200/80',
    },
  },
  {
    keywords: ['mathdosman', 'matematika'],
    meta: {
      Icon: BookOpen,
      category: 'Website Guru DOSMAN',
      description: 'Portal pembelajaran, bank soal, & latihan Matematika — I Putu Darma Putra',
      iconBoxClass: 'bg-sky-50 text-brand-blue-dark group-hover:bg-brand-blue group-hover:text-white',
      badgeClass: 'bg-sky-50 text-brand-blue-dark border-sky-200/80',
    },
  },
  {
    keywords: ['sumartika', 'blogspot', 'blog', 'guru'],
    meta: {
      Icon: Globe,
      category: 'Website Guru DOSMAN',
      description: 'Portal artikel pendidikan, materi ajar, & karya tulis — I Wayan Sumartika',
      iconBoxClass: 'bg-teal-50 text-teal-700 group-hover:bg-teal-600 group-hover:text-white',
      badgeClass: 'bg-teal-50 text-teal-700 border-teal-200/80',
    },
  },
];

function getAppVisual(name: string): AppVisualMeta {
  const lower = name.toLowerCase();
  const found = APP_VISUAL_RULES.find((r) => r.keywords.some((k) => lower.includes(k)));
  return (
    found?.meta ?? {
      Icon: Layers,
      category: 'Layanan Digital',
      description: 'Portal pendukung layanan akademik & administrasi sekolah',
      iconBoxClass: 'bg-brand-blue/10 text-brand-blue group-hover:bg-brand-blue group-hover:text-white',
      badgeClass: 'bg-sky-50 text-brand-blue-dark border-sky-200/80',
    }
  );
}

const REMOVED_LEGACY_APP_KEYWORDS = [
  'rumah pendidikan',
  'portal pendidikan',
  'moodle',
  'e-learning',
  'pustaka',
  'sarpras',
  'dapodik',
  'kurikulum merdeka',
  'spmb',
  'ppdb',
];

function isInsecureRawIpHttpUrl(url: string): boolean {
  const trimmed = String(url || '').trim();
  return (
    /^http:\/\/\d{1,3}(?:\.\d{1,3}){3}(?::\d+)?(?:\/|$)/i.test(trimmed) ||
    /^http:\/\/localhost(?::\d+)?(?:\/|$)/i.test(trimmed)
  );
}

function isExternalTeacherSite(app: AppShortcutDTO): boolean {
  const combined = `${app.name} ${app.targetUrl}`.toLowerCase();
  return (
    combined.includes('mathdosman') ||
    combined.includes('sumartika') ||
    combined.includes('blogspot.com')
  );
}

export function AppsCarousel({ apps }: { apps: AppShortcutDTO[] }) {
  const activeApps = apps.filter((a) => {
    const lower = a.name.toLowerCase();
    if (REMOVED_LEGACY_APP_KEYWORDS.some((kw) => lower.includes(kw))) return false;
    // Blokir defensif tautan HTTP ke alamat IP mentah (kredensial tidak terenkripsi)
    if (isInsecureRawIpHttpUrl(a.targetUrl)) return false;
    return true;
  });

  const existingSimak = activeApps.find((a) => a.name.toLowerCase().includes('simak'));
  const existingExam = activeApps.find((a) => a.name.toLowerCase().includes('exam'));
  const existingOsis = activeApps.find((a) => {
    const lower = a.name.toLowerCase();
    return lower.includes('e-voting') || lower.includes('evoting') || lower.includes('osis');
  });

  const simakApp: AppShortcutDTO = {
    id: existingSimak?.id ?? 0,
    name: existingSimak?.name || 'SIMAK DOSMAN',
    imageUrl: '/images/simak/app-icon.webp?v=2',
    targetUrl: '/aplikasi/simak-dosman',
    sortOrder: 0,
  };

  const examApp: AppShortcutDTO | null = existingExam
    ? {
        ...existingExam,
        imageUrl: '/images/exam-icon.webp',
        targetUrl: '/aplikasi/exam-dosman',
      }
    : null;

  const osisApp: AppShortcutDTO = {
    id: existingOsis?.id ?? 9901,
    name: 'E-Voting OSIS DOSMAN',
    imageUrl: '/images/evoting-icon.webp',
    targetUrl: '/aplikasi/evoting-osis',
    sortOrder: 2,
  };

  const mappedRestApps = activeApps
    .filter((a) => {
      const lower = a.name.toLowerCase();
      return (
        !lower.includes('simak') &&
        !lower.includes('exam') &&
        !lower.includes('e-voting') &&
        !lower.includes('evoting') &&
        !lower.includes('osis')
      );
    })
    .map((a) => {
      const lower = a.name.toLowerCase();
      if (lower.includes('mathdosman')) {
        return { ...a, imageUrl: '/images/mathdosman-icon.svg?v=2' };
      }
      if (lower.includes('rapor') || lower.includes('rapot')) {
        return { ...a, imageUrl: '/images/erapor-icon.webp' };
      }
      if (lower.includes('si-dd') || lower.includes('sidd') || lower.includes('dana dosman')) {
        return { ...a, imageUrl: '/images/sidd-icon.webp' };
      }
      if (lower.includes('sumartika')) {
        return { ...a, imageUrl: '/images/web-sumartika-icon.webp' };
      }
      return a;
    });

  const restOfficialApps = mappedRestApps.filter((a) => !isExternalTeacherSite(a));
  const teacherLinks = mappedRestApps.filter((a) => isExternalTeacherSite(a));

  const orderedApps: AppShortcutDTO[] = [
    simakApp,
    ...(examApp ? [examApp] : []),
    osisApp,
    ...restOfficialApps,
  ];

  const trackRef = useRef<HTMLDivElement>(null);
  const dragRef = useRef({ active: false, startX: 0, scrollLeft: 0, moved: false });
  const [isDragging, setIsDragging] = useState(false);
  const [paused, setPaused] = useState(false);
  const [activeSlide, setActiveSlide] = useState(0);
  const [stopCount, setStopCount] = useState(Math.max(1, orderedApps.length - 2));
  const [liveAnnouncement, setLiveAnnouncement] = useState('');
  const canScroll = orderedApps.length > 3;

  const getStepWidth = (el: HTMLDivElement) => {
    const firstCard = el.firstElementChild as HTMLElement | null;
    if (!firstCard) return el.clientWidth / 3;
    return firstCard.getBoundingClientRect().width + 20;
  };

  useEffect(() => {
    if (!canScroll) return;
    const el = trackRef.current;
    if (!el) return;
    const updateStops = () => {
      const step = getStepWidth(el);
      const maxScroll = Math.max(0, el.scrollWidth - el.clientWidth);
      if (step > 0) {
        setStopCount(Math.max(1, Math.round(maxScroll / step) + 1));
      }
    };
    updateStops();
    const ro = new ResizeObserver(updateStops);
    ro.observe(el);
    return () => ro.disconnect();
  }, [canScroll, orderedApps.length]);

  const scrollStep = (dir: 1 | -1, announce = false) => {
    const el = trackRef.current;
    if (!el) return;
    const step = getStepWidth(el);
    const maxScroll = el.scrollWidth - el.clientWidth;
    let nextIdx = activeSlide;
    if (dir === 1) {
      if (el.scrollLeft >= maxScroll - 8) {
        nextIdx = 0;
        el.scrollTo({ left: 0, behavior: 'smooth' });
      } else {
        nextIdx = Math.min(stopCount - 1, activeSlide + 1);
        el.scrollBy({ left: step, behavior: 'smooth' });
      }
    } else {
      if (el.scrollLeft <= 8) {
        nextIdx = Math.max(0, stopCount - 1);
        el.scrollTo({ left: maxScroll, behavior: 'smooth' });
      } else {
        nextIdx = Math.max(0, activeSlide - 1);
        el.scrollBy({ left: -step, behavior: 'smooth' });
      }
    }
    setActiveSlide(nextIdx);
    if (announce) {
      setLiveAnnouncement(`Menampilkan posisi ${nextIdx + 1} dari ${stopCount}`);
    }
  };

  const scrollToSlide = (idx: number, announce = false) => {
    const el = trackRef.current;
    if (!el) return;
    const step = getStepWidth(el);
    const maxScroll = el.scrollWidth - el.clientWidth;
    const clampedIdx = Math.max(0, Math.min(stopCount - 1, idx));
    el.scrollTo({ left: Math.min(clampedIdx * step, maxScroll), behavior: 'smooth' });
    setActiveSlide(clampedIdx);
    if (announce) {
      setLiveAnnouncement(`Menampilkan posisi ${clampedIdx + 1} dari ${stopCount}`);
    }
  };

  const handleTrackKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    const target = e.target as HTMLElement | null;
    if (target && ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName)) return;
    if (e.key === 'ArrowRight') {
      e.preventDefault();
      scrollStep(1, true);
    } else if (e.key === 'ArrowLeft') {
      e.preventDefault();
      scrollStep(-1, true);
    }
  };

  const handleTrackScroll = () => {
    const el = trackRef.current;
    if (!el) return;
    const step = getStepWidth(el);
    if (step > 0) {
      setActiveSlide(Math.min(stopCount - 1, Math.round(el.scrollLeft / step)));
    }
  };

  const handleMouseDown = (e: React.MouseEvent<HTMLDivElement>) => {
    const el = trackRef.current;
    if (!el || e.button !== 0) return;
    dragRef.current = {
      active: true,
      startX: e.pageX,
      scrollLeft: el.scrollLeft,
      moved: false,
    };
    setIsDragging(true);
  };

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const el = trackRef.current;
    if (!el || !dragRef.current.active) return;
    const dx = e.pageX - dragRef.current.startX;
    if (Math.abs(dx) > 6) {
      dragRef.current.moved = true;
    }
    el.scrollLeft = dragRef.current.scrollLeft - dx;
  };

  const endMouseDrag = () => {
    if (!dragRef.current.active) return;
    dragRef.current.active = false;
    setIsDragging(false);
  };

  const handleClickCapture = (e: React.MouseEvent<HTMLDivElement>) => {
    if (dragRef.current.moved) {
      e.preventDefault();
      e.stopPropagation();
      dragRef.current.moved = false;
    }
  };

  useEffect(() => {
    if (!canScroll || paused || isDragging) return;
    if (
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches
    ) {
      return;
    }
    const id = window.setInterval(() => {
      const el = trackRef.current;
      if (!el) return;
      const firstCard = el.firstElementChild as HTMLElement | null;
      const step = firstCard ? firstCard.getBoundingClientRect().width + 20 : el.clientWidth / 3;
      const maxScroll = el.scrollWidth - el.clientWidth;
      if (el.scrollLeft >= maxScroll - 8) {
        el.scrollTo({ left: 0, behavior: 'smooth' });
      } else {
        el.scrollBy({ left: step, behavior: 'smooth' });
      }
    }, 3500);
    return () => window.clearInterval(id);
  }, [canScroll, paused, isDragging, orderedApps.length]);

  const renderAppCard = (app: AppShortcutDTO) => {
    const isDisabledLink = !app.targetUrl || app.targetUrl.trim() === '#';
    const isExt = !isDisabledLink && app.targetUrl.startsWith('http');
    const isSimak = app.name.toLowerCase().includes('simak');
    const hasCustomLogo = app.imageUrl.startsWith('/images/');
    const { Icon, category, description, iconBoxClass, badgeClass } = getAppVisual(app.name);

    const cardBody = (
      <div
        className={`group h-full rounded-2xl border p-5 shadow-sm transition-all duration-200 flex flex-col justify-between gap-4 ${
          isDisabledLink
            ? 'bg-slate-50/85 border-slate-200/90 opacity-95'
            : isSimak
            ? 'hover:-translate-y-1 hover:shadow-[0_12px_30px_rgba(1,146,220,0.12)] hover:border-brand-blue/40 border-brand-blue/35 ring-1 ring-brand-blue/10 bg-gradient-to-b from-white to-[#F5FAFF]'
            : 'hover:-translate-y-1 hover:shadow-[0_12px_30px_rgba(1,146,220,0.12)] hover:border-brand-blue/40 bg-white border-slate-200/90'
        }`}
      >
        <div className="space-y-3.5">
          <div className="flex items-start justify-between gap-3">
            {hasCustomLogo ? (
              <div
                className={`w-14 h-14 rounded-2xl border border-slate-200/90 bg-white shadow-sm overflow-hidden shrink-0 ${
                  isDisabledLink ? '' : 'group-hover:scale-105 transition-transform duration-200'
                }`}
              >
                <img
                  src={app.imageUrl}
                  alt={app.name}
                  width={56}
                  height={56}
                  className="w-full h-full object-cover"
                />
              </div>
            ) : (
              <div
                className={`w-14 h-14 rounded-2xl flex items-center justify-center shrink-0 transition-all duration-200 ${iconBoxClass}`}
              >
                <Icon className="w-6 h-6" />
              </div>
            )}
            <span
              className={`text-xs font-bold px-2.5 py-1 rounded-full border text-right leading-tight ${badgeClass}`}
            >
              {category}
            </span>
          </div>

          <div className="space-y-1">
            <h3
              className={`font-bold text-[15px] text-brand-night leading-snug ${
                isDisabledLink ? '' : 'group-hover:text-brand-blue-dark transition-colors'
              }`}
            >
              {app.name}
            </h3>
            <p className="text-sm text-slate-600 leading-relaxed line-clamp-2">
              {description}
            </p>
          </div>
        </div>

        {isDisabledLink ? (
          <div className="pt-2 border-t border-slate-200/70 flex items-center justify-between text-[13px] font-semibold text-slate-600">
            <span>Akses Internal Sekolah</span>
            <Lock className="w-4 h-4 shrink-0" />
          </div>
        ) : (
          <div className="pt-2 border-t border-slate-100 flex items-center justify-between text-[13px] font-semibold text-brand-blue-dark group-hover:text-brand-night">
            <span>
              {isSimak || app.targetUrl.startsWith('/aplikasi/')
                ? 'Detail & Fitur Aplikasi'
                : isExt
                ? 'Buka Layanan'
                : 'Lihat Halaman'}
            </span>
            {isExt ? (
              <ArrowUpRight className="w-4 h-4 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-transform" />
            ) : (
              <ArrowRight className="w-4 h-4 group-hover:translate-x-0.5 transition-transform" />
            )}
          </div>
        )}
      </div>
    );

    if (isDisabledLink) {
      return (
        <div key={app.id} aria-disabled="true" className="block h-full select-none">
          {cardBody}
        </div>
      );
    }

    return isExt ? (
      <a
        key={app.id}
        href={app.targetUrl}
        target="_blank"
        rel="noopener noreferrer"
        className="block h-full"
      >
        {cardBody}
      </a>
    ) : (
      <Link key={app.id} href={app.targetUrl} className="block h-full">
        {cardBody}
      </Link>
    );
  };

  return (
    <section className="py-16 sm:py-20 bg-gradient-to-b from-white via-[#F4FAFF] to-white relative overflow-hidden">
      <div
        aria-hidden="true"
        className="absolute inset-0 pointer-events-none bg-patra-light opacity-40"
        style={{
          maskImage: 'radial-gradient(ellipse at center, black 20%, transparent 80%)',
          WebkitMaskImage: 'radial-gradient(ellipse at center, black 20%, transparent 80%)',
        }}
      />

      <div className="relative max-w-7xl mx-auto px-4">
        <div className="text-center max-w-3xl mx-auto mb-10 sm:mb-12 space-y-3">
          <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-widest text-brand-blue-dark bg-brand-blue/10 border border-brand-blue/20 px-3.5 py-1.5 rounded-full">
            <Smartphone className="w-3.5 h-3.5 text-brand-blue" />
            <span>Ekosistem Digital Sekolah</span>
          </span>
          <h2 className="font-display text-2xl sm:text-4xl font-bold text-brand-night tracking-tight">
            Aplikasi Pendukung Pembelajaran
          </h2>
          <p className="text-sm sm:text-base text-slate-600">
            Integrasi layanan digital SMA Negeri 1 Gianyar untuk mendukung pembelajaran, presensi cerdas, ujian, administrasi, dan transparansi informasi warga sekolah.
          </p>
          <div className="ornament-divider-light justify-center pt-1">
            <span />
          </div>
        </div>

        {/* Grid 3 Kolom Statis (<=3 card) atau Carousel Horizontal Auto-Scroll (>3 card) */}
        {!canScroll ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 max-w-5xl mx-auto gap-5">
            {orderedApps.map((app) => renderAppCard(app))}
          </div>
        ) : (
          <div
            role="region"
            aria-roledescription="carousel"
            aria-label="Daftar Aplikasi Pendukung Pembelajaran"
            className="relative max-w-5xl mx-auto"
            onMouseEnter={() => setPaused(true)}
            onMouseLeave={() => {
              setPaused(false);
              endMouseDrag();
            }}
            onFocusCapture={() => setPaused(true)}
            onBlurCapture={(e) => {
              if (!e.currentTarget.contains(e.relatedTarget as Node | null)) {
                setPaused(false);
              }
            }}
            onTouchStart={() => setPaused(true)}
            onTouchEnd={() => setPaused(false)}
          >
            <div
              ref={trackRef}
              tabIndex={0}
              role="group"
              aria-label="Daftar kartu aplikasi"
              onKeyDown={handleTrackKeyDown}
              onScroll={handleTrackScroll}
              onMouseDown={handleMouseDown}
              onMouseMove={handleMouseMove}
              onMouseUp={endMouseDrag}
              onClickCapture={handleClickCapture}
              className={`flex gap-5 overflow-x-auto overscroll-x-contain touch-manipulation [scrollbar-width:none] [&::-webkit-scrollbar]:hidden px-0.5 rounded-2xl select-none focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-blue-dark ${
                isDragging
                  ? 'cursor-grabbing scroll-auto snap-none'
                  : 'cursor-grab scroll-smooth snap-x snap-mandatory'
              }`}
            >
              {orderedApps.map((app, idx) => (
                <div
                  key={app.id}
                  role="group"
                  aria-roledescription="slide"
                  aria-label={`${idx + 1} dari ${orderedApps.length}`}
                  className="snap-start shrink-0 w-full sm:w-[calc((100%-1.25rem)/2)] lg:w-[calc((100%-2.5rem)/3)] py-2"
                >
                  {renderAppCard(app)}
                </div>
              ))}
            </div>

            <p className="sr-only" role="status" aria-live="polite">
              {liveAnnouncement}
            </p>

            <div className="flex flex-col sm:flex-row items-center justify-center gap-3 mt-4">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => scrollStep(-1, true)}
                  aria-label="Aplikasi sebelumnya"
                  className="min-w-[44px] min-h-[44px] inline-flex items-center justify-center rounded-full bg-white border border-slate-300 text-brand-night hover:border-brand-blue-dark hover:text-brand-blue-dark transition-colors shadow-sm touch-manipulation focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-blue-dark"
                >
                  <ChevronLeft className="w-5 h-5" />
                </button>
                <div role="group" aria-label="Pilih posisi aplikasi" className="flex items-center gap-0.5">
                  {Array.from({ length: stopCount }).map((_, idx) => {
                    const isActive = idx === activeSlide;
                    return (
                      <button
                        key={idx}
                        type="button"
                        onClick={() => scrollToSlide(idx, true)}
                        aria-label={`Geser ke posisi ${idx + 1} dari ${stopCount}`}
                        aria-current={isActive ? 'true' : undefined}
                        className="min-w-[28px] min-h-[44px] px-1.5 inline-flex items-center justify-center rounded-full touch-manipulation focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-blue-dark"
                      >
                        <span
                          aria-hidden="true"
                          className={`h-2.5 rounded-full transition-all ${
                            isActive
                              ? 'w-7 bg-brand-blue-dark'
                              : 'w-2.5 bg-slate-400 hover:bg-slate-600'
                          }`}
                        />
                      </button>
                    );
                  })}
                </div>
                <button
                  type="button"
                  onClick={() => scrollStep(1, true)}
                  aria-label="Aplikasi berikutnya"
                  className="min-w-[44px] min-h-[44px] inline-flex items-center justify-center rounded-full bg-white border border-slate-300 text-brand-night hover:border-brand-blue-dark hover:text-brand-blue-dark transition-colors shadow-sm touch-manipulation focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-blue-dark"
                >
                  <ChevronRight className="w-5 h-5" />
                </button>
              </div>
              <span className="text-xs text-slate-600 font-medium">
                Geser atau gunakan tombol panah • {orderedApps.length} aplikasi resmi
              </span>
            </div>
          </div>
        )}

        {teacherLinks.length > 0 && (
          <div className="max-w-5xl mx-auto mt-10 pt-8 border-t border-slate-200/80 space-y-4">
            <div className="text-center space-y-1">
              <h3 className="text-sm sm:text-base font-bold text-brand-night">
                Tautan Website Guru (Eksternal / Pribadi)
              </h3>
              <p className="text-xs text-slate-600">
                Dikelola mandiri oleh pendidik SMA Negeri 1 Gianyar di luar sistem resmi sekolah.
              </p>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 max-w-2xl mx-auto">
              {teacherLinks.map((site) => (
                <a
                  key={site.id}
                  href={site.targetUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="group rounded-2xl border border-slate-200 bg-white hover:border-brand-blue/40 hover:shadow-sm p-3.5 flex items-center gap-3 transition-all"
                >
                  {site.imageUrl.startsWith('/images/') ? (
                    <img
                      src={site.imageUrl}
                      alt={site.name}
                      width={44}
                      height={44}
                      className="w-11 h-11 rounded-xl border border-slate-200 object-cover shrink-0 bg-white"
                    />
                  ) : (
                    <div className="w-11 h-11 rounded-xl bg-slate-100 text-slate-700 flex items-center justify-center shrink-0">
                      <Globe className="w-5 h-5" />
                    </div>
                  )}
                  <div className="min-w-0 flex-1 space-y-0.5">
                    <span className="inline-flex items-center rounded-full bg-slate-100 border border-slate-200 px-2 py-0.5 text-[11px] font-semibold text-slate-700">
                      Situs Eksternal • Pribadi
                    </span>
                    <div className="text-sm font-bold text-brand-night group-hover:text-brand-blue-dark truncate">
                      {site.name}
                    </div>
                  </div>
                  <ArrowUpRight className="w-4 h-4 text-slate-500 group-hover:text-brand-blue-dark shrink-0" />
                </a>
              ))}
            </div>
          </div>
        )}
      </div>
    </section>
  );
}

export function StatsSlider({ stats }: { stats: StatSlide[] }) {
  const [active, setActive] = useState(0);
  if (!stats.length) return null;
  const current = stats[active % stats.length];

  const icons = [BookOpen, Users, GraduationCap];
  const ActiveIcon = icons[active % icons.length];

  return (
    <section className="py-12 bg-white">
      <div className="max-w-7xl mx-auto px-4">
        <div className="relative rounded-2xl overflow-hidden shadow-lg border border-slate-200 min-h-[300px] flex items-center">
          <img
            src={current.bgImage || '/uploads/2022/09/Back.png'}
            alt={current.title}
            className="absolute inset-0 w-full h-full object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-[#16163f]/90 via-[#16163f]/80 to-[#058fd3]/75" />

          <div className="relative z-10 w-full p-6 sm:p-10 md:p-12 text-white flex flex-col md:flex-row items-start md:items-center justify-between gap-8">
            <div className="max-w-2xl space-y-4">
              <div className="inline-flex items-center gap-2 bg-white/15 px-3 py-1 rounded-full text-xs font-semibold text-[#d3b574]">
                <ActiveIcon className="w-4 h-4" />
                <span>Data Warga Sekolah</span>
              </div>
              <h3 className="text-3xl sm:text-4xl font-bold">{current.title}</h3>
              <p className="text-slate-200 text-sm sm:text-base">{current.subtitle}</p>
              <div className="flex flex-wrap gap-3 pt-1">
                {current.items.map((item, idx) => (
                  <span
                    key={idx}
                    className="bg-white/15 backdrop-blur-sm border border-white/25 px-4 py-2 rounded-lg text-sm font-semibold"
                  >
                    {item}
                  </span>
                ))}
              </div>
            </div>

            <div className="flex items-center gap-2 self-end md:self-center">
              <button
                type="button"
                onClick={() => setActive((prev) => (prev === 0 ? stats.length - 1 : prev - 1))}
                className="p-2.5 rounded-full bg-white/15 hover:bg-[#d3b574] hover:text-[#16163f] transition-colors"
                aria-label="Slide sebelumnya"
              >
                <ChevronLeft className="w-5 h-5" />
              </button>
              <div className="flex gap-1.5 px-2">
                {stats.map((_, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => setActive(idx)}
                    aria-label={`Slide ${idx + 1}`}
                    className={`h-2.5 rounded-full transition-all ${
                      idx === active ? 'w-7 bg-[#d3b574]' : 'w-2.5 bg-white/40'
                    }`}
                  />
                ))}
              </div>
              <button
                type="button"
                onClick={() => setActive((prev) => (prev + 1) % stats.length)}
                className="p-2.5 rounded-full bg-white/15 hover:bg-[#d3b574] hover:text-[#16163f] transition-colors"
                aria-label="Slide berikutnya"
              >
                <ChevronRight className="w-5 h-5" />
              </button>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

export function GallerySection({
  galleries,
  mode = 'home',
}: {
  galleries: GalleryDTO[];
  mode?: 'home' | 'archive';
}) {
  const currentYear = new Date().getFullYear();

  const availableYears = Array.from(
    new Set(galleries.map((g) => g.year).filter((y) => Number.isFinite(y)))
  ).sort((a, b) => b - a);

  const hasCurrentYearPhotos = galleries.some((g) => g.year === currentYear);
  const initialYear: number | 'all' = hasCurrentYearPhotos
    ? currentYear
    : availableYears[0] ?? currentYear;

  const sectionRef = useRef<HTMLElement>(null);
  const [selectedYear, setSelectedYear] = useState<number | 'all'>(initialYear);
  const [selectedAlbum, setSelectedAlbum] = useState<string>('Semua');
  const [currentPage, setCurrentPage] = useState(1);
  const [activeFolder, setActiveFolder] = useState<GalleryFolder | null>(null);
  const [activePhotoIdx, setActivePhotoIdx] = useState<number>(0);

  const allFolders = useMemo(() => groupGalleriesIntoFolders(galleries), [galleries]);

  const yearTabs: Array<{ value: number | 'all'; label: string; count: number }> = [
    ...Array.from(new Set([currentYear, ...availableYears]))
      .sort((a, b) => b - a)
      .map((y) => ({
        value: y,
        label: y === currentYear ? `${y} • Tahun Ini` : String(y),
        count: allFolders.filter((f) => f.year === y).length,
      })),
    {
      value: 'all',
      label: 'Semua Tahun',
      count: allFolders.length,
    },
  ];

  const missingArchiveYearsLabel = useMemo(() => {
    const numericYears = Array.from(new Set([currentYear, ...availableYears])).sort((a, b) => a - b);
    if (numericYears.length < 2) return '';
    const minY = numericYears[0];
    const maxY = numericYears[numericYears.length - 1];
    const present = new Set(availableYears);
    const missing: number[] = [];
    for (let y = minY; y <= maxY; y++) {
      if (!present.has(y) && y !== currentYear) {
        missing.push(y);
      }
    }
    if (missing.length === 0) return '';
    const ranges: string[] = [];
    let start = missing[0];
    let prev = missing[0];
    for (let i = 1; i < missing.length; i++) {
      if (missing[i] === prev + 1) {
        prev = missing[i];
      } else {
        ranges.push(start === prev ? String(start) : `${start}–${prev}`);
        start = missing[i];
        prev = missing[i];
      }
    }
    ranges.push(start === prev ? String(start) : `${start}–${prev}`);
    return ranges.join(', ');
  }, [availableYears, currentYear]);

  const yearFiltered = useMemo(
    () =>
      selectedYear === 'all'
        ? galleries
        : galleries.filter((g) => g.year === selectedYear),
    [galleries, selectedYear]
  );

  const yearFilteredFolders = useMemo(
    () => groupGalleriesIntoFolders(yearFiltered),
    [yearFiltered]
  );

  const albumFolderCounts = useMemo(() => {
    const counts = new Map<string, number>();
    for (const folder of yearFilteredFolders) {
      counts.set(folder.album, (counts.get(folder.album) || 0) + 1);
    }
    return Array.from(counts.entries()).sort((a, b) => a[0].localeCompare(b[0], 'id'));
  }, [yearFilteredFolders]);

  const effectiveAlbum =
    selectedAlbum === 'Semua' || albumFolderCounts.some(([a]) => a === selectedAlbum)
      ? selectedAlbum
      : 'Semua';

  const filteredItems =
    effectiveAlbum === 'Semua'
      ? yearFiltered
      : yearFiltered.filter((g) => g.album === effectiveAlbum);

  const filteredFolders = useMemo(
    () =>
      effectiveAlbum === 'Semua'
        ? yearFilteredFolders
        : yearFilteredFolders.filter((f) => f.album === effectiveAlbum),
    [yearFilteredFolders, effectiveAlbum]
  );

  useEffect(() => {
    setCurrentPage(1);
  }, [selectedYear, effectiveAlbum]);

  const galleryPageSize = 12;
  const galleryPagination = useMemo(
    () => paginateItems(filteredFolders, currentPage, galleryPageSize),
    [filteredFolders, currentPage]
  );
  const visibleFolders =
    mode === 'home' ? filteredFolders.slice(0, 4) : galleryPagination.pageItems;
  const folderPhotos = activeFolder?.photos ?? [];
  const safePhotoIdx =
    folderPhotos.length > 0 ? Math.min(activePhotoIdx, folderPhotos.length - 1) : 0;
  const activePhoto = folderPhotos[safePhotoIdx] ?? null;

  useEffect(() => {
    if (!activeFolder) return;
    const total = activeFolder.photos.length;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setActiveFolder(null);
      if (total <= 1) return;
      if (e.key === 'ArrowLeft') {
        setActivePhotoIdx((prev) => (prev === 0 ? total - 1 : prev - 1));
      }
      if (e.key === 'ArrowRight') {
        setActivePhotoIdx((prev) => (prev + 1) % total);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [activeFolder]);

  const handleSelectYear = (y: number | 'all') => {
    setSelectedYear(y);
    setSelectedAlbum('Semua');
    setActiveFolder(null);
    setActivePhotoIdx(0);
  };

  return (
    <section
      ref={sectionRef}
      className="relative py-16 sm:py-20 bg-gradient-to-b from-[#F4F9FF] via-white to-[#F8FBFF] border-t border-slate-200/70 overflow-hidden"
    >
      <div
        aria-hidden="true"
        className="absolute inset-0 pointer-events-none bg-patra-light opacity-40"
        style={{
          maskImage: 'radial-gradient(ellipse at center, black 20%, transparent 80%)',
          WebkitMaskImage: 'radial-gradient(ellipse at center, black 20%, transparent 80%)',
        }}
      />

      <div className="relative max-w-7xl mx-auto px-4 space-y-8 sm:space-y-10">
        {/* Heading + Link Arsip */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-5">
          <div className="space-y-2.5">
            <span className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-[0.2em] text-brand-blue-dark bg-brand-blue/10 border border-brand-blue/20 px-3.5 py-1.5 rounded-full">
              <Camera className="w-3.5 h-3.5 text-brand-blue-dark" />
              <span>Galeri Kegiatan Siswa</span>
            </span>
            <h2 className="font-display text-2xl sm:text-4xl font-bold text-brand-night tracking-tight">
              Dokumentasi Ekstrakurikuler &amp; Aktivitas Siswa
            </h2>
            <p className="text-sm sm:text-base text-slate-600 max-w-2xl">
              Arsip kegiatan OSIS, ekstrakurikuler, dan prestasi siswa SMA Negeri 1 Gianyar terkurasi per tahun terbit.
            </p>
            <div className="ornament-divider-light justify-start pt-1">
              <span />
            </div>
          </div>

          {mode === 'home' && (
            <Link
              href="/galeri"
              className="inline-flex items-center gap-2 self-start md:self-auto rounded-full bg-white border border-brand-blue/30 px-5 py-2.5 text-xs sm:text-sm font-bold text-brand-night shadow-sm hover:bg-brand-blue hover:text-white hover:border-brand-blue transition-all shrink-0"
            >
              <span>Lihat Seluruh Arsip Dokumentasi</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
          )}
        </div>

        {/* Panel Filter Tahun & Ekskul */}
        <div className="rounded-2xl bg-white/95 backdrop-blur-sm border border-slate-200/85 shadow-[0_12px_32px_-12px_rgba(6,26,46,0.08)] p-4 sm:p-5 space-y-3.5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-slate-600 mr-1">
                <Calendar className="w-3.5 h-3.5 text-brand-gold-text" />
                <span>Arsip Tahun Tersedia:</span>
              </span>
              {yearTabs.map((t) => {
                const active = selectedYear === t.value;
                return (
                  <button
                    key={String(t.value)}
                    type="button"
                    onClick={() => handleSelectYear(t.value)}
                    className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-bold border transition-all ${
                      active
                        ? 'bg-gradient-to-r from-brand-blue-dark via-brand-blue to-brand-blue-light text-white border-brand-blue shadow-sm'
                        : 'bg-slate-50 text-slate-700 border-slate-200 hover:border-brand-blue/40 hover:text-brand-blue-dark'
                    }`}
                  >
                    <span>{t.label}</span>
                    <span
                      className={`px-1.5 py-0.5 rounded-full text-[11px] tabular-nums ${
                        active ? 'bg-white/20 text-white' : 'bg-white text-slate-700 border border-slate-200'
                      }`}
                    >
                      {t.count}
                    </span>
                  </button>
                );
              })}
            </div>

            <span className="text-xs font-medium text-slate-600">
              Menampilkan {visibleFolders.length}
              {filteredFolders.length > visibleFolders.length
                ? ` dari ${filteredFolders.length}`
                : ''}{' '}
              album ({filteredItems.length} foto)
            </span>
          </div>

          {missingArchiveYearsLabel && (
            <p className="text-xs text-slate-600 leading-relaxed">
              Menampilkan tahun yang sudah memiliki dokumentasi tayang. Arsip foto tahun{' '}
              <strong className="text-brand-night">{missingArchiveYearsLabel}</strong> belum tersedia di galeri digital.
            </p>
          )}

          {albumFolderCounts.length > 0 && (
            <div className="flex flex-wrap items-center gap-2.5 pt-3 border-t border-slate-100">
              <label
                htmlFor="gallery-album-filter"
                className="text-xs font-semibold text-slate-600 shrink-0"
              >
                Ekskul / Kategori:
              </label>
              <select
                id="gallery-album-filter"
                value={effectiveAlbum}
                onChange={(e) => {
                  setSelectedAlbum(e.target.value);
                  setActiveFolder(null);
                  setActivePhotoIdx(0);
                }}
                className="w-full sm:w-auto sm:min-w-[220px] max-w-full sm:max-w-xs rounded-full border border-slate-200 bg-white px-3.5 py-1.5 text-xs font-semibold text-brand-night shadow-2xs focus:outline-none focus:border-brand-blue"
              >
                <option value="Semua">
                  Semua Ekskul / Kategori ({yearFilteredFolders.length} album)
                </option>
                {albumFolderCounts.map(([album, count]) => (
                  <option key={album} value={album}>
                    {album} ({count})
                  </option>
                ))}
              </select>
              {effectiveAlbum !== 'Semua' && (
                <button
                  type="button"
                  onClick={() => {
                    setSelectedAlbum('Semua');
                    setActiveFolder(null);
                    setActivePhotoIdx(0);
                  }}
                  className="text-xs font-semibold text-brand-blue-dark hover:underline"
                >
                  Reset
                </button>
              )}
            </div>
          )}

          {!hasCurrentYearPhotos && availableYears.length > 0 && selectedYear !== currentYear && (
            <div className="rounded-xl bg-[#F4F9FF] border border-brand-blue/20 px-3.5 py-2 text-xs text-slate-600 flex flex-wrap items-center justify-between gap-2">
              <span>
                Dokumentasi tahun berjalan <strong className="text-brand-night">{currentYear}</strong> belum memiliki foto tayang — otomatis menampilkan arsip terbaru (<strong className="text-brand-blue-dark">{selectedYear}</strong>).
              </span>
            </div>
          )}
        </div>

        {/* Grid Folder Foto */}
        {visibleFolders.length === 0 ? (
          <div className="rounded-3xl bg-white border border-slate-200/85 p-12 text-center space-y-3 shadow-sm">
            <div className="w-12 h-12 rounded-2xl bg-brand-blue/10 text-brand-blue mx-auto flex items-center justify-center">
              <Camera className="w-6 h-6" />
            </div>
            <h3 className="font-bold text-brand-night text-base">
              Belum ada foto dokumentasi pada tahun {selectedYear === 'all' ? 'terpilih' : selectedYear}
            </h3>
            <p className="text-xs sm:text-sm text-slate-500 max-w-md mx-auto">
              Kiriman dokumentasi siswa akan tampil di sini setelah disetujui oleh Admin Guru. Pilih tab tahun lain untuk melihat arsip dokumentasi sebelumnya.
            </p>
            {availableYears.length > 0 && (
              <button
                type="button"
                onClick={() => handleSelectYear(availableYears[0])}
                className="inline-flex items-center gap-1.5 rounded-full bg-brand-blue text-white px-4 py-2 text-xs font-bold hover:bg-brand-blue-dark transition-colors"
              >
                <span>Lihat Arsip Tahun {availableYears[0]}</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {visibleFolders.map((folder, idx) => {
              const extraPreviews = folder.photos.slice(1, 3);
              return (
                <button
                  key={folder.key}
                  type="button"
                  onClick={() => {
                    setActiveFolder(folder);
                    setActivePhotoIdx(0);
                  }}
                  className="group relative pt-3 text-left flex flex-col"
                >
                  {/* Tab Folder Kiri Atas */}
                  <span
                    aria-hidden="true"
                    className="absolute left-3 top-0.5 z-0 inline-flex items-center gap-1 rounded-t-xl border border-b-0 border-sky-200/90 bg-sky-50 px-2.5 py-0.5 text-[10px] font-bold text-brand-blue-dark shadow-2xs"
                  >
                    <FolderOpen className="w-3 h-3 text-brand-blue" />
                    <span>{folder.photos.length}</span>
                  </span>

                  {/* Layer Tumpukan Lembar Belakang Saat Isi Folder > 1 */}
                  {folder.photos.length > 1 && (
                    <span
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-x-3 top-1.5 z-0 h-5 rounded-t-xl border border-sky-200/80 bg-sky-100/90 transition-transform duration-300 group-hover:-translate-y-0.5"
                    />
                  )}

                  <div className="relative z-10 flex-1 w-full bg-white rounded-2xl border border-slate-200/90 shadow-sm group-hover:-translate-y-1 group-hover:shadow-[0_18px_36px_-12px_rgba(1,146,220,0.20)] group-hover:border-brand-blue/40 transition-all duration-300 overflow-hidden flex flex-col">
                    <div className="relative aspect-[4/3] w-full bg-slate-100 overflow-hidden">
                      <img
                        src={folder.coverPhoto.imageUrl}
                        alt={folder.title}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-brand-night/70 via-transparent to-transparent opacity-85 group-hover:opacity-95 transition-opacity" />

                      <div className="absolute top-3 left-3 right-3 flex items-center justify-between gap-2">
                        <span className="max-w-[66%] truncate px-2.5 py-1 rounded-full bg-white/95 backdrop-blur-sm text-xs font-bold text-brand-blue-dark border border-brand-blue/20 shadow-sm">
                          {folder.album}
                        </span>
                        <span className="px-2 py-0.5 rounded-full bg-brand-night/80 backdrop-blur-sm text-xs font-bold text-brand-gold-light border border-white/15 shrink-0">
                          {folder.year}
                        </span>
                      </div>

                      <div className="absolute bottom-2.5 left-3 right-3 flex items-end justify-between gap-2">
                        <span className="inline-flex items-center gap-1 rounded-full bg-black/70 backdrop-blur-xs px-2.5 py-1 text-xs font-bold text-white border border-white/15">
                          <Images className="w-3 h-3 text-brand-gold-light" />
                          <span>{folder.photos.length} Foto</span>
                        </span>

                        <div className="flex items-center gap-1.5">
                          {extraPreviews.length > 0 && (
                            <div className="flex -space-x-2">
                              {extraPreviews.map((p) => (
                                <img
                                  key={p.id}
                                  src={p.imageUrl}
                                  alt=""
                                  aria-hidden="true"
                                  className="w-6 h-6 rounded-md object-cover border border-white/90 shadow-xs bg-slate-200"
                                />
                              ))}
                            </div>
                          )}
                          <span className="w-7 h-7 rounded-full bg-white/90 text-brand-night flex items-center justify-center opacity-0 group-hover:opacity-100 translate-y-1 group-hover:translate-y-0 transition-all shadow">
                            <ZoomIn className="w-3.5 h-3.5" />
                          </span>
                        </div>
                      </div>
                    </div>

                    <div className="p-3.5 space-y-1.5 flex-1 flex flex-col justify-between">
                      <h3 className="font-bold text-sm text-brand-night line-clamp-2 min-h-[2.5rem] leading-snug group-hover:text-brand-blue transition-colors">
                        {folder.title}
                      </h3>
                      <div className="flex items-center justify-between text-xs text-slate-600 pt-0.5">
                        <span className="truncate pr-2">
                          {folder.postSlug ? 'Tertaut Artikel' : `Album ${folder.album}`}
                        </span>
                        <span className="font-semibold text-brand-blue-dark shrink-0">
                          {folder.photos.length > 1 ? 'Buka Folder →' : 'Lihat Foto →'}
                        </span>
                      </div>
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        )}

        {mode === 'archive' && filteredFolders.length > 0 && (
          <Pagination
            currentPage={galleryPagination.currentPage}
            totalPages={galleryPagination.totalPages}
            totalItems={galleryPagination.totalItems}
            pageSize={galleryPageSize}
            itemLabel="album"
            onPageChange={(nextPage) => {
              setCurrentPage(nextPage);
              sectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
            }}
            className="bg-white/95 rounded-2xl border border-slate-200/85 px-4 sm:px-5 py-3.5 shadow-2xs"
          />
        )}

        {mode === 'home' && filteredFolders.length > 4 && (
          <div className="text-center pt-2">
            <Link
              href="/galeri"
              className="inline-flex items-center gap-2 rounded-full bg-gradient-to-r from-brand-blue-dark via-brand-blue to-brand-blue-light text-white font-bold px-5 sm:px-6 py-2.5 sm:py-3 text-xs sm:text-sm shadow-[0_10px_25px_rgba(1,146,220,0.28)] hover:scale-[1.02] transition"
            >
              <span>
                Jelajahi Semua {filteredFolders.length} Album ({filteredItems.length} Foto) di Halaman Arsip Galeri
              </span>
              <ArrowRight className="w-4 h-4 shrink-0" />
            </Link>
          </div>
        )}
      </div>

      {/* Modal Folder & Lightbox Foto */}
      {activeFolder && activePhoto && (
        <div
          className="fixed inset-0 z-50 bg-brand-night/85 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4"
          onClick={() => setActiveFolder(null)}
        >
          <div
            className="relative max-w-4xl w-full bg-white rounded-3xl overflow-hidden shadow-2xl border border-slate-200 flex flex-col max-h-[92vh]"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Header Modal */}
            <div className="px-4 sm:px-5 py-3.5 bg-white border-b border-slate-100 flex items-start justify-between gap-3">
              <div className="space-y-1 min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-xs font-bold text-brand-blue-dark bg-brand-blue/10 px-2.5 py-0.5 rounded-full">
                    {activeFolder.album}
                  </span>
                  <span className="text-xs font-bold text-brand-gold-text">
                    Tahun {activeFolder.year}
                  </span>
                  <span className="inline-flex items-center gap-1 text-xs font-semibold text-slate-600">
                    <Images className="w-3 h-3 text-brand-blue-dark" />
                    <span>{activeFolder.photos.length} Foto</span>
                  </span>
                </div>
                <h4 className="font-bold text-brand-night text-sm sm:text-base leading-snug">
                  {activeFolder.title}
                </h4>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                {activeFolder.postSlug && (
                  <Link
                    href={`/berita/${activeFolder.postSlug}`}
                    onClick={() => setActiveFolder(null)}
                    className="hidden sm:inline-flex items-center gap-1.5 rounded-full bg-brand-blue/10 text-brand-blue-dark border border-brand-blue/25 hover:bg-brand-blue hover:text-white px-3.5 py-1.5 text-xs font-bold transition-colors"
                  >
                    <span>Baca Artikel Terkait</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                )}
                <button
                  type="button"
                  onClick={() => setActiveFolder(null)}
                  className="p-2 rounded-full bg-slate-100 text-slate-700 hover:bg-red-600 hover:text-white transition-colors"
                  aria-label="Tutup"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Viewer Foto Aktif */}
            <div className="relative bg-slate-950 flex items-center justify-center flex-1 min-h-[240px]">
              <img
                src={activePhoto.imageUrl}
                alt={activePhoto.title}
                className="w-full max-h-[58vh] object-contain"
              />
              {folderPhotos.length > 1 && (
                <>
                  <button
                    type="button"
                    onClick={() =>
                      setActivePhotoIdx((prev) =>
                        prev === 0 ? folderPhotos.length - 1 : prev - 1
                      )
                    }
                    aria-label="Foto sebelumnya"
                    className="absolute left-3 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-white/90 text-brand-night hover:bg-brand-blue hover:text-white shadow-lg flex items-center justify-center transition"
                  >
                    <ChevronLeft className="w-5 h-5" />
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      setActivePhotoIdx((prev) => (prev + 1) % folderPhotos.length)
                    }
                    aria-label="Foto berikutnya"
                    className="absolute right-3 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-white/90 text-brand-night hover:bg-brand-blue hover:text-white shadow-lg flex items-center justify-center transition"
                  >
                    <ChevronRight className="w-5 h-5" />
                  </button>
                </>
              )}
            </div>

            {/* Info Foto Aktif + Tautan Artikel Mobile */}
            <div className="px-4 sm:px-5 py-2.5 bg-white border-t border-slate-100 flex flex-wrap items-center justify-between gap-2 text-xs">
              <div className="text-slate-600 font-medium truncate max-w-full sm:max-w-[70%]">
                {activePhoto.title !== activeFolder.title ? activePhoto.title : activeFolder.title}
              </div>
              <div className="flex items-center gap-3 ml-auto">
                {activeFolder.postSlug && (
                  <Link
                    href={`/berita/${activeFolder.postSlug}`}
                    onClick={() => setActiveFolder(null)}
                    className="sm:hidden inline-flex items-center gap-1 text-brand-blue-dark font-bold"
                  >
                    <span>Baca Artikel</span>
                    <ArrowRight className="w-3 h-3" />
                  </Link>
                )}
                <span className="font-semibold text-slate-500 tabular-nums">
                  Foto {safePhotoIdx + 1} dari {folderPhotos.length}
                </span>
              </div>
            </div>

            {/* Strip Thumbnail Isi Folder */}
            {folderPhotos.length > 1 && (
              <div className="px-4 sm:px-5 py-3 bg-slate-50 border-t border-slate-100 overflow-x-auto">
                <div className="flex items-center gap-2 min-w-max">
                  {folderPhotos.map((photo, idx) => {
                    const selected = idx === safePhotoIdx;
                    return (
                      <button
                        key={photo.id}
                        type="button"
                        onClick={() => setActivePhotoIdx(idx)}
                        className={`relative w-16 h-12 sm:w-20 sm:h-14 rounded-xl overflow-hidden shrink-0 border-2 transition-all ${
                          selected
                            ? 'border-[#058fd3] ring-2 ring-[#058fd3]/30 scale-[1.03]'
                            : 'border-slate-200 opacity-75 hover:opacity-100'
                        }`}
                        title={photo.title}
                      >
                        <img
                          src={photo.imageUrl}
                          alt={photo.title}
                          className="w-full h-full object-cover"
                        />
                        <span className="absolute bottom-0.5 right-0.5 px-1 rounded bg-black/70 text-white text-[9px] font-bold">
                          {idx + 1}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </section>
  );
}

export function MaliniPopupModal({ settings }: { settings: SiteSettingsMap }) {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (settings.popupEnabled !== 'true') {
      setOpen(false);
      return;
    }
    try {
      const dismissed = sessionStorage.getItem('dosman_malini_popup_dismissed');
      if (!dismissed) {
        const timer = setTimeout(() => setOpen(true), 800);
        return () => clearTimeout(timer);
      }
    } catch {
      // ignore storage errors
    }
  }, [settings.popupEnabled]);

  const close = () => {
    setOpen(false);
    try {
      sessionStorage.setItem('dosman_malini_popup_dismissed', '1');
    } catch {
      // ignore
    }
  };

  if (!open || settings.popupEnabled !== 'true') return null;

  return (
    <div
      className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4 animate-fadeIn"
      onClick={close}
    >
      <div
        className="relative max-w-2xl w-full bg-white rounded-2xl overflow-hidden shadow-2xl border border-slate-200"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          onClick={close}
          aria-label="Tutup popup"
          className="absolute top-3 right-3 z-10 p-2 rounded-full bg-black/70 text-white hover:bg-[#FF003B] transition-colors"
        >
          <X className="w-5 h-5" />
        </button>

        {settings.popupImage && (
          <img
            src={settings.popupImage}
            alt={settings.popupTitle || 'Majalah Malini'}
            className="w-full max-h-[60vh] object-contain bg-slate-100"
          />
        )}

        <div className="p-5 flex flex-col sm:flex-row items-center justify-between gap-4 bg-white">
          <div className="flex items-center gap-2 text-[#16163f]">
            <Sparkles className="w-5 h-5 text-[#058fd3]" />
            <span className="font-bold text-base">
              {settings.popupTitle || 'Majalah Malini — SMAN 1 Gianyar'}
            </span>
          </div>
          <Link
            href={settings.popupLink || '/halaman/majalah-malini'}
            onClick={close}
            className="px-5 py-2.5 rounded-lg bg-[#058fd3] hover:bg-[#16163f] text-white text-sm font-bold transition-colors shrink-0"
          >
            BACA SELENGKAPNYA
          </Link>
        </div>
      </div>
    </div>
  );
}

function formatAudioTime(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds < 0) return '0:00';
  const mins = Math.floor(seconds / 60);
  const secs = Math.floor(seconds % 60);
  return `${mins}:${secs.toString().padStart(2, '0')}`;
}

export function MarsAudioPlayer({
  src,
  title = 'Mars SMA Negeri 1 Gianyar',
}: {
  src: string;
  title?: string;
}) {
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const [playing, setPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [muted, setMuted] = useState(false);

  useEffect(() => {
    const el = audioRef.current;
    if (!el) return;

    if (Number.isFinite(el.duration) && el.duration > 0) {
      setDuration(el.duration);
    }

    const onLoadedMetadata = () => {
      if (Number.isFinite(el.duration) && el.duration > 0) {
        setDuration(el.duration);
      }
    };
    const onTimeUpdate = () => setCurrentTime(el.currentTime || 0);
    const onPlay = () => setPlaying(true);
    const onPause = () => setPlaying(false);
    const onEnded = () => {
      setPlaying(false);
      setCurrentTime(0);
    };

    el.addEventListener('loadedmetadata', onLoadedMetadata);
    el.addEventListener('timeupdate', onTimeUpdate);
    el.addEventListener('play', onPlay);
    el.addEventListener('pause', onPause);
    el.addEventListener('ended', onEnded);

    return () => {
      el.removeEventListener('loadedmetadata', onLoadedMetadata);
      el.removeEventListener('timeupdate', onTimeUpdate);
      el.removeEventListener('play', onPlay);
      el.removeEventListener('pause', onPause);
      el.removeEventListener('ended', onEnded);
    };
  }, [src]);

  const togglePlay = () => {
    const el = audioRef.current;
    if (!el) return;
    if (el.paused) {
      void el.play().catch(() => {});
    } else {
      el.pause();
    }
  };

  const toggleMute = () => {
    const el = audioRef.current;
    if (!el) return;
    const next = !muted;
    el.muted = next;
    setMuted(next);
  };

  const handleSeek = (e: React.ChangeEvent<HTMLInputElement>) => {
    const el = audioRef.current;
    if (!el || !duration) return;
    const nextTime = Number(e.target.value);
    el.currentTime = nextTime;
    setCurrentTime(nextTime);
  };

  const progress = duration > 0 ? Math.min(100, (currentTime / duration) * 100) : 0;

  return (
    <div className="rounded-2xl bg-gradient-to-r from-[#F4F9FF] via-white to-[#FFFDF6] border border-brand-blue/20 shadow-[0_6px_20px_-6px_rgba(1,95,145,0.12)] px-4 py-3 flex items-center gap-3.5">
      <audio ref={audioRef} src={src} preload="metadata" />

      <button
        type="button"
        onClick={togglePlay}
        aria-label={playing ? `Jeda ${title}` : `Putar ${title}`}
        className="w-10 h-10 rounded-full bg-gradient-to-br from-brand-blue-dark via-brand-blue to-brand-blue-light text-white shadow-[0_6px_16px_rgba(1,146,220,0.32)] hover:scale-105 transition flex items-center justify-center shrink-0"
      >
        {playing ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4 ml-0.5" />}
      </button>

      <div className="flex-1 min-w-0 space-y-1.5">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 min-w-0">
            <Music className="w-3.5 h-3.5 text-brand-blue shrink-0" />
            <span className="text-xs font-bold text-brand-night truncate">{title}</span>
            <span className="hidden sm:inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-bold bg-amber-50 text-brand-gold-text border border-amber-300/80 shrink-0">
              Himne Resmi
            </span>
          </div>
          <span className="text-xs font-semibold text-slate-600 tabular-nums shrink-0">
            {formatAudioTime(currentTime)} / {duration > 0 ? formatAudioTime(duration) : '--:--'}
          </span>
        </div>

        <div className="relative h-2 flex items-center group">
          <div className="w-full h-1.5 rounded-full bg-slate-200/80 overflow-hidden">
            <div
              className="h-full rounded-full bg-gradient-to-r from-brand-blue-dark via-brand-blue to-brand-gold transition-[width] duration-150"
              style={{ width: `${progress}%` }}
            />
          </div>
          <input
            type="range"
            min={0}
            max={duration || 0}
            step={0.1}
            value={Math.min(currentTime, duration || 0)}
            onChange={handleSeek}
            disabled={!duration}
            aria-label={`Posisi audio ${title}`}
            className="absolute inset-0 w-full h-full opacity-0 cursor-pointer disabled:cursor-default"
          />
        </div>
      </div>

      <button
        type="button"
        onClick={toggleMute}
        aria-label={muted ? 'Aktifkan suara' : 'Bisukan suara'}
        className="w-8 h-8 rounded-full border border-slate-200/80 bg-white text-slate-600 hover:border-brand-blue/40 hover:text-brand-blue transition flex items-center justify-center shrink-0"
      >
        {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
      </button>
    </div>
  );
}
