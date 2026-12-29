import {
  useLayoutEffect,
  useRef,
  useState,
  type InputHTMLAttributes,
  type ReactNode,
  type RefObject,
} from 'react';
import { createPortal } from 'react-dom';
import { containsMathOperator, evaluateMoneyExpression } from '@yuliu/shared';
import { fmtMoney } from '../../lib/format.js';
import { usePreferences } from '../../lib/preferences.js';

export const MATH_OPS: Array<{ insert: string; label: string }> = [
  { insert: '+', label: '+' },
  { insert: '-', label: '−' },
  { insert: '*', label: '×' },
  { insert: '/', label: '÷' },
];

interface FloatingPos {
  top: number;
  left: number;
  minWidth: number;
}

/**
 * Zero-layout-shift floating popover anchored to an input via `position: fixed` portal.
 * Never pushes page layout down, never gets clipped by overflow-hidden modals/drawers,
 * and auto-flips above the input when near the bottom of the screen or mobile keyboard.
 */
export function FloatingMathToolbar({
  anchorRef,
  open,
  children,
}: {
  anchorRef: RefObject<HTMLElement | null>;
  open: boolean;
  children: ReactNode;
}) {
  const [pos, setPos] = useState<FloatingPos | null>(null);

  useLayoutEffect(() => {
    if (!open || typeof window === 'undefined') {
      setPos(null);
      return;
    }

    const update = () => {
      const el = anchorRef.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      if (rect.width === 0 && rect.height === 0) return;

      const vv = window.visualViewport;
      const vpW = vv?.width ?? window.innerWidth;
      const vpH = vv?.height ?? window.innerHeight;
      const vpTop = vv?.offsetTop ?? 0;

      const barHeight = 40;
      const desiredW = Math.min(Math.max(rect.width, 232), vpW - 24);
      const maxLeft = Math.max(12, vpW - desiredW - 12);
      const left = Math.max(12, Math.min(rect.left, maxLeft));

      const belowTop = rect.bottom + 6;
      const fitsBelow = belowTop + barHeight <= vpTop + vpH - 8;
      const aboveTop = Math.max(vpTop + 8, rect.top - barHeight - 6);

      setPos({
        top: fitsBelow ? belowTop : aboveTop,
        left,
        minWidth: desiredW,
      });
    };

    update();
    window.addEventListener('scroll', update, { capture: true, passive: true });
    window.addEventListener('resize', update, { passive: true });
    const vv = window.visualViewport;
    vv?.addEventListener('resize', update);
    vv?.addEventListener('scroll', update);
    return () => {
      window.removeEventListener('scroll', update, { capture: true });
      window.removeEventListener('resize', update);
      vv?.removeEventListener('resize', update);
      vv?.removeEventListener('scroll', update);
    };
  }, [open, anchorRef]);

  if (!open || !pos || typeof document === 'undefined') return null;

  return createPortal(
    <div
      style={{
        position: 'fixed',
        top: pos.top,
        left: pos.left,
        minWidth: pos.minWidth,
        maxWidth: 'calc(100vw - 24px)',
      }}
      onMouseDown={(e) => e.preventDefault()}
      className="animate-fade-up surface-elevated z-[95] flex items-center justify-between gap-2 rounded-xl border border-zinc-200/90 px-2 py-1.5 text-[11px] shadow-lg dark:border-zinc-700/90"
    >
      {children}
    </div>,
    document.body,
  );
}

export interface MoneyMathInputProps
  extends Omit<
    InputHTMLAttributes<HTMLInputElement>,
    'type' | 'value' | 'onChange' | 'onBlur' | 'onFocus' | 'onKeyDown'
  > {
  /** Current numeric string value */
  value: string | number | null | undefined;
  /** Called whenever a valid plain number or live-evaluated math result changes */
  onValueChange: (val: string) => void;
  /** Optional callback fired specifically on Enter / "=" / blur commit */
  onCommit?: (val: string) => void;
  /** Allow negative results (default false) */
  allowNegative?: boolean;
  /** Max decimal places when rounding math expressions (default 2) */
  maxDecimals?: number;
  /** Show compact floating + − × ÷ = helper bar on focus (0px layout shift; default true) */
  showMathBar?: boolean;
  /** Optional wrapper className */
  wrapperClassName?: string;
}

/**
 * Money input with built-in Decimal four-operation arithmetic (+ - × ÷ parens).
 * Keeps mobile `inputMode="decimal"` numeric keypad while floating a zero-layout-shift
 * `+ − × ÷ =` portal bar on focus so users can type `900+300+200` or `360/4` effortlessly.
 */
export function MoneyMathInput({
  value,
  onValueChange,
  onCommit,
  allowNegative = false,
  maxDecimals = 2,
  showMathBar = true,
  wrapperClassName = '',
  className = '',
  disabled,
  placeholder,
  ...rest
}: MoneyMathInputProps) {
  const { tr } = usePreferences();
  const inputRef = useRef<HTMLInputElement>(null);
  const externalStr = value === null || value === undefined ? '' : String(value);
  const [draft, setDraft] = useState<string | null>(null);
  const [focused, setFocused] = useState(false);

  const displayVal = draft !== null ? draft : externalStr;
  const hasMath = containsMathOperator(displayVal);
  const liveEval = hasMath
    ? evaluateMoneyExpression(displayVal, { allowNegative, maxDecimals })
    : null;

  const commitDraft = (rawStr: string) => {
    const trimmed = rawStr.trim();
    if (trimmed === '') {
      setDraft(null);
      if (externalStr !== '') onValueChange('');
      onCommit?.('');
      return;
    }
    const evaluated =
      evaluateMoneyExpression(trimmed, { allowNegative, maxDecimals }) ??
      evaluateMoneyExpression(trimmed.replace(/[+\-*/＋－×÷xX(\s]+$/, ''), {
        allowNegative,
        maxDecimals,
      });
    if (evaluated) {
      setDraft(null);
      if (evaluated.formatted !== externalStr) {
        onValueChange(evaluated.formatted);
      }
      onCommit?.(evaluated.formatted);
    } else {
      setDraft(null);
    }
  };

  const insertOperator = (op: string) => {
    if (disabled) return;
    const el = inputRef.current;
    const cur = draft !== null ? draft : externalStr;
    if (el && el.selectionStart !== null && el.selectionEnd !== null) {
      const start = el.selectionStart;
      const end = el.selectionEnd;
      const next = cur.slice(0, start) + op + cur.slice(end);
      setDraft(next);
      requestAnimationFrame(() => {
        el.focus();
        const pos = start + op.length;
        el.setSelectionRange(pos, pos);
      });
    } else {
      const next = cur + op;
      setDraft(next);
      el?.focus();
    }
  };

  const handleChange = (next: string) => {
    setDraft(next);
    const trimmed = next.trim();
    if (trimmed === '') {
      onValueChange('');
      return;
    }
    if (!containsMathOperator(trimmed)) {
      if (/^-?\d*\.?\d*$/.test(trimmed)) {
        if (trimmed !== '-' && trimmed !== '.' && trimmed !== '-.') {
          onValueChange(trimmed);
        }
      }
      return;
    }
    const ev = evaluateMoneyExpression(trimmed, { allowNegative, maxDecimals });
    if (ev) {
      onValueChange(ev.formatted);
    }
  };

  return (
    <div className={`relative ${wrapperClassName}`}>
      <input
        ref={inputRef}
        type="text"
        inputMode="decimal"
        autoComplete="off"
        spellCheck={false}
        disabled={disabled}
        placeholder={placeholder}
        value={displayVal}
        onFocus={() => {
          setFocused(true);
          setDraft(externalStr);
        }}
        onChange={(e) => handleChange(e.target.value)}
        onBlur={() => {
          setFocused(false);
          if (draft !== null) {
            commitDraft(draft);
          }
        }}
        onKeyDown={(e) => {
          if (e.key === 'Enter') {
            if (draft !== null && containsMathOperator(draft)) {
              e.preventDefault();
              commitDraft(draft);
            } else if (draft !== null) {
              commitDraft(draft);
            }
          } else if (e.key === 'Escape') {
            setDraft(null);
            inputRef.current?.blur();
          }
        }}
        className={className}
        {...rest}
      />

      {/* Zero-layout-shift floating math accessory portal */}
      <FloatingMathToolbar anchorRef={inputRef} open={showMathBar && focused && !disabled}>
        <div className="flex items-center gap-1">
          {MATH_OPS.map((op) => (
            <button
              key={op.insert}
              type="button"
              tabIndex={-1}
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => insertOperator(op.insert)}
              className="btn-press inline-flex h-7 w-7 items-center justify-center rounded-lg bg-zinc-100 text-sm font-semibold text-zinc-700 hover:bg-zinc-200 sm:h-6 sm:w-6 sm:text-xs dark:bg-zinc-800 dark:text-zinc-200 dark:hover:bg-zinc-700"
            >
              {op.label}
            </button>
          ))}
          {hasMath && (
            <button
              type="button"
              tabIndex={-1}
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => draft !== null && commitDraft(draft)}
              className="btn-press inline-flex h-7 items-center justify-center rounded-lg bg-teal-600 px-2 text-xs font-bold text-white hover:bg-teal-700 sm:h-6"
            >
              =
            </button>
          )}
        </div>

        <span className="truncate text-[11px] font-medium tabular-nums text-zinc-400">
          {liveEval ? (
            <span className="font-semibold text-teal-700 dark:text-teal-400">
              {`= ${fmtMoney(liveEval.formatted)}`}
            </span>
          ) : (
            <span>{tr('支持四则运算')}</span>
          )}
        </span>
      </FloatingMathToolbar>
    </div>
  );
}
