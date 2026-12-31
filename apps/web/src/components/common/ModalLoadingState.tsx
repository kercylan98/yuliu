import { useEffect, useState } from 'react';
import { Loader2 } from 'lucide-react';

/**
 * Lightweight delayed fallback for React.Suspense around lazy modal chunks.
 * Stays invisible for the first 120ms so prefetched/fast chunks never flash a spinner,
 * and shows a subtle centered loading pill if a slow network takes longer.
 */
export function ModalChunkFallback() {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const id = window.setTimeout(() => setVisible(true), 120);
    return () => window.clearTimeout(id);
  }, []);

  if (!visible) return null;

  return (
    <div className="pointer-events-none fixed inset-0 z-50 flex items-center justify-center">
      <div className="flex items-center gap-2 rounded-full border border-zinc-200/80 bg-white/95 px-4 py-2 text-xs font-medium text-zinc-600 shadow-lg dark:border-zinc-700/80 dark:bg-zinc-900/95 dark:text-zinc-300">
        <Loader2 className="h-3.5 w-3.5 animate-spin text-teal-600 dark:text-teal-400" />
        <span>正在载入组件...</span>
      </div>
    </div>
  );
}

/**
 * Clean pulsing skeleton displayed inside an already-open modal shell while
 * Frame-2 deferred decimal.js engine calculation completes (typically 15-180ms cold, 0ms cached).
 */
export function ModalComputeSkeleton({ label = '正在精确演算账本数据...' }: { label?: string }) {
  return (
    <div className="space-y-4 p-5">
      <div className="flex items-center gap-2 text-xs font-medium text-zinc-400">
        <Loader2 className="h-3.5 w-3.5 animate-spin text-teal-600 dark:text-teal-400" />
        <span>{label}</span>
      </div>
      <div className="grid gap-3 sm:grid-cols-3">
        <div className="h-24 animate-pulse rounded-2xl bg-zinc-100 dark:bg-zinc-800/70" />
        <div className="h-24 animate-pulse rounded-2xl bg-zinc-100 dark:bg-zinc-800/70" />
        <div className="h-24 animate-pulse rounded-2xl bg-zinc-100 dark:bg-zinc-800/70" />
      </div>
      <div className="h-52 animate-pulse rounded-2xl bg-zinc-100/90 dark:bg-zinc-800/60" />
      <div className="grid gap-3 sm:grid-cols-2">
        <div className="h-28 animate-pulse rounded-2xl bg-zinc-100/80 dark:bg-zinc-800/50" />
        <div className="h-28 animate-pulse rounded-2xl bg-zinc-100/80 dark:bg-zinc-800/50" />
      </div>
    </div>
  );
}
