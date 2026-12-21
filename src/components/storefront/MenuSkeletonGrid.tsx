import React from 'react';

interface MenuSkeletonGridProps {
  count?: number;
}

export const MenuSkeletonGrid: React.FC<MenuSkeletonGridProps> = ({ count = 6 }) => {
  return (
    <div
      aria-busy="true"
      aria-label="Loading menu items"
      className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3"
    >
      {Array.from({ length: count }).map((_, idx) => (
        <div
          key={idx}
          className="flex h-full flex-col overflow-hidden rounded-3xl border border-amber-900/10 bg-[#FFFDF9] shadow-sm dark:border-white/10 dark:bg-[#242C30]"
        >
          <div className="h-1.5 w-full bg-gradient-to-r from-[#F2B705]/60 to-[#A61C28]/60" />

          <div className="skeleton-shimmer aspect-[16/10] w-full bg-[#FAF6EE] dark:bg-[#1B2124]" />

          <div className="flex flex-1 flex-col space-y-3 p-4">
            <div className="flex items-start justify-between gap-3">
              <div className="skeleton-shimmer h-5 w-3/5 rounded-lg bg-[#FAF6EE] dark:bg-[#1B2124]" />
              <div className="skeleton-shimmer h-6 w-16 rounded-xl bg-[#FAF6EE] dark:bg-[#1B2124]" />
            </div>

            <div className="space-y-1.5">
              <div className="skeleton-shimmer h-3 w-full rounded bg-[#FAF6EE] dark:bg-[#1B2124]" />
              <div className="skeleton-shimmer h-3 w-4/5 rounded bg-[#FAF6EE] dark:bg-[#1B2124]" />
            </div>

            <div className="flex gap-2 pt-1">
              <div className="skeleton-shimmer h-5 w-20 rounded-full bg-[#FAF6EE] dark:bg-[#1B2124]" />
              <div className="skeleton-shimmer h-5 w-24 rounded-full bg-[#FAF6EE] dark:bg-[#1B2124]" />
            </div>

            <div className="mt-auto pt-3">
              <div className="skeleton-shimmer h-10 w-full rounded-xl bg-[#FAF6EE] dark:bg-[#1B2124]" />
            </div>
          </div>
        </div>
      ))}
    </div>
  );
};
