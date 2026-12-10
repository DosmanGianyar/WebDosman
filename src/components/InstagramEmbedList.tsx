'use client';

import React from 'react';
import { ArrowUpRight, Camera } from 'lucide-react';
import type { InstagramEmbedInfo } from '@/lib/instagram';

interface InstagramEmbedListProps {
  embeds: InstagramEmbedInfo[];
  compact?: boolean;
}

export default function InstagramEmbedList({ embeds, compact = false }: InstagramEmbedListProps) {
  if (!embeds || embeds.length === 0) return null;

  return (
    <section className={`${compact ? 'pt-4' : 'pt-6'} border-t border-slate-200 space-y-4`}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-pink-700">
          <Camera className="w-4 h-4 text-pink-600" />
          <span>Postingan Instagram Terkait ({embeds.length})</span>
        </div>
      </div>

      <div className={`grid gap-4 ${embeds.length > 1 && !compact ? 'grid-cols-1 md:grid-cols-2' : 'grid-cols-1'}`}>
        {embeds.map((item) => (
          <div
            key={item.canonicalUrl}
            className="rounded-2xl border border-slate-200 bg-gradient-to-b from-white to-slate-50 overflow-hidden shadow-sm flex flex-col"
          >
            <div className="flex items-center justify-between gap-2 px-4 py-2.5 border-b border-slate-100 bg-white">
              <div className="inline-flex items-center gap-2 text-xs font-bold text-slate-700">
                <Camera className="w-4 h-4 text-pink-600" />
                <span>{item.type === 'reel' ? 'Instagram Reels' : 'Instagram Post'}</span>
              </div>
              <a
                href={item.canonicalUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 text-xs font-semibold text-[#058fd3] hover:text-[#015F91]"
              >
                <span>Buka di Instagram</span>
                <ArrowUpRight className="w-3.5 h-3.5" />
              </a>
            </div>
            <div className="bg-white flex justify-center p-2">
              <iframe
                src={item.embedUrl}
                title={`Embed Instagram ${item.code}`}
                loading="lazy"
                allowTransparency
                className="w-full max-w-[540px] h-[560px] rounded-xl border-0 bg-white"
              />
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
