import { useEffect, useRef, useState } from 'react';
import { D } from '@yuliu/shared';
import { usePreferences } from '../../lib/preferences.js';

interface MoneyProps {
  value: string | number | null | undefined;
  showPlus?: boolean;
  dimCents?: boolean;
  animate?: boolean;
  className?: string;
}

/**
 * Harmonized financial numeral component:
 * - Respects user currency symbol & dimmed cents preference
 * - Smooth optional rAF interpolation when probability sliders or scenarios change
 */
export function Money({
  value,
  showPlus = false,
  dimCents,
  animate = false,
  className = '',
}: MoneyProps) {
  const { prefs, currencySymbol } = usePreferences();
  const useDim = dimCents ?? prefs.dimCents;
  const reducedMotion =
    typeof window !== 'undefined' &&
    window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  const shouldAnimate = animate && prefs.animateNumbers && !reducedMotion;

  const targetNum =
    value === null || value === undefined || value === '' ? null : D(value).toNumber();
  const [displayNum, setDisplayNum] = useState<number | null>(targetNum);
  const currentRef = useRef<number | null>(targetNum);

  useEffect(() => {
    if (!shouldAnimate || targetNum === null || currentRef.current === null) {
      currentRef.current = targetNum;
      setDisplayNum(targetNum);
      return;
    }
    const startVal = currentRef.current;
    const diff = targetNum - startVal;
    if (Math.abs(diff) < 0.01) {
      currentRef.current = targetNum;
      setDisplayNum(targetNum);
      return;
    }

    const duration = 260;
    const startTime = performance.now();
    let rafId = 0;

    const tick = (now: number) => {
      const progress = Math.min(1, (now - startTime) / duration);
      const eased = 1 - Math.pow(1 - progress, 3);
      const next = startVal + diff * eased;
      currentRef.current = next;
      setDisplayNum(next);
      if (progress < 1) {
        rafId = requestAnimationFrame(tick);
      } else {
        currentRef.current = targetNum;
        setDisplayNum(targetNum);
      }
    };
    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [targetNum, shouldAnimate]);

  if (displayNum === null) {
    return <span className={`text-zinc-400 dark:text-zinc-500 ${className}`}>待填</span>;
  }

  const d = D(displayNum);
  const neg = d.isNegative();
  const abs = d.abs().toDecimalPlaces(2).toFixed(2);
  const [intPart, decPart] = abs.split('.');
  const formattedInt = intPart.replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  const sign = neg ? '-' : showPlus && d.gt(0) ? '+' : '';

  return (
    <span className={`tabular-nums tracking-[-0.025em] ${className}`}>
      <span className="mr-[1px] font-medium opacity-70">
        {sign}
        {currencySymbol}
      </span>
      <span>{formattedInt}</span>
      <span className={useDim ? 'text-[0.76em] font-medium opacity-45' : ''}>.{decPart}</span>
    </span>
  );
}
