import React from 'react';
import { ExternalLink, Share2 } from 'lucide-react';
import {
  SOCIAL_PLATFORM_META,
  deriveSocialLinkLabel,
  type PostSocialLink,
  type SocialPlatform,
} from '@/lib/postSocialLinks';

function PlatformIcon({ platform, className = 'w-4 h-4' }: { platform: SocialPlatform; className?: string }) {
  switch (platform) {
    case 'instagram':
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
          <rect width="20" height="20" x="2" y="2" rx="5" ry="5" />
          <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
          <line x1="17.5" x2="17.51" y1="6.5" y2="6.5" />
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
    case 'facebook':
      return (
        <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
          <path d="M14 13.5h2.5l1-4H14v-2c0-1.03 0-2 2-2h1.5V2.14c-.326-.043-1.557-.14-2.857-.14C11.928 2 10 3.657 10 6.7v2.8H7v4h3V22h4v-8.5z" />
        </svg>
      );
    case 'x':
      return (
        <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
          <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
        </svg>
      );
    default:
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
          <circle cx="12" cy="12" r="10" />
          <path d="M2 12h20" />
          <path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z" />
        </svg>
      );
  }
}

export default function PostSocialLinksBox({
  links,
  unitName,
  compact = false,
}: {
  links: PostSocialLink[];
  unitName?: string;
  compact?: boolean;
}) {
  if (!links || links.length === 0) return null;

  return (
    <section
      className={`rounded-2xl border border-sky-100 bg-gradient-to-br from-[#F7FBFF] via-white to-[#FFFDF5] ${
        compact ? 'p-3.5 space-y-2.5' : 'p-4 sm:p-5 space-y-3'
      }`}
    >
      <div className="flex items-center gap-2">
        <span className="inline-flex h-7 w-7 items-center justify-center rounded-lg bg-[#058fd3]/10 text-[#058fd3] shrink-0">
          <Share2 className="h-3.5 w-3.5" />
        </span>
        <div className="min-w-0">
          <h2 className="text-xs sm:text-sm font-bold text-[#16163f]">
            {unitName ? `Media Sosial & Tautan ${unitName}` : 'Media Sosial & Tautan Terkait'}
          </h2>
          {!compact && (
            <p className="text-[11px] text-slate-500">
              Ikuti perkembangan dan dokumentasi terbaru melalui kanal media sosial resmi berikut.
            </p>
          )}
        </div>
      </div>

      <div className="flex flex-wrap gap-2">
        {links.map((item, idx) => {
          const meta = SOCIAL_PLATFORM_META[item.platform] || SOCIAL_PLATFORM_META.website;
          const displayLabel = deriveSocialLinkLabel(item);
          return (
            <a
              key={`${item.url}-${idx}`}
              href={item.url}
              target="_blank"
              rel="noopener noreferrer"
              className={`inline-flex items-center gap-2 rounded-xl border px-3 py-2 text-xs font-bold transition-all shadow-2xs ${meta.badgeClass}`}
            >
              <PlatformIcon platform={item.platform} className="w-4 h-4 shrink-0" />
              <span className="truncate max-w-[200px] sm:max-w-[260px]">{displayLabel}</span>
              <ExternalLink className="w-3 h-3 opacity-65 shrink-0" />
            </a>
          );
        })}
      </div>
    </section>
  );
}
