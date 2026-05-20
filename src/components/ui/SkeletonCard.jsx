import React from 'react';

export function SkeletonLine({ className = '' }) {
  return (
    <div className={`shimmer rounded-md bg-gray-200 dark:bg-white/10 ${className}`} />
  );
}

export function SkeletonCard({ className = '' }) {
  return (
    <div className={`bg-white dark:bg-white/5 rounded-2xl p-4 card-shadow ${className}`}>
      <div className="flex items-start gap-3">
        <div className="shimmer w-12 h-12 rounded-xl bg-gray-200 dark:bg-white/10 shrink-0" />
        <div className="flex-1 space-y-2">
          <SkeletonLine className="h-4 w-3/4" />
          <SkeletonLine className="h-3 w-1/2" />
        </div>
      </div>
      <div className="mt-4 space-y-2">
        <SkeletonLine className="h-3 w-full" />
        <SkeletonLine className="h-3 w-5/6" />
      </div>
      <div className="mt-4 flex gap-2">
        <SkeletonLine className="h-6 w-20 rounded-full" />
        <SkeletonLine className="h-6 w-16 rounded-full" />
      </div>
    </div>
  );
}

export function SkeletonStatCard({ className = '' }) {
  return (
    <div className={`bg-white dark:bg-white/5 rounded-2xl p-5 card-shadow ${className}`}>
      <SkeletonLine className="h-3 w-24 mb-3" />
      <SkeletonLine className="h-8 w-20 mb-2" />
      <SkeletonLine className="h-3 w-16" />
    </div>
  );
}

export function SkeletonList({ count = 4 }) {
  return (
    <div className="space-y-3">
      {Array.from({ length: count }).map((_, i) => (
        <SkeletonCard key={i} />
      ))}
    </div>
  );
}