import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Calendar, ChevronLeft, ChevronRight, X } from 'lucide-react';
import type { LangMode } from '../../lib/i18n.js';
import { usePreferences } from '../../lib/preferences.js';

const WEEKDAYS: Record<LangMode, string[]> = {
  'zh-CN': ['一', '二', '三', '四', '五', '六', '日'],
  'zh-TW': ['一', '二', '三', '四', '五', '六', '日'],
  'en-US': ['Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa', 'Su'],
  'ja-JP': ['月', '火', '水', '木', '金', '土', '日'],
  'ko-KR': ['월', '화', '수', '목', '금', '토', '일'],
};

const MONTHS_SHORT: Record<LangMode, string[]> = {
  'zh-CN': ['1月', '2月', '3月', '4月', '5月', '6月', '7月', '8月', '9月', '10月', '11月', '12月'],
  'zh-TW': ['1月', '2月', '3月', '4月', '5月', '6月', '7月', '8月', '9月', '10月', '11月', '12月'],
  'en-US': ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'],
  'ja-JP': ['1月', '2月', '3月', '4月', '5月', '6月', '7月', '8月', '9月', '10月', '11月', '12月'],
  'ko-KR': ['1월', '2월', '3월', '4월', '5월', '6월', '7월', '8월', '9월', '10월', '11월', '12월'],
};

const MONTHS_FULL_EN = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
];

const UI_TEXT: Record<
  LangMode,
  { today: string; thisMonth: string; clear: string; pickDate: string; pickMonth: string }
> = {
  'zh-CN': { today: '今天', thisMonth: '本月', clear: '清除', pickDate: '选择日期', pickMonth: '选择月份' },
  'zh-TW': { today: '今天', thisMonth: '本月', clear: '清除', pickDate: '選擇日期', pickMonth: '選擇月份' },
  'en-US': { today: 'Today', thisMonth: 'This Month', clear: 'Clear', pickDate: 'YYYY-MM-DD', pickMonth: 'YYYY-MM' },
  'ja-JP': { today: '今日', thisMonth: '今月', clear: 'クリア', pickDate: '日付を選択', pickMonth: '年月を選択' },
  'ko-KR': { today: '오늘', thisMonth: '이번 달', clear: '지우기', pickDate: '날짜 선택', pickMonth: '연월 선택' },
};

function pad2(n: number): string {
  return String(n).padStart(2, '0');
}

function getTodayParts(): { y: number; m: number; d: number; iso: string; ym: string } {
  const now = new Date();
  const y = now.getFullYear();
  const m = now.getMonth() + 1;
  const d = now.getDate();
  return { y, m, d, iso: `${y}-${pad2(m)}-${pad2(d)}`, ym: `${y}-${pad2(m)}` };
}

function formatYearOption(year: number, lang: LangMode): string {
  if (lang === 'en-US') return String(year);
  if (lang === 'ko-KR') return `${year}년`;
  return `${year}年`;
}

function formatMonthDisplay(ym: string, lang: LangMode): string {
  const match = ym.match(/^(\d{4})-(\d{2})$/);
  if (!match) return ym;
  const y = Number(match[1]);
  const m = Number(match[2]);
  if (m < 1 || m > 12) return ym;
  if (lang === 'en-US') return `${MONTHS_SHORT['en-US'][m - 1]} ${y}`;
  if (lang === 'ko-KR') return `${y}.${pad2(m)}`;
  return `${y}-${pad2(m)}`;
}

function useFloatingPosition(
  open: boolean,
  triggerRef: React.RefObject<HTMLButtonElement | null>,
  popWidth: number,
  popHeight: number,
) {
  const [pos, setPos] = useState<{ top: number; left: number } | null>(null);

  useLayoutEffect(() => {
    if (!open || !triggerRef.current) {
      setPos(null);
      return;
    }
    const update = () => {
      const el = triggerRef.current;
      if (!el) return;
      const r = el.getBoundingClientRect();
      const vw = window.innerWidth;
      const vh = window.innerHeight;
      const spaceBelow = vh - r.bottom - 12;
      const top =
        spaceBelow >= popHeight || spaceBelow >= r.top
          ? Math.min(r.bottom + 6, vh - popHeight - 8)
          : Math.max(8, r.top - popHeight - 6);
      const left = Math.max(10, Math.min(r.left, vw - popWidth - 10));
      setPos({ top, left });
    };
    update();
    window.addEventListener('resize', update);
    window.addEventListener('scroll', update, true);
    return () => {
      window.removeEventListener('resize', update);
      window.removeEventListener('scroll', update, true);
    };
  }, [open, triggerRef, popWidth, popHeight]);

  return pos;
}

interface CommonPickerProps {
  value: string;
  onChange: (next: string) => void;
  disabled?: boolean;
  clearable?: boolean;
  placeholder?: string;
  className?: string;
  size?: 'xs' | 'sm' | 'md';
  /** Optional initial calendar year when value is empty (e.g. 1998 for birthDate pickers) */
  defaultViewYear?: number;
  /** Optional lower ISO date bound YYYY-MM-DD */
  minDate?: string;
  /** Optional upper ISO date bound YYYY-MM-DD */
  maxDate?: string;
}

const SIZE_CLASSES: Record<'xs' | 'sm' | 'md', string> = {
  xs: 'h-7 px-2 text-[11px] rounded-md',
  sm: 'h-8 px-2.5 text-xs rounded-lg',
  md: 'h-10 px-3 text-sm sm:h-8 sm:px-2.5 sm:text-xs rounded-xl sm:rounded-lg',
};

/**
 * Fully localized 5-language Date Picker (replaces OS-locale native <input type="date">).
 */
export function DatePicker({
  value,
  onChange,
  disabled = false,
  clearable = false,
  placeholder,
  className = '',
  size = 'md',
  defaultViewYear,
  minDate,
  maxDate,
}: CommonPickerProps) {
  const { prefs } = usePreferences();
  const lang = prefs.lang;
  const ui = UI_TEXT[lang];
  const today = getTodayParts();

  const parsed = (() => {
    const m = (value || '').match(/^(\d{4})-(\d{2})-(\d{2})$/);
    if (!m) return null;
    return { y: Number(m[1]), m: Number(m[2]), d: Number(m[3]) };
  })();

  const initialYear = parsed?.y ?? defaultViewYear ?? today.y;
  const initialMonth = parsed?.m ?? (defaultViewYear && !parsed ? 1 : today.m);

  const [open, setOpen] = useState(false);
  const [viewYear, setViewYear] = useState(initialYear);
  const [viewMonth, setViewMonth] = useState(initialMonth);

  const triggerRef = useRef<HTMLButtonElement>(null);
  const popRef = useRef<HTMLDivElement>(null);
  const pos = useFloatingPosition(open, triggerRef, 272, 316);

  useEffect(() => {
    if (open) {
      setViewYear(parsed?.y ?? defaultViewYear ?? today.y);
      setViewMonth(parsed?.m ?? (defaultViewYear && !parsed ? 1 : today.m));
    }
  }, [open, parsed?.y, parsed?.m, defaultViewYear, today.y, today.m]);

  const minYearBound = minDate && /^\d{4}/.test(minDate) ? Number(minDate.slice(0, 4)) : 1935;
  const maxYearBound =
    maxDate && /^\d{4}/.test(maxDate)
      ? Number(maxDate.slice(0, 4))
      : Math.max(today.y + 40, viewYear + 5);
  const yearOptions: number[] = [];
  for (let y = maxYearBound; y >= minYearBound; y--) {
    yearOptions.push(y);
  }

  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => {
      const target = e.target as Node;
      if (
        triggerRef.current?.contains(target) ||
        popRef.current?.contains(target)
      ) {
        return;
      }
      setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', onDown);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDown);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  const stepMonth = (delta: number) => {
    const total = viewYear * 12 + (viewMonth - 1) + delta;
    setViewYear(Math.floor(total / 12));
    setViewMonth((total % 12 + 12) % 12 + 1);
  };

  // Build 42-cell Monday-start calendar grid
  const firstDowMon = (new Date(Date.UTC(viewYear, viewMonth - 1, 1)).getUTCDay() + 6) % 7;
  const daysInMonth = new Date(Date.UTC(viewYear, viewMonth, 0)).getUTCDate();
  const prevMonthDays = new Date(Date.UTC(viewYear, viewMonth - 1, 0)).getUTCDate();

  const cells: Array<{ iso: string; day: number; inMonth: boolean }> = [];
  for (let i = firstDowMon - 1; i >= 0; i--) {
    const d = prevMonthDays - i;
    const pm = viewMonth === 1 ? 12 : viewMonth - 1;
    const py = viewMonth === 1 ? viewYear - 1 : viewYear;
    cells.push({ iso: `${py}-${pad2(pm)}-${pad2(d)}`, day: d, inMonth: false });
  }
  for (let d = 1; d <= daysInMonth; d++) {
    cells.push({ iso: `${viewYear}-${pad2(viewMonth)}-${pad2(d)}`, day: d, inMonth: true });
  }
  while (cells.length < 42) {
    const d = cells.length - (firstDowMon + daysInMonth) + 1;
    const nm = viewMonth === 12 ? 1 : viewMonth + 1;
    const ny = viewMonth === 12 ? viewYear + 1 : viewYear;
    cells.push({ iso: `${ny}-${pad2(nm)}-${pad2(d)}`, day: d, inMonth: false });
  }

  return (
    <div data-no-i18n className={`relative ${className}`}>
      <button
        ref={triggerRef}
        type="button"
        disabled={disabled}
        onClick={() => !disabled && setOpen((v) => !v)}
        className={`flex w-full items-center justify-between gap-1.5 border border-zinc-200/90 bg-white font-medium tabular-nums text-zinc-800 transition hover:border-zinc-300 disabled:opacity-50 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-200 dark:hover:border-zinc-600 ${
          open ? 'ring-2 ring-zinc-900/15 dark:ring-zinc-100/20' : ''
        } ${SIZE_CLASSES[size]}`}
      >
        <span className={`truncate ${value ? '' : 'font-normal text-zinc-400'}`}>
          {value || placeholder || ui.pickDate}
        </span>
        <span className="flex shrink-0 items-center gap-1">
          {clearable && value && !disabled && (
            <span
              role="button"
              tabIndex={-1}
              onClick={(e) => {
                e.stopPropagation();
                onChange('');
              }}
              className="rounded p-0.5 text-zinc-400 hover:bg-zinc-100 hover:text-zinc-700 dark:hover:bg-zinc-800 dark:hover:text-zinc-200"
            >
              <X className="h-3 w-3" />
            </span>
          )}
          <Calendar className="h-3.5 w-3.5 text-zinc-400" />
        </span>
      </button>

      {open &&
        pos &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            ref={popRef}
            data-no-i18n
            style={{ top: pos.top, left: pos.left, width: 272 }}
            className="animate-pop-in surface-elevated fixed z-[90] rounded-2xl p-3 text-xs select-none"
          >
            {/* Header with instant Year & Month selectors (fast jumping to birth years or long horizons!) */}
            <div className="mb-2 flex items-center justify-between gap-1">
              <button
                type="button"
                onClick={() => stepMonth(-1)}
                className="btn-icon rounded-lg p-1 text-zinc-500 hover:bg-zinc-100 hover:text-zinc-900 dark:text-zinc-400 dark:hover:bg-zinc-800 dark:hover:text-zinc-100"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
              <div className="flex items-center gap-1 font-semibold text-zinc-900 tabular-nums dark:text-zinc-100">
                <select
                  aria-label="Year"
                  value={viewYear}
                  onChange={(e) => setViewYear(Number(e.target.value))}
                  className="cursor-pointer rounded-md border border-transparent bg-transparent px-1 py-0.5 text-xs font-semibold text-zinc-900 hover:bg-zinc-100 focus:border-zinc-300 focus:outline-none dark:text-zinc-100 dark:hover:bg-zinc-800 dark:focus:border-zinc-700"
                >
                  {yearOptions.map((y) => (
                    <option key={y} value={y} className="bg-white text-zinc-900 dark:bg-zinc-900 dark:text-zinc-100">
                      {formatYearOption(y, lang)}
                    </option>
                  ))}
                </select>
                <select
                  aria-label="Month"
                  value={viewMonth}
                  onChange={(e) => setViewMonth(Number(e.target.value))}
                  className="cursor-pointer rounded-md border border-transparent bg-transparent px-1 py-0.5 text-xs font-semibold text-zinc-900 hover:bg-zinc-100 focus:border-zinc-300 focus:outline-none dark:text-zinc-100 dark:hover:bg-zinc-800 dark:focus:border-zinc-700"
                >
                  {MONTHS_SHORT[lang].map((mLabel, i) => (
                    <option
                      key={i + 1}
                      value={i + 1}
                      className="bg-white text-zinc-900 dark:bg-zinc-900 dark:text-zinc-100"
                    >
                      {lang === 'en-US' ? MONTHS_FULL_EN[i].slice(0, 3) : mLabel}
                    </option>
                  ))}
                </select>
              </div>
              <button
                type="button"
                onClick={() => stepMonth(1)}
                className="btn-icon rounded-lg p-1 text-zinc-500 hover:bg-zinc-100 hover:text-zinc-900 dark:text-zinc-400 dark:hover:bg-zinc-800 dark:hover:text-zinc-100"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>

            {/* Weekday Row */}
            <div className="mb-1 grid grid-cols-7 text-center text-[10px] font-medium text-zinc-400">
              {WEEKDAYS[lang].map((w) => (
                <div key={w} className="py-1">
                  {w}
                </div>
              ))}
            </div>

            {/* Days Grid */}
            <div className="grid grid-cols-7 gap-0.5 text-center tabular-nums">
              {cells.map((c) => {
                const isSelected = c.iso === value;
                const isToday = c.iso === today.iso;
                const isOutOfBounds =
                  (minDate ? c.iso < minDate : false) || (maxDate ? c.iso > maxDate : false);
                return (
                  <button
                    key={c.iso}
                    type="button"
                    disabled={isOutOfBounds}
                    onClick={() => {
                      if (isOutOfBounds) return;
                      onChange(c.iso);
                      setOpen(false);
                    }}
                    className={`flex h-8 w-full items-center justify-center rounded-lg text-[11px] font-medium transition ${
                      isOutOfBounds
                        ? 'cursor-not-allowed text-zinc-200 dark:text-zinc-700'
                        : isSelected
                          ? 'bg-zinc-900 font-bold text-white shadow-2xs dark:bg-zinc-100 dark:text-zinc-900'
                          : isToday
                            ? 'bg-teal-50 font-semibold text-teal-700 ring-1 ring-inset ring-teal-300 dark:bg-teal-500/15 dark:text-teal-300 dark:ring-teal-500/40'
                            : c.inMonth
                              ? 'text-zinc-700 hover:bg-zinc-100 dark:text-zinc-200 dark:hover:bg-zinc-800'
                              : 'text-zinc-300 hover:bg-zinc-50 dark:text-zinc-600 dark:hover:bg-zinc-800/50'
                    }`}
                  >
                    {c.day}
                  </button>
                );
              })}
            </div>

            {/* Footer */}
            <div className="mt-2 flex items-center justify-between border-t border-zinc-100 pt-2 text-[11px] dark:border-zinc-800">
              {clearable ? (
                <button
                  type="button"
                  onClick={() => {
                    onChange('');
                    setOpen(false);
                  }}
                  className="rounded-md px-2 py-1 text-zinc-500 hover:bg-zinc-100 hover:text-zinc-800 dark:text-zinc-400 dark:hover:bg-zinc-800 dark:hover:text-zinc-100"
                >
                  {ui.clear}
                </button>
              ) : (
                <span />
              )}
              {(!maxDate || today.iso <= maxDate) && (!minDate || today.iso >= minDate) && (
                <button
                  type="button"
                  onClick={() => {
                    onChange(today.iso);
                    setOpen(false);
                  }}
                  className="rounded-md px-2 py-1 font-medium text-teal-700 hover:bg-teal-50 dark:text-teal-400 dark:hover:bg-teal-500/15"
                >
                  {ui.today}
                </button>
              )}
            </div>
          </div>,
          document.getElementById('root') ?? document.body,
        )}
    </div>
  );
}

/**
 * Fully localized 5-language Year-Month Picker (replaces OS-locale native <input type="month">).
 */
export function MonthPicker({
  value,
  onChange,
  disabled = false,
  clearable = false,
  placeholder,
  className = '',
  size = 'md',
}: CommonPickerProps) {
  const { prefs } = usePreferences();
  const lang = prefs.lang;
  const ui = UI_TEXT[lang];
  const today = getTodayParts();

  const parsed = (() => {
    const m = (value || '').match(/^(\d{4})-(\d{2})$/);
    if (!m) return null;
    return { y: Number(m[1]), m: Number(m[2]) };
  })();

  const [open, setOpen] = useState(false);
  const [viewYear, setViewYear] = useState(parsed?.y ?? today.y);

  const triggerRef = useRef<HTMLButtonElement>(null);
  const popRef = useRef<HTMLDivElement>(null);
  const pos = useFloatingPosition(open, triggerRef, 240, 224);

  useEffect(() => {
    if (open) {
      setViewYear(parsed?.y ?? today.y);
    }
  }, [open, parsed?.y, today.y]);

  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => {
      const target = e.target as Node;
      if (
        triggerRef.current?.contains(target) ||
        popRef.current?.contains(target)
      ) {
        return;
      }
      setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', onDown);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDown);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  return (
    <div data-no-i18n className={`relative ${className}`}>
      <button
        ref={triggerRef}
        type="button"
        disabled={disabled}
        onClick={() => !disabled && setOpen((v) => !v)}
        className={`flex w-full items-center justify-between gap-1.5 border border-zinc-200/90 bg-white font-medium tabular-nums text-zinc-800 transition hover:border-zinc-300 disabled:opacity-50 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-200 dark:hover:border-zinc-600 ${
          open ? 'ring-2 ring-zinc-900/15 dark:ring-zinc-100/20' : ''
        } ${SIZE_CLASSES[size]}`}
      >
        <span className={`truncate ${value ? '' : 'font-normal text-zinc-400'}`}>
          {value ? formatMonthDisplay(value, lang) : placeholder || ui.pickMonth}
        </span>
        <span className="flex shrink-0 items-center gap-1">
          {clearable && value && !disabled && (
            <span
              role="button"
              tabIndex={-1}
              onClick={(e) => {
                e.stopPropagation();
                onChange('');
              }}
              className="rounded p-0.5 text-zinc-400 hover:bg-zinc-100 hover:text-zinc-700 dark:hover:bg-zinc-800 dark:hover:text-zinc-200"
            >
              <X className="h-3 w-3" />
            </span>
          )}
          <Calendar className="h-3.5 w-3.5 text-zinc-400" />
        </span>
      </button>

      {open &&
        pos &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            ref={popRef}
            data-no-i18n
            style={{ top: pos.top, left: pos.left, width: 240 }}
            className="animate-pop-in surface-elevated fixed z-[90] rounded-2xl p-3 text-xs select-none"
          >
            {/* Year Header */}
            <div className="mb-2.5 flex items-center justify-between">
              <button
                type="button"
                onClick={() => setViewYear((y) => y - 1)}
                className="btn-icon rounded-lg p-1 text-zinc-500 hover:bg-zinc-100 hover:text-zinc-900 dark:text-zinc-400 dark:hover:bg-zinc-800 dark:hover:text-zinc-100"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
              <span className="font-bold text-zinc-900 tabular-nums dark:text-zinc-100">
                {viewYear}
              </span>
              <button
                type="button"
                onClick={() => setViewYear((y) => y + 1)}
                className="btn-icon rounded-lg p-1 text-zinc-500 hover:bg-zinc-100 hover:text-zinc-900 dark:text-zinc-400 dark:hover:bg-zinc-800 dark:hover:text-zinc-100"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>

            {/* 3x4 Month Grid */}
            <div className="grid grid-cols-3 gap-1.5 tabular-nums">
              {MONTHS_SHORT[lang].map((label, idx) => {
                const ym = `${viewYear}-${pad2(idx + 1)}`;
                const isSelected = ym === value;
                const isCurrent = ym === today.ym;
                return (
                  <button
                    key={ym}
                    type="button"
                    onClick={() => {
                      onChange(ym);
                      setOpen(false);
                    }}
                    className={`rounded-lg py-2 text-[11px] font-medium transition ${
                      isSelected
                        ? 'bg-zinc-900 font-bold text-white shadow-2xs dark:bg-zinc-100 dark:text-zinc-900'
                        : isCurrent
                          ? 'bg-teal-50 font-semibold text-teal-700 ring-1 ring-inset ring-teal-300 dark:bg-teal-500/15 dark:text-teal-300 dark:ring-teal-500/40'
                          : 'text-zinc-700 hover:bg-zinc-100 dark:text-zinc-200 dark:hover:bg-zinc-800'
                    }`}
                  >
                    {label}
                  </button>
                );
              })}
            </div>

            {/* Footer */}
            <div className="mt-2.5 flex items-center justify-between border-t border-zinc-100 pt-2 text-[11px] dark:border-zinc-800">
              {clearable ? (
                <button
                  type="button"
                  onClick={() => {
                    onChange('');
                    setOpen(false);
                  }}
                  className="rounded-md px-2 py-1 text-zinc-500 hover:bg-zinc-100 hover:text-zinc-800 dark:text-zinc-400 dark:hover:bg-zinc-800 dark:hover:text-zinc-100"
                >
                  {ui.clear}
                </button>
              ) : (
                <span />
              )}
              <button
                type="button"
                onClick={() => {
                  onChange(today.ym);
                  setOpen(false);
                }}
                className="rounded-md px-2 py-1 font-medium text-teal-700 hover:bg-teal-50 dark:text-teal-400 dark:hover:bg-teal-500/15"
              >
                {ui.thisMonth}
              </button>
            </div>
          </div>,
          document.getElementById('root') ?? document.body,
        )}
    </div>
  );
}
