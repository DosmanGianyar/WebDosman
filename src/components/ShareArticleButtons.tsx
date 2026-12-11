'use client';

import React, { useState } from 'react';
import { Check, Link2, MessageCircle } from 'lucide-react';

interface ShareArticleButtonsProps {
  title: string;
  category?: string;
}

export default function ShareArticleButtons({ title, category }: ShareArticleButtonsProps) {
  const [copied, setCopied] = useState(false);

  const handleShareWhatsApp = () => {
    const url = typeof window !== 'undefined' ? window.location.href : '';
    const prefix = category ? `[${category} SMAN 1 Gianyar]` : '[SMA Negeri 1 Gianyar]';
    const text = `${prefix}\n${title}\n\nBaca selengkapnya:\n${url}`;
    const waUrl = `https://wa.me/?text=${encodeURIComponent(text)}`;
    window.open(waUrl, '_blank', 'noopener,noreferrer');
  };

  const handleCopyLink = async () => {
    const url = typeof window !== 'undefined' ? window.location.href : '';
    if (!url) return;
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Fallback untuk browser lama
      const input = document.createElement('input');
      input.value = url;
      document.body.appendChild(input);
      input.select();
      document.execCommand('copy');
      document.body.removeChild(input);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  return (
    <div className="flex flex-wrap items-center gap-2">
      <button
        type="button"
        onClick={handleShareWhatsApp}
        className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 hover:bg-emerald-600 text-emerald-700 hover:text-white border border-emerald-200 hover:border-emerald-600 px-3 py-1.5 text-xs font-semibold transition-colors"
      >
        <MessageCircle className="w-3.5 h-3.5" />
        <span>Bagikan ke WhatsApp</span>
      </button>
      <button
        type="button"
        onClick={handleCopyLink}
        className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-semibold transition-colors ${
          copied
            ? 'bg-sky-50 border-sky-200 text-sky-700'
            : 'bg-slate-50 hover:bg-slate-100 border-slate-200 text-slate-600 hover:text-slate-900'
        }`}
      >
        {copied ? <Check className="w-3.5 h-3.5" /> : <Link2 className="w-3.5 h-3.5" />}
        <span>{copied ? 'Tautan Tersalin' : 'Salin Tautan'}</span>
      </button>
    </div>
  );
}
