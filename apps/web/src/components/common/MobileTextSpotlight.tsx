import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { Check, X } from 'lucide-react';
import { containsMathOperator, evaluateMoneyExpression } from '@yuliu/shared';
import { fmtMoney } from '../../lib/format.js';
import { isTouchLikeViewport } from '../../lib/mobileCompat.js';

interface SpotlightState {
  el: HTMLInputElement | HTMLTextAreaElement;
  label: string;
  value: string;
  placeholder: string;
  isPassword: boolean;
}

function resolveInputLabel(el: HTMLInputElement | HTMLTextAreaElement): string {
  const aria = el.getAttribute('aria-label')?.trim();
  if (aria) return aria;
  const lbl = el.closest('label');
  if (lbl) {
    const span = lbl.querySelector('span');
    const txt = span?.textContent?.trim();
    if (txt && txt.length <= 36) return txt;
  }
  if (el.placeholder?.trim()) {
    return el.placeholder.trim().slice(0, 28);
  }
  return '正在输入';
}

function isSpotlightCandidate(target: EventTarget | null): target is HTMLInputElement | HTMLTextAreaElement {
  if (target instanceof HTMLTextAreaElement) {
    return !target.readOnly && !target.disabled && target.dataset.noSpotlight !== 'true';
  }
  if (target instanceof HTMLInputElement) {
    if (target.readOnly || target.disabled || target.inputMode === 'none') return false;
    if (target.dataset.noSpotlight === 'true') return false;
    const allowed = new Set(['text', 'search', 'email', 'number', 'password']);
    return allowed.has(target.type || 'text');
  }
  return false;
}

/**
 * Global Zero-Jitter Mobile / iPhone Duo Text Input Spotlight Bar.
 * When a touch user opens the OS keyboard on a compact portrait screen, keeps the native input
 * focused (so Chinese IME / Pinyin composition works 100% natively) while floating a crystal-clear
 * frosted Spotlight Mirror pinned cleanly to the top of the live visualViewport!
 */
export function MobileTextSpotlight() {
  const [spot, setSpot] = useState<SpotlightState | null>(null);

  useEffect(() => {
    if (typeof window === 'undefined' || typeof document === 'undefined') return;

    let activeEl: HTMLInputElement | HTMLTextAreaElement | null = null;

    const syncValue = () => {
      if (!activeEl) return;
      setSpot((prev) =>
        prev && prev.el === activeEl ? { ...prev, value: activeEl.value } : prev,
      );
    };

    const onFocusIn = (e: FocusEvent) => {
      if (!isTouchLikeViewport()) return;
      if (!isSpotlightCandidate(e.target)) return;
      const el = e.target;
      activeEl = el;
      setSpot({
        el,
        label: resolveInputLabel(el),
        value: el.value,
        placeholder: el.placeholder || '',
        isPassword: el instanceof HTMLInputElement && el.type === 'password',
      });
    };

    const onFocusOut = () => {
      window.setTimeout(() => {
        if (!isSpotlightCandidate(document.activeElement)) {
          activeEl = null;
          setSpot(null);
        }
      }, 90);
    };

    document.addEventListener('focusin', onFocusIn, true);
    document.addEventListener('focusout', onFocusOut, true);
    document.addEventListener('input', syncValue, true);
    document.addEventListener('compositionupdate', syncValue, true);
    document.addEventListener('compositionend', syncValue, true);

    return () => {
      document.removeEventListener('focusin', onFocusIn, true);
      document.removeEventListener('focusout', onFocusOut, true);
      document.removeEventListener('input', syncValue, true);
      document.removeEventListener('compositionupdate', syncValue, true);
      document.removeEventListener('compositionend', syncValue, true);
    };
  }, []);

  if (!spot || typeof document === 'undefined') return null;

  const clearInput = () => {
    const el = spot.el;
    const proto =
      el instanceof HTMLTextAreaElement
        ? window.HTMLTextAreaElement.prototype
        : window.HTMLInputElement.prototype;
    const setter = Object.getOwnPropertyDescriptor(proto, 'value')?.set;
    if (setter) {
      setter.call(el, '');
    } else {
      el.value = '';
    }
    el.dispatchEvent(new Event('input', { bubbles: true }));
    setSpot((prev) => (prev ? { ...prev, value: '' } : null));
    el.focus();
  };

  const finishInput = () => {
    spot.el.blur();
    setSpot(null);
  };

  const canQuickSubmit =
    spot.el.dataset.spotlightSubmit === 'true' &&
    Boolean(spot.el.closest('form')) &&
    spot.value.trim().length > 0;

  const submitForm = () => {
    const form = spot.el.closest('form');
    if (form instanceof HTMLFormElement) {
      form.requestSubmit();
    }
    spot.el.blur();
    setSpot(null);
  };

  // Show live arithmetic result pill if user types an expression inside a quick-log input (e.g. "午饭 18+12")
  const mathSnippet = !spot.isPassword
    ? (() => {
        const m = spot.value.match(/([0-9.]+(?:\s*[+\-*/＋－×÷]\s*[0-9.]+)+)/);
        if (!m || !containsMathOperator(m[1])) return null;
        return evaluateMoneyExpression(m[1]);
      })()
    : null;

  return createPortal(
    <div
      style={{
        position: 'fixed',
        top: 'calc(var(--vv-top, 0px) + max(8px, env(safe-area-inset-top)))',
        left: 'max(10px, env(safe-area-inset-left))',
        right: 'max(10px, env(safe-area-inset-right))',
      }}
      onMouseDown={(e) => e.preventDefault()}
      className="mobile-spotlight-bar animate-pop-in z-[105] mx-auto max-w-[460px] rounded-2xl border border-teal-500/35 bg-white/95 px-3.5 py-2.5 shadow-xl backdrop-blur-md dark:border-teal-400/35 dark:bg-zinc-900/95"
    >
      <div className="flex items-center justify-between gap-2">
        <div className="flex min-w-0 items-center gap-1.5 text-[11px] font-semibold text-teal-700 dark:text-teal-300">
          <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-teal-500 animate-pulse" />
          <span className="truncate">{spot.label}</span>
        </div>
        <div className="flex shrink-0 items-center gap-1.5">
          {spot.value.length > 0 && (
            <button
              type="button"
              tabIndex={-1}
              onMouseDown={(e) => e.preventDefault()}
              onClick={clearInput}
              className="btn-press inline-flex h-6 items-center gap-0.5 rounded-lg bg-zinc-100 px-2 text-[11px] font-medium text-zinc-600 dark:bg-zinc-800 dark:text-zinc-300"
            >
              <X className="h-3 w-3" />
              <span>清空</span>
            </button>
          )}
          {canQuickSubmit && (
            <button
              type="button"
              tabIndex={-1}
              onMouseDown={(e) => e.preventDefault()}
              onClick={submitForm}
              className="btn-press inline-flex h-7 items-center gap-1 rounded-lg bg-teal-600 px-2.5 text-xs font-semibold text-white"
            >
              <Check className="h-3.5 w-3.5" />
              <span>保存</span>
            </button>
          )}
          <button
            type="button"
            tabIndex={-1}
            onMouseDown={(e) => e.preventDefault()}
            onClick={finishInput}
            className={`btn-press inline-flex h-7 items-center gap-1 rounded-lg px-2.5 text-xs font-semibold ${
              canQuickSubmit
                ? 'bg-zinc-100 text-zinc-700 dark:bg-zinc-800 dark:text-zinc-200'
                : 'bg-teal-600 text-white'
            }`}
          >
            {!canQuickSubmit && <Check className="h-3.5 w-3.5" />}
            <span>完成</span>
          </button>
        </div>
      </div>

      <div className="mt-1.5 flex items-baseline justify-between gap-2">
        <div className="min-h-[24px] flex-1 overflow-x-auto whitespace-nowrap text-base font-semibold text-zinc-900 dark:text-zinc-50">
          {spot.value ? (
            spot.isPassword ? (
              '•'.repeat(Math.min(24, spot.value.length))
            ) : (
              spot.value
            )
          ) : (
            <span className="text-sm font-normal text-zinc-400">
              {spot.placeholder || '请开始输入...'}
            </span>
          )}
        </div>
        {mathSnippet && (
          <span className="shrink-0 rounded-md bg-teal-50 px-1.5 py-0.5 text-[11px] font-bold text-teal-700 tabular-nums dark:bg-teal-500/20 dark:text-teal-300">
            {`= ${fmtMoney(mathSnippet.formatted)}`}
          </span>
        )}
      </div>
    </div>,
    document.body,
  );
}
