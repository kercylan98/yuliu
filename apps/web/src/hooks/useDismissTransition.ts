import { useCallback, useEffect, useRef, useState, type CSSProperties } from 'react';
import { isTouchLikeViewport } from '../lib/mobileCompat.js';

// Ref-counted iOS Safari + Android bulletproof background scroll lock
let activeScrollLocks = 0;
let savedScrollY = 0;
let savedBodyStyles: {
  position: string;
  top: string;
  left: string;
  right: string;
  width: string;
  overflow: string;
} | null = null;

export function lockBackgroundScroll(): void {
  if (typeof window === 'undefined') return;
  if (activeScrollLocks === 0) {
    savedScrollY = window.scrollY || document.documentElement.scrollTop || 0;
    const s = document.body.style;
    savedBodyStyles = {
      position: s.position,
      top: s.top,
      left: s.left,
      right: s.right,
      width: s.width,
      overflow: s.overflow,
    };
    s.position = 'fixed';
    s.top = `-${savedScrollY}px`;
    s.left = '0';
    s.right = '0';
    s.width = '100%';
    s.overflow = 'hidden';
  }
  activeScrollLocks += 1;
}

export function unlockBackgroundScroll(): void {
  if (typeof window === 'undefined' || activeScrollLocks <= 0) return;
  activeScrollLocks -= 1;
  if (activeScrollLocks === 0 && savedBodyStyles) {
    const s = document.body.style;
    s.position = savedBodyStyles.position;
    s.top = savedBodyStyles.top;
    s.left = savedBodyStyles.left;
    s.right = savedBodyStyles.right;
    s.width = savedBodyStyles.width;
    s.overflow = savedBodyStyles.overflow;
    savedBodyStyles = null;
    window.scrollTo(0, savedScrollY);
  }
}

/**
 * Reusable smooth exit-animation + iOS-safe background scroll lock + conflict-free swipe-down-to-dismiss hook.
 * - Background page NEVER scrolls while sheet/modal is open (even on iOS Safari rubber-band).
 * - Pulling down from the grab handle / header ALWAYS drags the sheet smoothly.
 * - Pulling down inside a scrollable body (.sheet-scroll) ONLY engages dismiss when scrollTop <= 1;
 *   scrolling up/down inside long forms works 100% natively with zero gesture conflict!
 */
export function useDismissTransition(
  onClose: () => void,
  options?: {
    durationMs?: number;
    active?: boolean;
    enableSwipeDown?: boolean;
    /** On PC mouse viewports, clicking the empty backdrop is blocked by default to prevent losing half-filled forms! */
    allowDesktopBackdropClose?: boolean;
  },
) {
  const durationMs = options?.durationMs ?? 220;
  const active = options?.active ?? true;
  const enableSwipeDown = options?.enableSwipeDown ?? true;
  const allowDesktopBackdropClose = options?.allowDesktopBackdropClose ?? false;

  const [closing, setClosing] = useState(false);
  const [dragY, setDragY] = useState(0);
  const [dragging, setDragging] = useState(false);

  const timerRef = useRef<number | null>(null);
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  const backdropRef = useRef<HTMLDivElement | null>(null);
  const panelRef = useRef<HTMLElement | null>(null);
  const closingRef = useRef(false);
  closingRef.current = closing;

  // Lock background page scroll cleanly while active
  useEffect(() => {
    if (!active) {
      setClosing(false);
      setDragY(0);
      setDragging(false);
      return;
    }
    lockBackgroundScroll();
    return () => {
      unlockBackgroundScroll();
    };
  }, [active]);

  useEffect(() => {
    return () => {
      if (timerRef.current !== null) {
        window.clearTimeout(timerRef.current);
      }
    };
  }, []);

  const requestClose = useCallback(() => {
    if (closingRef.current) return;
    if (document.activeElement instanceof HTMLElement) {
      document.activeElement.blur();
    }
    setDragging(false);
    setDragY(0);
    setClosing(true);
    timerRef.current = window.setTimeout(() => {
      timerRef.current = null;
      onCloseRef.current();
    }, durationMs);
  }, [durationMs]);

  // Attach native non-passive touch listeners so preventDefault() truly stops iOS background scroll & enables 60fps pull-to-dismiss
  useEffect(() => {
    if (!active) return;
    const backdrop = backdropRef.current;
    const panel = panelRef.current;

    // Track whether pointerdown genuinely began on the dim backdrop itself (prevents text-drag-selection release outside modal from closing!)
    let pointerDownOnBackdrop = false;
    const onBackdropPointerDown = (e: PointerEvent) => {
      pointerDownOnBackdrop = e.target === backdrop;
    };
    const onBackdropClickCapture = (e: MouseEvent) => {
      if (e.target !== backdrop) return;
      const startedOutside = pointerDownOnBackdrop;
      pointerDownOnBackdrop = false;
      if (!startedOutside) {
        e.stopImmediatePropagation();
        e.preventDefault();
        return;
      }
      if (!isTouchLikeViewport() && !allowDesktopBackdropClose) {
        e.stopImmediatePropagation();
        e.preventDefault();
        if (panel) {
          panel.classList.remove('animate-modal-nudge');
          void panel.offsetWidth;
          panel.classList.add('animate-modal-nudge');
        }
      }
    };
    backdrop?.addEventListener('pointerdown', onBackdropPointerDown, true);
    backdrop?.addEventListener('click', onBackdropClickCapture, true);

    // Prevent any touch-scroll on the empty dim backdrop from leaking to background page
    const onBackdropTouchMove = (e: TouchEvent) => {
      if (panel && panel.contains(e.target as Node)) return;
      e.preventDefault();
    };
    backdrop?.addEventListener('touchmove', onBackdropTouchMove, { passive: false });

    if (!enableSwipeDown || !panel) {
      return () => {
        backdrop?.removeEventListener('pointerdown', onBackdropPointerDown, true);
        backdrop?.removeEventListener('click', onBackdropClickCapture, true);
        backdrop?.removeEventListener('touchmove', onBackdropTouchMove);
      };
    }

    let startX = 0;
    let startY = 0;
    let lastY = 0;
    let startTs = 0;
    let mode: 'idle' | 'drag' | 'scroll' | 'block' = 'idle';
    let currentDy = 0;
    let activeScroller: HTMLElement | null = null;
    let startedOnHandle = false;

    const findScrollableAncestor = (el: HTMLElement | null): HTMLElement | null => {
      let cur = el;
      while (cur && cur !== panel) {
        const style = window.getComputedStyle(cur);
        const canOverflowY = style.overflowY === 'auto' || style.overflowY === 'scroll';
        if (canOverflowY && cur.scrollHeight > cur.clientHeight + 1) {
          return cur;
        }
        cur = cur.parentElement;
      }
      return null;
    };

    const onTouchStart = (e: TouchEvent) => {
      if (closingRef.current || e.touches.length !== 1) return;
      // Enable bottom-sheet swipe-down on all touch/mobile/Duo/foldable viewports (including unfolded 1114px Duo!)
      if (!isTouchLikeViewport()) return;
      const target = e.target as HTMLElement | null;
      // Never interfere with range sliders, horizontal scroll rails, interactive charts, or long-pressable poster images
      if (target?.closest('input[type="range"], .scroll-rail, .recharts-wrapper, [data-poster-img]')) {
        mode = 'scroll';
        activeScroller = null;
        return;
      }
      const touch = e.touches[0];
      startX = touch.clientX;
      startY = touch.clientY;
      lastY = touch.clientY;
      startTs = Date.now();
      currentDy = 0;
      mode = 'idle';
      startedOnHandle = Boolean(target?.closest('[data-sheet-handle]'));
      activeScroller = startedOnHandle ? null : findScrollableAncestor(target);
    };

    const onTouchMove = (e: TouchEvent) => {
      if (closingRef.current || e.touches.length !== 1) return;
      if (!isTouchLikeViewport()) return;

      const touch = e.touches[0];
      const dx = touch.clientX - startX;
      const dy = touch.clientY - startY;
      const stepDy = touch.clientY - lastY;
      lastY = touch.clientY;

      if (mode === 'block') {
        if (e.cancelable) e.preventDefault();
        return;
      }

      if (mode === 'scroll') {
        // Guard bottom/top boundary bounce inside scrollable body so iOS Safari never chains to the background page
        if (activeScroller) {
          const atTop = activeScroller.scrollTop <= 0;
          const atBottom =
            activeScroller.scrollTop + activeScroller.clientHeight >= activeScroller.scrollHeight - 1;
          if ((atTop && stepDy > 0) || (atBottom && stepDy < 0)) {
            if (e.cancelable) e.preventDefault();
          }
        }
        return;
      }

      if (mode === 'idle') {
        // Wait for tiny movement threshold before deciding scroll vs sheet-drag
        if (Math.abs(dx) < 5 && Math.abs(dy) < 5) return;
        // Horizontal intent -> leave to child controls (tabs, sliders, rails)
        if (Math.abs(dx) > Math.abs(dy) * 1.15) {
          mode = 'scroll';
          return;
        }
        const canInnerScroll =
          !startedOnHandle &&
          activeScroller !== null &&
          activeScroller.scrollHeight > activeScroller.clientHeight + 1;

        if (!canInnerScroll) {
          // Non-scrollable area (handle, header, footer, or short modal):
          // downward drags dismiss; upward drags are absorbed so background NEVER moves!
          if (dy > 0) {
            mode = 'drag';
            setDragging(true);
          } else {
            mode = 'block';
            if (e.cancelable) e.preventDefault();
            return;
          }
        } else if (dy < 0) {
          // Scrolling downward through sheet content
          const atBottom =
            activeScroller!.scrollTop + activeScroller!.clientHeight >=
            activeScroller!.scrollHeight - 1;
          if (atBottom) {
            mode = 'block';
            if (e.cancelable) e.preventDefault();
            return;
          }
          mode = 'scroll';
          return;
        } else {
          // Pulling downward inside a scrollable sheet:
          // ONLY engage pull-to-dismiss when strictly at scrollTop <= 1!
          if (activeScroller!.scrollTop <= 1) {
            mode = 'drag';
            setDragging(true);
          } else {
            mode = 'scroll';
            return;
          }
        }
      }

      if (mode === 'drag') {
        const nextDy = Math.max(0, dy);
        currentDy = nextDy;
        setDragY(nextDy);
        if (e.cancelable) {
          e.preventDefault();
        }
      }
    };

    const finishDrag = () => {
      if (mode !== 'drag') {
        mode = 'idle';
        return;
      }
      mode = 'idle';
      const elapsed = Math.max(1, Date.now() - startTs);
      const velocity = currentDy / elapsed;
      setDragging(false);
      if (currentDy >= 85 || (currentDy >= 38 && velocity > 0.38)) {
        requestClose();
      } else {
        setDragY(0);
      }
      currentDy = 0;
    };

    panel.addEventListener('touchstart', onTouchStart, { passive: true });
    panel.addEventListener('touchmove', onTouchMove, { passive: false });
    panel.addEventListener('touchend', finishDrag, { passive: true });
    panel.addEventListener('touchcancel', finishDrag, { passive: true });

    return () => {
      backdrop?.removeEventListener('pointerdown', onBackdropPointerDown, true);
      backdrop?.removeEventListener('click', onBackdropClickCapture, true);
      backdrop?.removeEventListener('touchmove', onBackdropTouchMove);
      panel.removeEventListener('touchstart', onTouchStart);
      panel.removeEventListener('touchmove', onTouchMove);
      panel.removeEventListener('touchend', finishDrag);
      panel.removeEventListener('touchcancel', finishDrag);
    };
  }, [active, enableSwipeDown, allowDesktopBackdropClose, requestClose]);

  const panelStyle: CSSProperties | undefined =
    !closing && dragY > 0
      ? {
          transform: `translate3d(0, ${dragY}px, 0)`,
          transition: dragging ? 'none' : 'transform 220ms cubic-bezier(0.22, 1, 0.36, 1)',
        }
      : undefined;

  const backdropStyle: CSSProperties | undefined =
    !closing && dragY > 0
      ? {
          opacity: Math.max(0.25, 1 - dragY / 380),
          transition: dragging ? 'none' : 'opacity 200ms ease-out',
        }
      : undefined;

  return {
    closing,
    dragging,
    dragY,
    requestClose,
    backdropRef,
    panelRef,
    panelStyle,
    backdropStyle,
  };
}
