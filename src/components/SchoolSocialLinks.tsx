import React from 'react';

export const SCHOOL_SOCIAL_LINKS = [
  {
    id: 'instagram',
    label: 'Instagram @humasdosman',
    shortLabel: 'Instagram',
    href: 'https://www.instagram.com/humasdosman/',
    lightClass:
      'bg-gradient-to-tr from-[#f58529]/12 via-[#dd2a7b]/12 to-[#8134af]/12 text-[#c13584] border-[#dd2a7b]/25 hover:from-[#f58529] hover:via-[#dd2a7b] hover:to-[#8134af] hover:text-white hover:border-transparent',
    darkClass: 'text-slate-200 hover:bg-[#dd2a7b] hover:text-white',
  },
  {
    id: 'facebook',
    label: 'Facebook Resmi SMAN 1 Gianyar',
    shortLabel: 'Facebook',
    href: 'https://www.facebook.com/share/19mrqaVgRg/',
    lightClass:
      'bg-[#1877F2]/10 text-[#1877F2] border-[#1877F2]/25 hover:bg-[#1877F2] hover:text-white hover:border-transparent',
    darkClass: 'text-slate-200 hover:bg-[#1877F2] hover:text-white',
  },
  {
    id: 'tiktok',
    label: 'TikTok @humas_dosman',
    shortLabel: 'TikTok',
    href: 'https://www.tiktok.com/@humas_dosman?_r=1&_t=ZS-9BlbVgmuHB6',
    lightClass:
      'bg-slate-900/8 text-slate-900 border-slate-900/20 hover:bg-slate-900 hover:text-white hover:border-transparent',
    darkClass: 'text-slate-200 hover:bg-black hover:text-white',
  },
  {
    id: 'youtube',
    label: 'YouTube @dosmangianyar632',
    shortLabel: 'YouTube',
    href: 'https://youtube.com/@dosmangianyar632?si=FccUrdsukYznjG4d',
    lightClass:
      'bg-[#FF0000]/10 text-[#DC2626] border-[#FF0000]/25 hover:bg-[#FF0000] hover:text-white hover:border-transparent',
    darkClass: 'text-slate-200 hover:bg-[#FF0000] hover:text-white',
  },
  {
    id: 'maps',
    label: 'Google Maps SMA Negeri 1 Gianyar',
    shortLabel: 'Maps',
    href: 'https://maps.app.goo.gl/DHAGwqpHPJN4GWdC8?g_st=ac',
    lightClass:
      'bg-emerald-600/10 text-emerald-700 border-emerald-600/25 hover:bg-emerald-600 hover:text-white hover:border-transparent',
    darkClass: 'text-slate-200 hover:bg-emerald-600 hover:text-white',
  },
] as const;

export const SCHOOL_MAPS_URL = 'https://maps.app.goo.gl/DHAGwqpHPJN4GWdC8?g_st=ac';

function SocialIcon({ id, className = 'w-4 h-4' }: { id: string; className?: string }) {
  switch (id) {
    case 'instagram':
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
          <rect width="20" height="20" x="2" y="2" rx="5" ry="5" />
          <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
          <line x1="17.5" x2="17.51" y1="6.5" y2="6.5" />
        </svg>
      );
    case 'facebook':
      return (
        <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
          <path d="M14 13.5h2.5l1-4H14v-2c0-1.03 0-2 2-2h1.5V2.14c-.326-.043-1.557-.14-2.857-.14C11.928 2 10 3.657 10 6.7v2.8H7v4h3V22h4v-8.5z" />
        </svg>
      );
    case 'tiktok':
      return (
        <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
          <path d="M19.59 6.69a4.83 4.83 0 0 1-3.77-4.25V2h-3.45v13.67a2.89 2.89 0 0 1-5.2 1.74 2.89 2.89 0 0 1 2.31-4.64 2.93 2.93 0 0 1 .88.13V9.4a6.84 6.84 0 0 0-1-.05A6.33 6.33 0 0 0 5 20.1a6.34 6.34 0 0 0 10.86-4.43v-7a8.16 8.16 0 0 0 4.77 1.52v-3.4a4.85 4.85 0 0 1-1-.1z" />
        </svg>
      );
    case 'youtube':
      return (
        <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
          <path d="M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 0 0 .502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 0 0 2.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 0 0 2.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z" />
        </svg>
      );
    default:
      return (
        <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
          <path d="M12 2C8.13 2 5 5.13 5 9c0 5.25 7 13 7 13s7-7.75 7-13c0-3.87-3.13-7-7-7zm0 9.5a2.5 2.5 0 0 1 0-5 2.5 2.5 0 0 1 0 5z" />
        </svg>
      );
  }
}

export default function SchoolSocialLinks({
  variant = 'light',
  includeMaps = true,
}: {
  variant?: 'light' | 'dark';
  includeMaps?: boolean;
}) {
  const list = includeMaps
    ? SCHOOL_SOCIAL_LINKS
    : SCHOOL_SOCIAL_LINKS.filter((item) => item.id !== 'maps');

  if (variant === 'dark') {
    return (
      <div className="flex items-center gap-0.5 sm:gap-1">
        {list.map((item) => (
          <a
            key={item.id}
            href={item.href}
            target="_blank"
            rel="noopener noreferrer"
            title={item.label}
            aria-label={item.label}
            className={`p-1 sm:p-1.5 rounded-full transition-colors ${item.darkClass}`}
          >
            <SocialIcon id={item.id} className="w-3.5 h-3.5" />
          </a>
        ))}
      </div>
    );
  }

  return (
    <div className="grid grid-cols-2 sm:flex sm:flex-wrap items-center gap-2">
      {list.map((item) => (
        <a
          key={item.id}
          href={item.href}
          target="_blank"
          rel="noopener noreferrer"
          title={item.label}
          aria-label={item.label}
          className={`inline-flex items-center justify-center sm:justify-start gap-1.5 rounded-xl border px-3 py-2 sm:px-2.5 sm:py-1.5 text-xs sm:text-[11px] font-bold transition-all shadow-2xs ${item.lightClass}`}
        >
          <SocialIcon id={item.id} className="w-3.5 h-3.5 shrink-0" />
          <span>{item.shortLabel}</span>
        </a>
      ))}
    </div>
  );
}
