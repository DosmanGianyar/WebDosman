'use client';

import React from 'react';

interface StaffPortraitAvatarProps {
  name: string;
  photoUrl?: string;
  sizeClass?: string;
  textSizeClass?: string;
}

function getInitials(name: string): string {
  const words = name
    .replace(/[^a-zA-Z\s]/g, ' ')
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (words.length === 0) return 'D';
  if (words.length === 1) return words[0].slice(0, 2).toUpperCase();
  return (words[0][0] + words[words.length - 1][0]).toUpperCase();
}

export default function StaffPortraitAvatar({
  name,
  photoUrl,
  sizeClass = 'w-20 h-20',
  textSizeClass = 'text-lg',
}: StaffPortraitAvatarProps) {
  const isLegacyPemprov = Boolean(photoUrl && photoUrl.startsWith('/uploads/2024/05/'));

  return (
    <div
      className={`${sizeClass} rounded-full overflow-hidden border-2 border-slate-200 bg-gradient-to-br from-slate-100 to-sky-50 flex items-center justify-center shrink-0 relative`}
    >
      {photoUrl ? (
        isLegacyPemprov ? (
          // Foto lama 650x1004 punya kop Pemprov di y=0..384 dan wajah di y=394..865 — zoom langsung ke wajah
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={photoUrl}
            alt={name}
            loading="lazy"
            className="w-full h-full object-cover object-[50%_58%] scale-[2.05]"
          />
        ) : (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={photoUrl}
            alt={name}
            loading="lazy"
            className="w-full h-full object-cover object-top"
          />
        )
      ) : (
        <span className={`font-display ${textSizeClass} font-bold text-brand-blue-dark`}>
          {getInitials(name)}
        </span>
      )}
    </div>
  );
}
