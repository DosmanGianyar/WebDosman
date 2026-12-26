'use client';

import React, { useState } from 'react';
import { MapPin } from 'lucide-react';

interface FooterMapEmbedProps {
  address: string;
}

export default function FooterMapEmbed({ address }: FooterMapEmbedProps) {
  const [loaded, setLoaded] = useState(false);

  if (loaded) {
    return (
      <div className="rounded-2xl overflow-hidden border border-slate-200/90 shadow-sm bg-white h-48 w-full">
        <iframe
          title="Lokasi SMA Negeri 1 Gianyar"
          src="https://maps.google.com/maps?hl=id&q=SMA+Negeri+1+Gianyar,+Jl.+Ratna,+Tegal+Tugu,+Gianyar,+Bali&t=m&z=15&ie=UTF8&iwloc=&output=embed"
          className="w-full h-full border-0"
          loading="lazy"
          referrerPolicy="no-referrer-when-downgrade"
        />
      </div>
    );
  }

  return (
    <div className="rounded-2xl border border-slate-200/90 shadow-sm bg-gradient-to-br from-[#EDF6FF] via-white to-[#FFFDF6] h-48 w-full p-4 flex flex-col items-center justify-center text-center gap-2.5">
      <div className="w-10 h-10 rounded-full bg-brand-blue/10 text-brand-blue-dark flex items-center justify-center border border-brand-blue/20">
        <MapPin className="w-5 h-5" />
      </div>
      <div className="space-y-0.5 max-w-[230px]">
        <p className="text-xs font-bold text-brand-night">SMA Negeri 1 Gianyar</p>
        <p className="text-[11px] text-slate-600 leading-snug line-clamp-2">{address}</p>
      </div>
      <button
        type="button"
        onClick={() => setLoaded(true)}
        className="inline-flex items-center justify-center rounded-full bg-brand-night hover:bg-brand-blue-dark text-white text-xs font-bold px-4 py-2 shadow-sm transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-blue-dark"
      >
        Muat Peta Interaktif
      </button>
      <p className="text-[10.5px] text-slate-600 leading-tight">
        Memuat peta akan menghubungi layanan Google Maps.
      </p>
    </div>
  );
}
