import React from 'react';
import Link from 'next/link';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { getPaginationRange } from '@/lib/pagination';

export interface PaginationProps {
  currentPage: number;
  totalPages: number;
  totalItems: number;
  pageSize: number;
  itemLabel?: string;
  getPageHref?: (page: number) => string;
  onPageChange?: (page: number) => void;
  className?: string;
}

export default function Pagination({
  currentPage,
  totalPages,
  totalItems,
  pageSize,
  itemLabel = 'data',
  getPageHref,
  onPageChange,
  className = '',
}: PaginationProps) {
  if (totalItems === 0) return null;

  const safeCurrent = Math.min(Math.max(1, currentPage), Math.max(1, totalPages));
  const startItem = (safeCurrent - 1) * pageSize + 1;
  const endItem = Math.min(safeCurrent * pageSize, totalItems);
  const pages = getPaginationRange(safeCurrent, totalPages);

  const btnBase =
    'inline-flex items-center justify-center rounded-xl border text-xs sm:text-sm font-semibold transition-colors min-w-[36px] h-9 px-2.5';
  const btnIdle =
    'bg-white border-slate-200 text-slate-700 hover:border-[#058fd3] hover:text-[#058fd3] hover:bg-sky-50/50';
  const btnActive =
    'bg-[#058fd3] border-[#058fd3] text-white shadow-xs';
  const btnDisabled =
    'bg-slate-50 border-slate-200 text-slate-300 cursor-not-allowed';

  const renderControl = (
    key: string,
    targetPage: number,
    content: React.ReactNode,
    options: { active?: boolean; disabled?: boolean; ariaLabel?: string } = {}
  ) => {
    const { active = false, disabled = false, ariaLabel } = options;
    const classes = `${btnBase} ${
      disabled ? btnDisabled : active ? btnActive : btnIdle
    }`;

    if (disabled) {
      return (
        <span key={key} aria-disabled="true" aria-label={ariaLabel} className={classes}>
          {content}
        </span>
      );
    }

    if (getPageHref) {
      return (
        <Link
          key={key}
          href={getPageHref(targetPage)}
          aria-current={active ? 'page' : undefined}
          aria-label={ariaLabel}
          className={classes}
        >
          {content}
        </Link>
      );
    }

    return (
      <button
        key={key}
        type="button"
        onClick={() => onPageChange?.(targetPage)}
        aria-current={active ? 'page' : undefined}
        aria-label={ariaLabel}
        className={classes}
      >
        {content}
      </button>
    );
  };

  return (
    <div
      className={`flex flex-col sm:flex-row items-center justify-between gap-3 pt-4 border-t border-slate-200/80 ${className}`}
    >
      <p className="text-xs sm:text-sm text-slate-500 text-center sm:text-left">
        Menampilkan <strong className="text-slate-800">{startItem}–{endItem}</strong> dari{' '}
        <strong className="text-slate-800">{totalItems}</strong> {itemLabel}
        {totalPages > 1 && (
          <span className="text-slate-400">
            {' '}
            &bull; Halaman {safeCurrent} dari {totalPages}
          </span>
        )}
      </p>

      {totalPages > 1 && (
        <nav aria-label="Navigasi halaman" className="flex flex-wrap items-center justify-center gap-1.5">
          {renderControl(
            'prev',
            safeCurrent - 1,
            <>
              <ChevronLeft className="w-4 h-4" />
              <span className="hidden sm:inline ml-0.5">Sebelumnya</span>
            </>,
            { disabled: safeCurrent <= 1, ariaLabel: 'Halaman sebelumnya' }
          )}

          {pages.map((entry, idx) =>
            entry === 'ellipsis' ? (
              <span
                key={`ellipsis-${idx}`}
                aria-hidden="true"
                className="inline-flex items-center justify-center min-w-[28px] h-9 text-xs font-bold text-slate-400 select-none"
              >
                &hellip;
              </span>
            ) : (
              renderControl(`page-${entry}`, entry, entry, {
                active: entry === safeCurrent,
                ariaLabel: `Halaman ${entry}`,
              })
            )
          )}

          {renderControl(
            'next',
            safeCurrent + 1,
            <>
              <span className="hidden sm:inline mr-0.5">Berikutnya</span>
              <ChevronRight className="w-4 h-4" />
            </>,
            { disabled: safeCurrent >= totalPages, ariaLabel: 'Halaman berikutnya' }
          )}
        </nav>
      )}
    </div>
  );
}
