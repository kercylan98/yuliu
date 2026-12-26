import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Check, ChevronDown } from 'lucide-react';

export interface SelectOption {
  value: string;
  label: string;
  badge?: string;
  description?: string;
}

interface SelectProps {
  value: string;
  options: SelectOption[];
  onChange: (value: string) => void;
  placeholder?: string;
  disabled?: boolean;
  size?: 'sm' | 'md';
  variant?: 'subtle' | 'bordered' | 'accent';
  align?: 'left' | 'right';
  className?: string;
  menuClassName?: string;
}

/**
 * Custom animated dropdown replacing all native <select> elements.
 * Renders its listbox via a #root portal with viewport-clamped auto-flip positioning,
 * so it is NEVER clipped by overflow:hidden accordions, drawers, or modals, while staying
 * inside #root for automatic 5-language DOM localization.
 */
export function Select({
  value,
  options,
  onChange,
  placeholder = '请选择',
  disabled = false,
  size = 'sm',
  variant = 'subtle',
  align = 'left',
  className = '',
  menuClassName = '',
}: SelectProps) {
  const [open, setOpen] = useState(false);
  const [focusedIndex, setFocusedIndex] = useState(-1);
  const [menuStyle, setMenuStyle] = useState<{
    top: number;
    left: number;
    minWidth: number;
    maxHeight: number;
  } | null>(null);

  const triggerRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);

  const selected = options.find((o) => o.value === value) ?? null;

  useLayoutEffect(() => {
    if (!open || !triggerRef.current) {
      setMenuStyle(null);
      return;
    }

    const updatePosition = () => {
      const btn = triggerRef.current;
      if (!btn) return;
      const r = btn.getBoundingClientRect();
      const vw = window.innerWidth;
      const vh = window.innerHeight;
      const estItemH = options.some((o) => o.description) ? 50 : 34;
      const desiredH = Math.min(256, Math.max(44, options.length * estItemH + 10));
      const minW = Math.max(180, Math.round(r.width));

      const spaceBelow = vh - r.bottom - 10;
      const spaceAbove = r.top - 10;
      const openUp = spaceBelow < desiredH && spaceAbove > spaceBelow;

      const maxHeight = Math.max(
        110,
        Math.min(256, openUp ? spaceAbove - 6 : spaceBelow - 6),
      );
      const actualH = Math.min(desiredH, maxHeight);
      const top = openUp
        ? Math.max(8, r.top - actualH - 6)
        : Math.min(r.bottom + 6, vh - actualH - 8);

      const rawLeft = align === 'right' ? r.right - minW : r.left;
      const left = Math.max(10, Math.min(rawLeft, vw - minW - 10));

      setMenuStyle({ top, left, minWidth: minW, maxHeight });
    };

    updatePosition();
    const onScroll = (e: Event) => {
      // Ignore scrolling inside the dropdown menu itself
      if (menuRef.current && e.target instanceof Node && menuRef.current.contains(e.target)) {
        return;
      }
      updatePosition();
    };
    window.addEventListener('resize', updatePosition);
    window.addEventListener('scroll', onScroll, true);
    return () => {
      window.removeEventListener('resize', updatePosition);
      window.removeEventListener('scroll', onScroll, true);
    };
  }, [open, align, options]);

  useEffect(() => {
    if (!open) return;
    const currentIdx = options.findIndex((o) => o.value === value);
    setFocusedIndex(currentIdx >= 0 ? currentIdx : 0);

    const onPointerDown = (e: MouseEvent) => {
      const target = e.target as Node;
      if (
        triggerRef.current?.contains(target) ||
        menuRef.current?.contains(target)
      ) {
        return;
      }
      setOpen(false);
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setOpen(false);
      } else if (e.key === 'ArrowDown') {
        e.preventDefault();
        setFocusedIndex((i) => (i + 1) % Math.max(1, options.length));
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        setFocusedIndex((i) => (i - 1 + options.length) % Math.max(1, options.length));
      } else if (e.key === 'Enter' && focusedIndex >= 0 && options[focusedIndex]) {
        e.preventDefault();
        onChange(options[focusedIndex].value);
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', onPointerDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('mousedown', onPointerDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [open, options, value, focusedIndex, onChange]);

  const sizeClass = size === 'sm' ? 'h-8 px-2.5 text-xs' : 'h-9 px-3 text-[13px]';
  const variantClass =
    variant === 'accent'
      ? 'bg-indigo-50 text-indigo-700 ring-1 ring-indigo-200/80 hover:bg-indigo-100/70 dark:bg-indigo-500/15 dark:text-indigo-300 dark:ring-indigo-400/30'
      : variant === 'bordered'
        ? 'bg-white text-zinc-800 ring-1 ring-zinc-200/90 hover:ring-zinc-300 hover:bg-zinc-50/60 dark:bg-zinc-900 dark:text-zinc-100 dark:ring-zinc-700 dark:hover:ring-zinc-600 dark:hover:bg-zinc-800/70'
        : 'bg-zinc-100/85 text-zinc-700 hover:bg-zinc-200/75 dark:bg-zinc-800/85 dark:text-zinc-200 dark:hover:bg-zinc-800';

  const portalTarget =
    typeof document !== 'undefined'
      ? document.getElementById('root') ?? document.body
      : null;

  return (
    <div className={`relative inline-block ${className}`}>
      <button
        ref={triggerRef}
        type="button"
        disabled={disabled}
        aria-expanded={open}
        aria-haspopup="listbox"
        onClick={() => !disabled && setOpen((v) => !v)}
        className={`btn-press inline-flex w-full items-center justify-between gap-2 rounded-lg font-medium disabled:opacity-50 ${sizeClass} ${variantClass} ${
          open ? 'ring-2 ring-zinc-900/15 dark:ring-zinc-100/20' : ''
        }`}
      >
        <span className="truncate">{selected ? selected.label : placeholder}</span>
        <ChevronDown
          className={`h-3.5 w-3.5 shrink-0 opacity-60 transition-transform duration-200 ease-out ${
            open ? 'rotate-180 opacity-100' : ''
          }`}
        />
      </button>

      {open &&
        menuStyle &&
        portalTarget &&
        createPortal(
          <div
            ref={menuRef}
            role="listbox"
            style={{
              top: menuStyle.top,
              left: menuStyle.left,
              minWidth: menuStyle.minWidth,
              maxHeight: menuStyle.maxHeight,
            }}
            className={`animate-pop-in surface-elevated fixed z-[90] overflow-y-auto rounded-xl p-1 ${menuClassName}`}
          >
            {options.map((opt, idx) => {
              const active = opt.value === value;
              const highlighted = idx === focusedIndex && !active;
              return (
                <button
                  key={opt.value}
                  type="button"
                  role="option"
                  aria-selected={active}
                  onMouseEnter={() => setFocusedIndex(idx)}
                  onClick={() => {
                    onChange(opt.value);
                    setOpen(false);
                  }}
                  className={`btn-press flex w-full items-center justify-between gap-3 rounded-lg px-2.5 py-2 text-left text-xs font-medium ${
                    active
                      ? 'bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-900'
                      : highlighted
                        ? 'bg-zinc-100 text-zinc-900 dark:bg-zinc-800 dark:text-zinc-50'
                        : 'text-zinc-700 hover:bg-zinc-100 dark:text-zinc-200 dark:hover:bg-zinc-800'
                  }`}
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5">
                      <span className="truncate">{opt.label}</span>
                      {opt.badge && (
                        <span
                          className={`rounded px-1.5 py-0.5 text-[10px] ${
                            active
                              ? 'bg-white/20 text-white dark:bg-zinc-900/20 dark:text-zinc-900'
                              : 'bg-zinc-100 text-zinc-500 dark:bg-zinc-800 dark:text-zinc-400'
                          }`}
                        >
                          {opt.badge}
                        </span>
                      )}
                    </div>
                    {opt.description && (
                      <div
                        className={`mt-0.5 truncate text-[11px] font-normal ${
                          active ? 'opacity-75' : 'text-zinc-400 dark:text-zinc-500'
                        }`}
                      >
                        {opt.description}
                      </div>
                    )}
                  </div>
                  {active && <Check className="h-3.5 w-3.5 shrink-0" />}
                </button>
              );
            })}
          </div>,
          portalTarget,
        )}
    </div>
  );
}
