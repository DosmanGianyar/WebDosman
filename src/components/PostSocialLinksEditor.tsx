'use client';

import React from 'react';
import { Link2, Plus, Trash2 } from 'lucide-react';
import {
  MAX_POST_SOCIAL_LINKS,
  SOCIAL_PLATFORM_META,
  detectSocialPlatform,
  type PostSocialLink,
  type SocialPlatform,
} from '@/lib/postSocialLinks';

const PLATFORM_OPTIONS: SocialPlatform[] = [
  'instagram',
  'tiktok',
  'youtube',
  'facebook',
  'x',
  'website',
];

const QUICK_ADD_PLATFORMS: Array<{ id: SocialPlatform; label: string }> = [
  { id: 'instagram', label: 'Instagram' },
  { id: 'tiktok', label: 'TikTok' },
  { id: 'youtube', label: 'YouTube' },
  { id: 'facebook', label: 'Facebook' },
  { id: 'website', label: 'Tautan Lain' },
];

export default function PostSocialLinksEditor({
  links,
  onChange,
  compact = false,
}: {
  links: PostSocialLink[];
  onChange: (next: PostSocialLink[]) => void;
  compact?: boolean;
}) {
  const canAddMore = links.length < MAX_POST_SOCIAL_LINKS;

  const addLink = (platform: SocialPlatform = 'instagram') => {
    if (!canAddMore) return;
    onChange([...links, { platform, label: '', url: '' }]);
  };

  const updateLink = (index: number, patch: Partial<PostSocialLink>) => {
    const next = links.map((item, idx) => {
      if (idx !== index) return item;
      const merged = { ...item, ...patch };
      if (patch.url !== undefined && patch.url.trim().includes('.')) {
        const detected = detectSocialPlatform(patch.url);
        if (detected !== 'website') {
          merged.platform = detected;
        }
      }
      return merged;
    });
    onChange(next);
  };

  const removeLink = (index: number) => {
    onChange(links.filter((_, idx) => idx !== index));
  };

  return (
    <div
      className={
        compact
          ? 'rounded-xl border border-slate-200 bg-slate-50/70 p-3.5 space-y-3'
          : 'rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-7 space-y-4'
      }
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          {!compact && (
            <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-pink-50 text-pink-600">
              <Link2 className="h-5 w-5" />
            </span>
          )}
          <div className="min-w-0">
            <h2 className={compact ? 'text-xs font-bold text-[#16163f]' : 'font-bold text-[#061A2E]'}>
              Tautan Media Sosial (Opsional)
            </h2>
            <p className="text-xs text-slate-500">
              Sematkan akun Instagram, TikTok, YouTube, atau link sosmed ekstra/penulis agar tampil rapi di halaman artikel (maks. {MAX_POST_SOCIAL_LINKS}).
            </p>
          </div>
        </div>
        <span className="shrink-0 rounded-full bg-slate-100 px-2.5 py-1 text-[11px] font-bold text-slate-600">
          {links.length}/{MAX_POST_SOCIAL_LINKS}
        </span>
      </div>

      {links.length > 0 && (
        <div className="space-y-2.5">
          {links.map((item, idx) => {
            const meta = SOCIAL_PLATFORM_META[item.platform] || SOCIAL_PLATFORM_META.website;
            return (
              <div
                key={idx}
                className="rounded-xl border border-slate-200 bg-slate-50/70 p-3 space-y-2"
              >
                <div className="flex flex-col sm:flex-row gap-2">
                  <select
                    aria-label={`Platform media sosial ${idx + 1}`}
                    value={item.platform}
                    onChange={(e) =>
                      updateLink(idx, { platform: e.target.value as SocialPlatform })
                    }
                    className="sm:w-36 rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-xs font-semibold text-slate-700 outline-none focus:border-[#058fd3]"
                  >
                    {PLATFORM_OPTIONS.map((p) => (
                      <option key={p} value={p}>
                        {SOCIAL_PLATFORM_META[p].name}
                      </option>
                    ))}
                  </select>
                  <input
                    type="text"
                    aria-label={`URL atau username media sosial ${idx + 1}`}
                    value={item.url}
                    onChange={(e) => updateLink(idx, { url: e.target.value })}
                    placeholder={meta.placeholder}
                    className="min-w-0 flex-1 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-800 outline-none focus:border-[#058fd3]"
                  />
                  <button
                    type="button"
                    onClick={() => removeLink(idx)}
                    aria-label={`Hapus tautan media sosial ${idx + 1}`}
                    className="inline-flex items-center justify-center gap-1 rounded-lg border border-red-200 bg-white px-2.5 py-2 text-xs font-semibold text-red-600 hover:bg-red-50 transition sm:w-auto"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    <span className="sm:hidden">Hapus</span>
                  </button>
                </div>
                <input
                  type="text"
                  aria-label={`Label tampilan tautan ${idx + 1}`}
                  value={item.label}
                  onChange={(e) => updateLink(idx, { label: e.target.value })}
                  maxLength={60}
                  placeholder="Label opsional (misal: @paskibradosman atau IG Ekstra — kosongkan agar otomatis)"
                  className="w-full rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-[11px] text-slate-700 outline-none focus:border-[#058fd3]"
                />
              </div>
            );
          })}
        </div>
      )}

      {canAddMore && (
        <div className="flex flex-wrap items-center gap-1.5">
          {QUICK_ADD_PLATFORMS.map((p) => (
            <button
              key={p.id}
              type="button"
              onClick={() => addLink(p.id)}
              className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:border-[#058fd3] hover:text-[#015F91] hover:bg-sky-50/50 transition"
            >
              <Plus className="h-3.5 w-3.5 text-[#058fd3]" />
              <span>{p.label}</span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
