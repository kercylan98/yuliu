import {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type InputHTMLAttributes,
  type ReactNode,
  type RefObject,
} from 'react';
import { createPortal } from 'react-dom';
import { Delete, X } from 'lucide-react';
import { containsMathOperator, evaluateMoneyExpression } from '@yuliu/shared';
import { fmtMoney } from '../../lib/format.js';
import { isTouchLikeViewport } from '../../lib/mobileCompat.js';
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
 * Zero-layout-shift floating popover anchored to a desktop input via `position: fixed` portal.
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

      // Hide automatically if scrolled outside its scroll container (e.g. .sheet-scroll)
      const scrollHost = el.closest('.sheet-scroll');
      if (scrollHost) {
        const hostRect = scrollHost.getBoundingClientRect();
        if (rect.bottom <= hostRect.top + 2 || rect.top >= hostRect.bottom - 2) {
          setPos((prev) => (prev === null ? prev : null));
          return;
        }
      }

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
      const nextTop = fitsBelow ? belowTop : aboveTop;

      setPos((prev) => {
        if (
          prev &&
          Math.abs(prev.top - nextTop) < 0.5 &&
          Math.abs(prev.left - left) < 0.5 &&
          Math.abs(prev.minWidth - desiredW) < 0.5
        ) {
          return prev;
        }
        return {
          top: nextTop,
          left,
          minWidth: desiredW,
        };
      });
    };

    update();
    window.addEventListener('scroll', update, { capture: true, passive: true });
    window.addEventListener('resize', update, { passive: true });
    const vv = window.visualViewport;
    vv?.addEventListener('resize', update);
    vv?.addEventListener('scroll', update);

    // Track modal entrance CSS animations & dynamic height shifts (e.g. skeleton -> hydrated content)
    const el = anchorRef.current;
    const modalPanel = el?.closest('.mobile-sheet-panel') as HTMLElement | null;
    const scrollHost = el?.closest('.sheet-scroll') as HTMLElement | null;
    modalPanel?.addEventListener('animationend', update);
    modalPanel?.addEventListener('transitionend', update);

    let ro: ResizeObserver | null = null;
    if (typeof ResizeObserver !== 'undefined') {
      ro = new ResizeObserver(update);
      if (el) ro.observe(el);
      if (modalPanel) ro.observe(modalPanel);
      if (scrollHost && scrollHost !== modalPanel) ro.observe(scrollHost);
    }

    // Track smooth rAF frames during the initial ~450ms settle window (covers CSS pop-in / slide-up transforms)
    let rafId = 0;
    const startTs = performance.now();
    const tick = () => {
      update();
      if (performance.now() - startTs < 450) {
        rafId = window.requestAnimationFrame(tick);
      }
    };
    rafId = window.requestAnimationFrame(tick);

    return () => {
      window.cancelAnimationFrame(rafId);
      ro?.disconnect();
      modalPanel?.removeEventListener('animationend', update);
      modalPanel?.removeEventListener('transitionend', update);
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

function detectFieldLabel(el: HTMLElement | null, explicitLabel?: string, placeholder?: string): string {
  if (explicitLabel?.trim()) return explicitLabel.trim();
  const aria = el?.getAttribute('aria-label')?.trim();
  if (aria) return aria;
  const lbl = el?.closest('label');
  if (lbl) {
    const span = lbl.querySelector('span');
    const txt = span?.textContent?.trim();
    if (txt && txt.length <= 36) return txt;
  }
  if (placeholder?.trim()) return placeholder.trim();
  return '输入金额';
}

function formatDisplayExpression(raw: string): string {
  return raw
    .replace(/\*/g, ' × ')
    .replace(/\//g, ' ÷ ')
    .replace(/\+/g, ' + ')
    .replace(/(?<=[\d)])-/g, ' − ')
    .replace(/\s{2,}/g, ' ')
    .trim();
}

/**
 * Native-feel Mobile & iPhone Duo Spotlight Calculator Keypad Sheet.
 * Never opens the OS soft keyboard -> 0px viewport shrink, 0 page jitter, 0 floating bar obstruction!
 */
function MobileCalculatorSheet({
  open,
  fieldLabel,
  expr,
  allowNegative,
  maxDecimals,
  onChangeExpr,
  onEvaluateInPlace,
  onConfirm,
  onCancel,
}: {
  open: boolean;
  fieldLabel: string;
  expr: string;
  allowNegative: boolean;
  maxDecimals: number;
  onChangeExpr: (next: string) => void;
  onEvaluateInPlace: () => void;
  onConfirm: () => void;
  onCancel: () => void;
}) {
  const { currencySymbol, tr } = usePreferences();

  useEffect(() => {
    if (!open || typeof document === 'undefined') return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prev;
    };
  }, [open]);

  if (!open || typeof document === 'undefined') return null;

  const hasMath = containsMathOperator(expr);
  const liveEval =
    expr.trim() !== ''
      ? evaluateMoneyExpression(expr, { allowNegative, maxDecimals }) ??
        evaluateMoneyExpression(expr.replace(/[+\-*/\s]+$/, ''), { allowNegative, maxDecimals })
      : null;

  const pushToken = (tok: string) => {
    const isOp = tok === '+' || tok === '-' || tok === '*' || tok === '/';
    if (isOp) {
      if (expr === '' && tok !== '-') return;
      if (/[+\-*/]$/.test(expr)) {
        onChangeExpr(expr.slice(0, -1) + tok);
        return;
      }
      onChangeExpr(expr + tok);
      return;
    }
    if (tok === '.') {
      const lastSeg = expr.split(/[+\-*/]/).pop() ?? '';
      if (lastSeg.includes('.')) return;
      onChangeExpr(lastSeg === '' ? `${expr}0.` : `${expr}.`);
      return;
    }
    if (tok === '00') {
      if (expr === '' || /[+\-*/]$/.test(expr)) return;
      onChangeExpr(`${expr}00`);
      return;
    }
    if (expr === '0') {
      onChangeExpr(tok);
      return;
    }
    onChangeExpr(expr + tok);
  };

  const backspace = () => {
    if (expr.length === 0) return;
    onChangeExpr(expr.slice(0, -1));
  };

  const keyBtnBase =
    'btn-press flex h-12 items-center justify-center rounded-xl text-lg font-semibold tabular-nums select-none touch-manipulation transition-colors';

  return createPortal(
    <div
      onClick={onConfirm}
      className="animate-backdrop-in duo-modal-backdrop mobile-sheet-backdrop fixed inset-0 z-[110] flex items-end justify-center bg-zinc-950/50 backdrop-blur-[2px]"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="animate-slide-up-sheet mobile-sheet-panel safe-bottom surface-elevated w-full max-w-[440px] overflow-hidden rounded-t-3xl border-t border-zinc-200/80 shadow-2xl dark:border-zinc-800"
      >
        {/* Spotlight Focused Field Display (Always crystal clear even on tiny iPhone Duo portrait screen!) */}
        <div className="border-b border-zinc-100 bg-zinc-50/90 px-4 pt-3.5 pb-3 dark:border-zinc-800/80 dark:bg-zinc-900/85">
          <div className="flex items-center justify-between gap-2">
            <span className="inline-flex min-w-0 items-center gap-1.5 text-xs font-semibold text-zinc-500 dark:text-zinc-400">
              <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-teal-500" />
              <span className="truncate">{tr(fieldLabel)}</span>
            </span>
            <button
              type="button"
              onClick={onCancel}
              aria-label={tr('关闭')}
              className="btn-icon rounded-lg p-1 text-zinc-400 hover:bg-zinc-200/60 hover:text-zinc-700 dark:hover:bg-zinc-800 dark:hover:text-zinc-200"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <div className="mt-2 flex items-baseline justify-between gap-2 tabular-nums">
            <div className="min-h-[34px] flex-1 overflow-x-auto whitespace-nowrap text-2xl font-bold tracking-tight text-zinc-900 dark:text-zinc-50">
              {expr ? (
                <span>
                  <span className="mr-1 text-base font-medium text-zinc-400">{currencySymbol}</span>
                  {formatDisplayExpression(expr)}
                </span>
              ) : (
                <span className="text-zinc-300 dark:text-zinc-700">{`${currencySymbol} 0`}</span>
              )}
            </div>
            {hasMath && liveEval && (
              <span className="shrink-0 rounded-lg bg-teal-50 px-2 py-0.5 text-xs font-bold text-teal-700 dark:bg-teal-500/20 dark:text-teal-300">
                {`= ${fmtMoney(liveEval.formatted)}`}
              </span>
            )}
          </div>
        </div>

        {/* Integrated 4x4 Fintech Calculator Keypad (+ − × ÷ built right in, zero obstruction!) */}
        <div className="grid grid-cols-4 gap-2 p-3">
          {['7', '8', '9'].map((k) => (
            <button
              key={k}
              type="button"
              onClick={() => pushToken(k)}
              className={`${keyBtnBase} bg-white text-zinc-900 ring-1 ring-zinc-200/80 active:bg-zinc-100 dark:bg-zinc-900 dark:text-zinc-50 dark:ring-zinc-800 dark:active:bg-zinc-800`}
            >
              {k}
            </button>
          ))}
          <button
            type="button"
            onClick={() => pushToken('/')}
            className={`${keyBtnBase} bg-zinc-100 text-teal-700 active:bg-zinc-200 dark:bg-zinc-800 dark:text-teal-300 dark:active:bg-zinc-700`}
          >
            ÷
          </button>

          {['4', '5', '6'].map((k) => (
            <button
              key={k}
              type="button"
              onClick={() => pushToken(k)}
              className={`${keyBtnBase} bg-white text-zinc-900 ring-1 ring-zinc-200/80 active:bg-zinc-100 dark:bg-zinc-900 dark:text-zinc-50 dark:ring-zinc-800 dark:active:bg-zinc-800`}
            >
              {k}
            </button>
          ))}
          <button
            type="button"
            onClick={() => pushToken('*')}
            className={`${keyBtnBase} bg-zinc-100 text-teal-700 active:bg-zinc-200 dark:bg-zinc-800 dark:text-teal-300 dark:active:bg-zinc-700`}
          >
            ×
          </button>

          {['1', '2', '3'].map((k) => (
            <button
              key={k}
              type="button"
              onClick={() => pushToken(k)}
              className={`${keyBtnBase} bg-white text-zinc-900 ring-1 ring-zinc-200/80 active:bg-zinc-100 dark:bg-zinc-900 dark:text-zinc-50 dark:ring-zinc-800 dark:active:bg-zinc-800`}
            >
              {k}
            </button>
          ))}
          <button
            type="button"
            onClick={() => pushToken('-')}
            className={`${keyBtnBase} bg-zinc-100 text-teal-700 active:bg-zinc-200 dark:bg-zinc-800 dark:text-teal-300 dark:active:bg-zinc-700`}
          >
            −
          </button>

          <button
            type="button"
            onClick={() => pushToken('.')}
            className={`${keyBtnBase} bg-white text-zinc-900 ring-1 ring-zinc-200/80 active:bg-zinc-100 dark:bg-zinc-900 dark:text-zinc-50 dark:ring-zinc-800 dark:active:bg-zinc-800`}
          >
            .
          </button>
          <button
            type="button"
            onClick={() => pushToken('0')}
            className={`${keyBtnBase} bg-white text-zinc-900 ring-1 ring-zinc-200/80 active:bg-zinc-100 dark:bg-zinc-900 dark:text-zinc-50 dark:ring-zinc-800 dark:active:bg-zinc-800`}
          >
            0
          </button>
          <button
            type="button"
            onClick={backspace}
            aria-label={tr('退格')}
            className={`${keyBtnBase} bg-zinc-100 text-zinc-700 active:bg-zinc-200 dark:bg-zinc-800 dark:text-zinc-200 dark:active:bg-zinc-700`}
          >
            <Delete className="h-5 w-5" />
          </button>
          <button
            type="button"
            onClick={() => pushToken('+')}
            className={`${keyBtnBase} bg-zinc-100 text-teal-700 active:bg-zinc-200 dark:bg-zinc-800 dark:text-teal-300 dark:active:bg-zinc-700`}
          >
            +
          </button>

          {/* Bottom Confirm Bar: Clear | 00 | = (when math) | Done */}
          <button
            type="button"
            onClick={() => onChangeExpr('')}
            className="btn-press flex h-11 items-center justify-center rounded-xl bg-zinc-100 text-xs font-semibold text-zinc-600 active:bg-zinc-200 dark:bg-zinc-800 dark:text-zinc-300"
          >
            {tr('清空')}
          </button>
          {hasMath ? (
            <button
              type="button"
              onClick={onEvaluateInPlace}
              className="btn-press flex h-11 items-center justify-center rounded-xl bg-zinc-900 text-base font-bold text-white active:bg-zinc-800 dark:bg-zinc-100 dark:text-zinc-900"
            >
              =
            </button>
          ) : (
            <button
              type="button"
              onClick={() => pushToken('00')}
              className="btn-press flex h-11 items-center justify-center rounded-xl bg-zinc-100 text-sm font-semibold text-zinc-600 tabular-nums active:bg-zinc-200 dark:bg-zinc-800 dark:text-zinc-300"
            >
              00
            </button>
          )}
          <button
            type="button"
            onClick={onConfirm}
            className="btn-press col-span-2 flex h-11 items-center justify-center rounded-xl bg-teal-600 text-sm font-bold text-white shadow-xs active:bg-teal-700"
          >
            {tr(hasMath ? '= 确认填入' : '完成')}
          </button>
        </div>
      </div>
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
  /** Show compact floating + − × ÷ = helper bar on desktop focus (default true) */
  showMathBar?: boolean;
  /** Optional human label shown in mobile spotlight calculator header */
  keypadLabel?: string;
  /** Optional wrapper className */
  wrapperClassName?: string;
}

/**
 * Money input with built-in Decimal four-operation arithmetic (+ - × ÷ parens).
 * - Desktop: native physical keyboard + zero-layout-shift floating math bar.
 * - Mobile / iPhone Duo touchscreens: built-in Spotlight Calculator Keypad Sheet
 *   (never invokes OS keyboard -> 0px viewport jump, 0 jitter, 0 floating bar obstruction!).
 */
export function MoneyMathInput({
  value,
  onValueChange,
  onCommit,
  allowNegative = false,
  maxDecimals = 2,
  showMathBar = true,
  keypadLabel,
  wrapperClassName = '',
  className = '',
  disabled,
  placeholder,
  autoFocus = false,
  ...rest
}: MoneyMathInputProps) {
  const { tr } = usePreferences();
  const inputRef = useRef<HTMLInputElement>(null);
  const mountedAtRef = useRef<number>(Date.now());
  const pointerDownRef = useRef<boolean>(false);
  const externalStr = value === null || value === undefined ? '' : String(value);
  const [draft, setDraft] = useState<string | null>(null);
  const [focused, setFocused] = useState(false);
  const [mathBarArmed, setMathBarArmed] = useState(false);
  const [keypadOpen, setKeypadOpen] = useState(false);
  const [resolvedLabel, setResolvedLabel] = useState('输入金额');

  const isTouchMode = isTouchLikeViewport();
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

  const openMobileKeypad = () => {
    if (disabled) return;
    // Blur any active text input first so OS keyboard dismisses smoothly
    if (document.activeElement instanceof HTMLElement && document.activeElement !== inputRef.current) {
      document.activeElement.blur();
    }
    setResolvedLabel(detectFieldLabel(inputRef.current, keypadLabel, placeholder));
    setDraft(externalStr);
    setKeypadOpen(true);
  };

  return (
    <div className={`relative ${wrapperClassName}`}>
      <input
        ref={inputRef}
        type="text"
        inputMode={isTouchMode ? 'none' : 'decimal'}
        readOnly={isTouchMode}
        autoFocus={!isTouchMode && autoFocus}
        autoComplete="off"
        spellCheck={false}
        disabled={disabled}
        placeholder={placeholder}
        value={displayVal}
        onMouseDown={() => {
          if (!isTouchMode) {
            pointerDownRef.current = true;
            if (focused) setMathBarArmed(true);
          }
        }}
        onClick={() => {
          if (isTouchMode && !disabled) {
            openMobileKeypad();
          } else if (!isTouchMode && !disabled) {
            setMathBarArmed(true);
          }
        }}
        onFocus={() => {
          if (isTouchMode) {
            // Prevent OS keyboard from ever opening for touch money fields
            inputRef.current?.blur();
            openMobileKeypad();
            return;
          }
          const isInitialAutoFocus =
            Boolean(autoFocus) &&
            !pointerDownRef.current &&
            Date.now() - mountedAtRef.current < 400;
          pointerDownRef.current = false;
          setFocused(true);
          setMathBarArmed(!isInitialAutoFocus);
          setDraft(externalStr);
        }}
        onChange={(e) => {
          if (!isTouchMode) {
            setMathBarArmed(true);
            handleChange(e.target.value);
          }
        }}
        onBlur={() => {
          if (isTouchMode) return;
          pointerDownRef.current = false;
          setFocused(false);
          setMathBarArmed(false);
          if (draft !== null) {
            commitDraft(draft);
          }
        }}
        onKeyDown={(e) => {
          if (isTouchMode) return;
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
        className={`${className} ${isTouchMode && !disabled ? 'cursor-pointer caret-transparent' : ''}`}
        {...rest}
      />

      {/* Desktop: zero-layout-shift floating math accessory portal */}
      {!isTouchMode && (
        <FloatingMathToolbar
          anchorRef={inputRef}
          open={showMathBar && focused && mathBarArmed && !disabled}
        >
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
      )}

      {/* Mobile / iPhone Duo: Built-in Zero-Jitter Spotlight Calculator Sheet */}
      {isTouchMode && (
        <MobileCalculatorSheet
          open={keypadOpen && !disabled}
          fieldLabel={resolvedLabel}
          expr={draft ?? externalStr}
          allowNegative={allowNegative}
          maxDecimals={maxDecimals}
          onChangeExpr={(next) => {
            setDraft(next);
            handleChange(next);
          }}
          onEvaluateInPlace={() => {
            const cur = draft ?? externalStr;
            const ev =
              evaluateMoneyExpression(cur, { allowNegative, maxDecimals }) ??
              evaluateMoneyExpression(cur.replace(/[+\-*/\s]+$/, ''), { allowNegative, maxDecimals });
            if (ev) {
              setDraft(ev.formatted);
              onValueChange(ev.formatted);
            }
          }}
          onConfirm={() => {
            commitDraft(draft ?? externalStr);
            setKeypadOpen(false);
          }}
          onCancel={() => {
            setDraft(null);
            setKeypadOpen(false);
          }}
        />
      )}
    </div>
  );
}
