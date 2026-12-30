import { useCallback, useLayoutEffect, useRef, useState, type ReactNode } from 'react';

export interface SegmentedTabItem<T extends string = string> {
  id: T;
  label: string;
  count?: number;
  icon?: ReactNode;
  activeClass?: string;
  activeTextClass?: string;
}

interface SegmentedTabsProps<T extends string = string> {
  items: Array<SegmentedTabItem<T>>;
  value: T;
  onChange: (value: T) => void;
  variant?: 'nav' | 'filter' | 'grid';
  size?: 'sm' | 'md';
  className?: string;
}

/**
 * Zero-jitter Segmented Control with a GPU-accelerated sliding indicator pill.
 * Keeps consistent font-weight across states so tabs never shift horizontally on click.
 */
export function SegmentedTabs<T extends string = string>({
  items,
  value,
  onChange,
  variant = 'nav',
  size = 'sm',
  className = '',
}: SegmentedTabsProps<T>) {
  const containerRef = useRef<HTMLDivElement>(null);
  const btnRefs = useRef<Map<string, HTMLButtonElement>>(new Map());
  const [pill, setPill] = useState<{ left: number; width: number; top: number; height: number } | null>(null);
  const [ready, setReady] = useState(false);
  const [containerWidth, setContainerWidth] = useState<number>(600);

  const measure = useCallback(() => {
    const container = containerRef.current;
    const activeBtn = btnRefs.current.get(value);
    if (container && container.clientWidth > 0) {
      setContainerWidth(container.clientWidth);
    }
    if (!container || !activeBtn) return;
    setPill({
      left: activeBtn.offsetLeft,
      width: activeBtn.offsetWidth,
      top: activeBtn.offsetTop,
      height: activeBtn.offsetHeight,
    });
  }, [value]);

  useLayoutEffect(() => {
    measure();
    // Enable smooth glide AFTER first layout measurement so initial paint never slides in from 0
    const raf = requestAnimationFrame(() => setReady(true));
    return () => cancelAnimationFrame(raf);
  }, [measure, items]);

  useLayoutEffect(() => {
    const container = containerRef.current;
    if (!container || typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver(() => measure());
    ro.observe(container);
    return () => ro.disconnect();
  }, [measure]);

  const activeItem = items.find((i) => i.id === value);

  const containerStyle =
    variant === 'filter'
      ? 'surface-card relative inline-flex flex-wrap items-center gap-0.5 rounded-xl p-1'
      : variant === 'grid'
        ? 'relative grid gap-1 rounded-xl bg-zinc-100/90 p-1 dark:bg-zinc-900'
        : 'scroll-rail relative inline-flex h-8 max-w-full items-center gap-0.5 overflow-x-auto rounded-xl bg-zinc-100/90 p-0.5 dark:bg-zinc-900';

  const defaultIndicatorClass =
    variant === 'filter'
      ? 'bg-zinc-900 shadow-xs dark:bg-zinc-100'
      : variant === 'grid'
        ? activeItem?.activeClass || 'bg-zinc-900 shadow-xs dark:bg-zinc-100'
        : 'bg-white shadow-xs dark:bg-zinc-800';

  const padClass =
    size === 'md'
      ? 'h-8 px-3.5 text-xs'
      : variant === 'grid'
        ? 'py-2 sm:py-1.5 text-[11px]'
        : 'h-7 px-3 text-xs';

  // On narrow screens & iPhone Duo half-pane drawers (< 380px), wrap 5–6 tab grids into 2 clean 3-col rows
  // so every button label is 100% readable without ellipsis!
  const gridCols =
    variant === 'grid'
      ? items.length >= 5 && containerWidth < 380
        ? 3
        : items.length === 4 && containerWidth < 310
          ? 2
          : items.length
      : items.length;

  return (
    <div
      ref={containerRef}
      role="tablist"
      style={
        variant === 'grid'
          ? { gridTemplateColumns: `repeat(${gridCols}, minmax(0, 1fr))` }
          : undefined
      }
      className={`${containerStyle} ${className}`}
    >
      {/* Hardware-accelerated sliding active pill */}
      {pill && (
        <span
          aria-hidden="true"
          style={{
            transform: `translate3d(${pill.left}px, ${pill.top}px, 0)`,
            width: `${pill.width}px`,
            height: `${pill.height}px`,
            transition: ready
              ? 'transform 240ms cubic-bezier(0.22, 1, 0.36, 1), width 240ms cubic-bezier(0.22, 1, 0.36, 1), background-color 180ms ease'
              : 'none',
          }}
          className={`pointer-events-none absolute top-0 left-0 z-0 rounded-lg ${defaultIndicatorClass}`}
        />
      )}

      {items.map((item) => {
        const active = item.id === value;
        const activeTextClass =
          item.activeTextClass ??
          (variant === 'filter'
            ? 'text-white dark:text-zinc-900'
            : variant === 'grid'
              ? !item.activeClass
                ? 'text-white dark:text-zinc-900'
                : item.activeClass.includes('text-zinc-950')
                  ? 'text-white dark:text-zinc-950'
                  : item.activeClass.includes('dark:text-zinc-900')
                    ? 'text-white dark:text-zinc-900'
                    : 'text-white'
              : 'text-zinc-900 dark:text-zinc-50');

        return (
          <button
            key={item.id}
            ref={(el) => {
              if (el) btnRefs.current.set(item.id, el);
              else btnRefs.current.delete(item.id);
            }}
            type="button"
            role="tab"
            aria-selected={active}
            onClick={() => onChange(item.id)}
            className={`relative z-10 inline-flex min-w-0 shrink-0 items-center justify-center gap-1 rounded-lg font-medium select-none transition-colors duration-150 active:scale-[0.97] ${
              variant === 'grid' ? 'flex-col px-1.5 text-center leading-tight' : 'whitespace-nowrap'
            } ${padClass} ${
              active
                ? activeTextClass
                : 'text-zinc-500 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-100'
            }`}
          >
            {item.icon}
            <span
              className={
                variant === 'grid'
                  ? 'max-w-full whitespace-normal break-words leading-tight'
                  : 'whitespace-nowrap'
              }
            >
              {item.label}
            </span>
            {item.count !== undefined && (
              <span
                className={`text-[10px] tabular-nums transition-opacity duration-150 ${
                  active ? 'opacity-70' : 'text-zinc-400'
                }`}
              >
                {item.count}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}
