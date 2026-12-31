import { useEffect, useRef, useState } from 'react';
import type { CalculationResult, Entry, FullRunResponse, Ledger, PrePeriod } from '@yuliu/shared';

const MAX_CACHE_ENTRIES = 80;
const computeCache = new Map<string, unknown>();

/** Fast 64-bit-ish dual FNV-1a hash in plain JS for sub-0.1ms cache keys */
export function fastHash(input: string): string {
  let h1 = 0x811c9dc5;
  let h2 = 0x01000193;
  for (let i = 0; i < input.length; i++) {
    const c = input.charCodeAt(i);
    h1 ^= c;
    h1 = Math.imul(h1, 0x01000193);
    h2 ^= c + i;
    h2 = Math.imul(h2, 0x85ebca6b);
  }
  return `${(h1 >>> 0).toString(36)}_${(h2 >>> 0).toString(36)}`;
}

/**
 * Builds a fast deterministic fingerprint (<0.1ms) for (ledger, prePeriod, entries).
 * Used to share & memoize expensive financial analyses across Overview, MobileApp, and Modals.
 */
export function getLedgerFingerprint(
  ledger: Ledger,
  prePeriod: PrePeriod,
  entries: Entry[],
): string {
  const parts: string[] = [
    ledger.id,
    ledger.updatedAt,
    ledger.startDate,
    ledger.startingCash,
    String(ledger.paydayDay),
    String(ledger.horizonMonths),
    ledger.birthDate ?? '',
    JSON.stringify(ledger.planGroups ?? null),
    JSON.stringify(ledger.liquidityPool ?? null),
    JSON.stringify(ledger.retirementProfile ?? null),
    JSON.stringify(ledger.wealthGoal ?? null),
    JSON.stringify(ledger.lifeGoals ?? null),
    JSON.stringify(ledger.partnerProfile ?? null),
    JSON.stringify(ledger.unexpectedBuffer ?? null),
    JSON.stringify(ledger.rollingAnchor ?? null),
    JSON.stringify(ledger.cashAdvanceConfig ?? null),
    String(ledger.dailyExpenses?.length ?? 0),
    ledger.dailyExpenses?.[ledger.dailyExpenses.length - 1]?.id ?? '',
    prePeriod.startDate,
    prePeriod.endDate,
    String(prePeriod.actualSpent ?? ''),
    String(entries.length),
  ];
  for (let i = 0; i < entries.length; i++) {
    const e = entries[i];
    parts.push(
      `${e.id}:${e.isActive ? 1 : 0}:${e.groupId ?? ''}:${e.updatedAt}:${e.branchMode ?? ''}:${e.probability}`,
    );
  }
  return fastHash(parts.join('|'));
}

export function getCachedCompute<T>(key: string): T | undefined {
  if (!computeCache.has(key)) return undefined;
  const val = computeCache.get(key) as T;
  // Refresh LRU order
  computeCache.delete(key);
  computeCache.set(key, val);
  return val;
}

export function setCachedCompute<T>(key: string, value: T): T {
  if (computeCache.has(key)) {
    computeCache.delete(key);
  } else if (computeCache.size >= MAX_CACHE_ENTRIES) {
    const oldestKey = computeCache.keys().next().value;
    if (oldestKey !== undefined) {
      computeCache.delete(oldestKey);
    }
  }
  computeCache.set(key, value);
  return value;
}

export function getOrComputeCached<T>(key: string, compute: () => T): T {
  const hit = getCachedCompute<T>(key);
  if (hit !== undefined) return hit;
  return setCachedCompute(key, compute());
}

/** Build a stable CalculationResult object from FullRunResponse without re-running calculateCashflow */
export function runDataToCalculationResult(runData: FullRunResponse): CalculationResult {
  return {
    paramsHash: runData.run.paramsHash,
    columns: runData.columns,
    events: runData.events,
    monthlyViews: runData.monthlyViews,
    identityCheck: runData.run.identityCheck,
    summary: runData.run.summary,
  };
}

/**
 * Deferred non-blocking compute hook backed by the shared LRU cache:
 * - Cache HIT  -> returns `{ data, computing: false }` synchronously on Frame 1 (0ms!).
 * - Cache MISS -> returns `{ data: prevData | null, computing: true }` on Frame 1 so modal open
 *                 animations paint immediately (<16ms), then executes compute right after Frame 1
 *                 via `requestAnimationFrame -> setTimeout(0)` and caches the result!
 */
export function useDeferredCompute<T>(
  cacheKey: string | null,
  compute: () => T,
  options?: { keepPrevious?: boolean },
): { data: T | null; computing: boolean } {
  const keepPrevious = options?.keepPrevious ?? true;
  const computeRef = useRef(compute);
  computeRef.current = compute;

  const cachedNow = cacheKey !== null ? getCachedCompute<T>(cacheKey) : undefined;

  const [settled, setSettled] = useState<{ key: string | null; value: T | null }>(() => ({
    key: cacheKey,
    value: cachedNow ?? null,
  }));

  useEffect(() => {
    if (cacheKey === null) {
      setSettled((prev) => (prev.key === null && prev.value === null ? prev : { key: null, value: null }));
      return;
    }

    const hit = getCachedCompute<T>(cacheKey);
    if (hit !== undefined) {
      setSettled((prev) =>
        prev.key === cacheKey && prev.value === hit ? prev : { key: cacheKey, value: hit },
      );
      return;
    }

    let cancelled = false;
    let timerId: number | null = null;
    const rafId = window.requestAnimationFrame(() => {
      if (cancelled) return;
      timerId = window.setTimeout(() => {
        if (cancelled) return;
        const result = setCachedCompute(cacheKey, computeRef.current());
        if (!cancelled) {
          setSettled({ key: cacheKey, value: result });
        }
      }, 0);
    });

    return () => {
      cancelled = true;
      window.cancelAnimationFrame(rafId);
      if (timerId !== null) window.clearTimeout(timerId);
    };
  }, [cacheKey]);

  if (cacheKey === null) {
    return { data: null, computing: false };
  }
  if (cachedNow !== undefined) {
    return { data: cachedNow, computing: false };
  }
  if (settled.key === cacheKey && settled.value !== null) {
    return { data: settled.value, computing: false };
  }
  return {
    data: keepPrevious ? settled.value : null,
    computing: true,
  };
}
