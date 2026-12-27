/**
 * Cross-device mobile browser compatibility & gesture normalizer:
 * - iOS Safari (iPhone SE -> 16 Pro Max, Dynamic Island, iOS WebViews)
 * - Android Chrome / Edge / Samsung Internet / MIUI / WeChat X5 WebView
 * - Dual-Screen & Foldable Devices (Surface Duo / Duo 2, Galaxy Z Fold, Pixel Fold, iPhone Fold)
 */

interface ViewportSegment {
  x: number;
  y: number;
  width: number;
  height: number;
}

declare global {
  interface Window {
    viewport?: {
      segments?: ViewportSegment[] | null;
    };
  }
}

let installed = false;

function isTextEditable(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  const tag = target.tagName;
  if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return true;
  return target.isContentEditable;
}

function updateViewportMetrics(): void {
  const root = document.documentElement;
  const vv = window.visualViewport;
  const height = vv ? Math.round(vv.height) : window.innerHeight;
  const width = vv ? Math.round(vv.width) : window.innerWidth;
  const offsetTop = vv ? Math.max(0, Math.round(vv.offsetTop)) : 0;
  const kbInset = vv ? Math.max(0, Math.round(window.innerHeight - vv.height - vv.offsetTop)) : 0;

  root.style.setProperty('--app-vh', `${height}px`);
  root.style.setProperty('--app-vw', `${width}px`);
  root.style.setProperty('--vv-top', `${offsetTop}px`);
  root.style.setProperty('--kb-inset', `${kbInset}px`);

  // ONLY mark virtual keyboard open when a real text input is actually focused AND viewport shrank significantly!
  // Prevents false triggers during live foldable/Duo unfold transitions.
  const activeEditable = isTextEditable(document.activeElement);
  const keyboardOpen = activeEditable && kbInset > 120 && width < 1200;
  if (keyboardOpen) {
    root.setAttribute('data-keyboard-open', 'true');
  } else {
    root.removeAttribute('data-keyboard-open');
  }

  // Detect W3C Dual-Screen / Foldable Viewport Segments (Surface Duo, Z Fold, Pixel Fold, iPhone Duo)
  const isCoarseTouch =
    Boolean(window.matchMedia?.('(pointer: coarse), (hover: none)').matches) ||
    (typeof navigator !== 'undefined' && navigator.maxTouchPoints > 0);
  const forceDuoPreview =
    typeof window !== 'undefined' && new URLSearchParams(window.location.search).get('duo') === '1';
  const segments = window.viewport?.segments;
  if (Array.isArray(segments) && segments.length >= 2) {
    const [raw0, raw1] = segments;
    // Normalize if any browser reports physical device pixels instead of CSS pixels
    const dpr = window.devicePixelRatio > 1 ? window.devicePixelRatio : 1;
    const scale = raw1.x + raw1.width > width * 1.15 ? dpr : 1;
    const s0 = {
      x: raw0.x / scale,
      y: raw0.y / scale,
      width: raw0.width / scale,
      height: raw0.height / scale,
    };
    const s1 = {
      x: raw1.x / scale,
      y: raw1.y / scale,
      width: raw1.width / scale,
      height: raw1.height / scale,
    };
    if (Math.abs(s0.y - s1.y) < 10 && s1.x > s0.x && s1.width >= 260 && s1.width < width) {
      // Horizontal dual-screen (Book posture: Left screen | Hinge | Right screen)
      const hingeW = Math.max(0, Math.round(s1.x - (s0.x + s0.width)));
      root.setAttribute('data-posture', 'dual-horizontal');
      root.setAttribute('data-has-segments', 'true');
      root.removeAttribute('data-duo-wide');
      root.style.setProperty('--seg-left-w', `${Math.round(s0.width)}px`);
      root.style.setProperty('--seg-hinge-w', `${hingeW}px`);
      root.style.setProperty('--seg-right-left', `${Math.round(s1.x)}px`);
      root.style.setProperty('--seg-right-w', `${Math.round(s1.width)}px`);
      return;
    }
    if (Math.abs(s0.x - s1.x) < 10 && s1.y > s0.y) {
      // Vertical dual-screen (Tabletop / Tent posture: Top screen | Hinge | Bottom screen)
      const hingeH = Math.max(0, Math.round(s1.y - (s0.y + s0.height)));
      root.setAttribute('data-posture', 'dual-vertical');
      root.setAttribute('data-has-segments', 'true');
      root.removeAttribute('data-duo-wide');
      root.style.setProperty('--seg-top-h', `${Math.round(s0.height)}px`);
      root.style.setProperty('--seg-hinge-h', `${hingeH}px`);
      root.style.setProperty('--seg-bottom-top', `${Math.round(s1.y)}px`);
      root.style.setProperty('--seg-bottom-h', `${Math.round(s1.height)}px`);
      return;
    }
  }

  root.removeAttribute('data-has-segments');

  // Fallback CSS media query detection for horizontal/vertical viewport segments
  if (window.matchMedia?.('(horizontal-viewport-segments: 2)').matches) {
    root.setAttribute('data-posture', 'dual-horizontal');
    root.removeAttribute('data-duo-wide');
  } else if (window.matchMedia?.('(vertical-viewport-segments: 2)').matches) {
    root.setAttribute('data-posture', 'dual-vertical');
    root.removeAttribute('data-duo-wide');
  } else {
    root.setAttribute('data-posture', 'single');
    // Unfolded wide Duo / dual-screen touch posture (>= 900px wide so right half is comfortably >= 420px!)
    const isUnfoldedTouchBook =
      (isCoarseTouch || forceDuoPreview) &&
      width >= 900 &&
      width <= 1240 &&
      width >= height * 0.85;
    if (isUnfoldedTouchBook) {
      root.setAttribute('data-duo-wide', 'true');
    } else {
      root.removeAttribute('data-duo-wide');
    }
  }
}

export function initMobileBrowserCompat(): void {
  if (installed || typeof window === 'undefined') return;
  installed = true;

  updateViewportMetrics();

  const scheduleSettledMetrics = () => {
    updateViewportMetrics();
    window.setTimeout(updateViewportMetrics, 80);
    window.setTimeout(updateViewportMetrics, 260);
    window.setTimeout(updateViewportMetrics, 520);
  };

  // Keep metrics & dual-screen segments cleanly synced across live fold/unfold, orientation & keyboard changes
  window.addEventListener('resize', scheduleSettledMetrics, { passive: true });
  window.addEventListener('orientationchange', scheduleSettledMetrics, { passive: true });
  window.screen?.orientation?.addEventListener?.('change', scheduleSettledMetrics);
  window.visualViewport?.addEventListener('resize', updateViewportMetrics, { passive: true });
  window.visualViewport?.addEventListener('scroll', updateViewportMetrics, { passive: true });
  document.addEventListener('focusout', () => {
    window.setTimeout(updateViewportMetrics, 120);
  }, { passive: true });

  // 1. iOS Safari pinch gesture guard (does NOT lock foldable layout viewport resize)
  const preventGestureZoom = (e: Event) => {
    e.preventDefault();
  };
  document.addEventListener('gesturestart', preventGestureZoom, { passive: false });
  document.addEventListener('gesturechange', preventGestureZoom, { passive: false });
  document.addEventListener('gestureend', preventGestureZoom, { passive: false });

  // 2. Prevent accidental two-finger pinch zoom while never interfering with single-finger taps/scroll/unfold
  document.addEventListener(
    'touchmove',
    (e: TouchEvent) => {
      if (e.touches.length > 1) {
        e.preventDefault();
      }
    },
    { passive: false },
  );

  // 4. Smoothly scroll focused mobile input into view inside its sheet or viewport above the soft keyboard
  document.addEventListener(
    'focusin',
    (e: FocusEvent) => {
      if (!isTouchLikeViewport()) return;
      const target = e.target;
      if (
        target instanceof HTMLInputElement ||
        target instanceof HTMLTextAreaElement ||
        target instanceof HTMLSelectElement
      ) {
        if (target.type === 'checkbox' || target.type === 'radio' || target.type === 'range') {
          return;
        }
        const scrollFocused = () => {
          updateViewportMetrics();
          const scroller = target.closest('.sheet-scroll, [data-sheet-scroll]');
          if (scroller instanceof HTMLElement) {
            const tRect = target.getBoundingClientRect();
            const sRect = scroller.getBoundingClientRect();
            const relativeTop = tRect.top - sRect.top;
            const desiredTop = Math.max(24, sRect.height * 0.32);
            if (relativeTop < 16 || tRect.bottom > sRect.bottom - 20) {
              scroller.scrollTo({
                top: Math.max(0, scroller.scrollTop + (relativeTop - desiredTop)),
                behavior: 'smooth',
              });
            }
            return;
          }
          try {
            target.scrollIntoView({ behavior: 'smooth', block: 'center', inline: 'nearest' });
          } catch {
            target.scrollIntoView(false);
          }
        };
        window.setTimeout(scrollFocused, 120);
        window.setTimeout(scrollFocused, 340);
      }
    },
    { passive: true },
  );
}

/** Returns true on touch-primary or mobile-width viewports where hover tooltips do not exist */
export function isTouchLikeViewport(): boolean {
  if (typeof window === 'undefined') return false;
  return (
    window.innerWidth < 768 ||
    Boolean(window.matchMedia?.('(hover: none), (pointer: coarse)').matches) ||
    (typeof navigator !== 'undefined' && navigator.maxTouchPoints > 0 && window.innerWidth <= 1240)
  );
}

/** Keep mobile browser status bar / theme-color synchronized with light & dark mode */
export function syncThemeColorMeta(isDark: boolean): void {
  if (typeof document === 'undefined') return;
  const color = isDark ? '#0B0B0E' : '#F5F4F0';
  let meta = document.querySelector('meta[name="theme-color"]');
  if (!meta) {
    meta = document.createElement('meta');
    meta.setAttribute('name', 'theme-color');
    document.head.appendChild(meta);
  }
  meta.setAttribute('content', color);
}
