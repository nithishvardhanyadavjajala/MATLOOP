import React from 'react';

export function MaterialCardSkeleton() {
  return (
    <div className="rounded-xl border border-[#E2E3DC] dark:border-[#2D3932] bg-white dark:bg-[#1B2520] overflow-hidden animate-pulse">
      <div className="h-44 bg-[#ECEAE3] dark:bg-[#222F29]" />
      <div className="p-5 space-y-3">
        <div className="h-4 w-3/4 bg-[#ECEAE3] dark:bg-[#222F29] rounded" />
        <div className="h-3 w-full bg-[#F5F2EC] dark:bg-[#151D1A] rounded" />
        <div className="h-3 w-5/6 bg-[#F5F2EC] dark:bg-[#151D1A] rounded" />
        <div className="pt-3 border-t border-[#E2E3DC] dark:border-[#2D3932] flex justify-between">
          <div className="h-8 w-24 bg-[#ECEAE3] dark:bg-[#222F29] rounded-lg" />
          <div className="h-8 w-28 bg-[#ECEAE3] dark:bg-[#222F29] rounded-lg" />
        </div>
      </div>
    </div>
  );
}

export function DashboardKpiSkeleton({ count = 4 }) {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
      {Array.from({ length: count }).map((_, i) => (
        <div
          key={i}
          className="rounded-xl border border-[#E2E3DC] dark:border-[#2D3932] bg-white dark:bg-[#1B2520] p-5 animate-pulse space-y-3"
        >
          <div className="h-3 w-24 bg-[#ECEAE3] dark:bg-[#222F29] rounded" />
          <div className="h-8 w-20 bg-[#F5F2EC] dark:bg-[#151D1A] rounded" />
          <div className="h-2.5 w-32 bg-[#F5F2EC] dark:bg-[#151D1A] rounded" />
        </div>
      ))}
    </div>
  );
}

export function TableSkeleton({ rows = 4 }) {
  return (
    <div className="rounded-xl border border-[#E2E3DC] dark:border-[#2D3932] bg-white dark:bg-[#1B2520] p-5 space-y-3 animate-pulse">
      {Array.from({ length: rows }).map((_, i) => (
        <div key={i} className="h-10 bg-[#F5F2EC] dark:bg-[#151D1A] rounded-lg" />
      ))}
    </div>
  );
}
