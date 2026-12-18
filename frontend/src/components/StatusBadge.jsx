import React from 'react';
import { formatLabel } from '../utils/constants';

const STYLES = {
  ACTIVE: 'bg-emerald-50 text-emerald-800 border-emerald-200',
  VERIFIED: 'bg-emerald-50 text-emerald-800 border-emerald-200',
  APPROVED_LISTING: 'bg-emerald-50 text-emerald-800 border-emerald-200',
  COMPLETED: 'bg-emerald-50 text-emerald-800 border-emerald-200',
  ACCEPTED: 'bg-emerald-50 text-emerald-800 border-emerald-200',
  NEW_SURPLUS: 'bg-lime-100 text-lime-900 border-lime-300',
  LIKE_NEW: 'bg-emerald-50 text-emerald-800 border-emerald-200',

  PARTIALLY_RESERVED: 'bg-sky-50 text-sky-800 border-sky-200',
  RESERVED: 'bg-sky-50 text-sky-800 border-sky-200',
  SCHEDULED: 'bg-sky-50 text-sky-800 border-sky-200',
  SUPPLIER_HANDED_OVER: 'bg-indigo-50 text-indigo-800 border-indigo-200',
  BUYER_COLLECTED: 'bg-indigo-50 text-indigo-800 border-indigo-200',
  GOOD: 'bg-stone-100 text-stone-800 border-stone-200',
  REFURBISHED: 'bg-sky-50 text-sky-800 border-sky-200',

  PENDING: 'bg-amber-50 text-amber-800 border-amber-200',
  COUNTERED_BY_SUPPLIER: 'bg-amber-50 text-amber-800 border-amber-200',
  COUNTERED_BY_BUYER: 'bg-amber-50 text-amber-800 border-amber-200',
  OPEN: 'bg-amber-50 text-amber-800 border-amber-200',
  UNDER_REVIEW: 'bg-amber-50 text-amber-800 border-amber-200',
  FAIR: 'bg-amber-50 text-amber-800 border-amber-200',

  EXHAUSTED: 'bg-zinc-100 text-zinc-600 border-zinc-200',
  ARCHIVED: 'bg-zinc-100 text-zinc-600 border-zinc-200',
  CANCELLED: 'bg-zinc-100 text-zinc-600 border-zinc-200',

  FLAGGED: 'bg-red-50 text-red-700 border-red-200',
  SUSPENDED: 'bg-red-50 text-red-700 border-red-200',
  DISPUTED: 'bg-red-50 text-red-700 border-red-200',
  REJECTED: 'bg-red-50 text-red-700 border-red-200',
  REJECTED_LISTING: 'bg-red-50 text-red-700 border-red-200',
};

export default function StatusBadge({ status }) {
  const cls = STYLES[status] || 'bg-zinc-100 text-zinc-700 border-zinc-200';
  return (
    <span className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-[11px] font-semibold tracking-wide ${cls}`}>
      {formatLabel(status)}
    </span>
  );
}
