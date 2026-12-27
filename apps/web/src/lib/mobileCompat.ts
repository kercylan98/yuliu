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

  // Detect active virtual keyboard on touch/mobile viewports (hides floating bottom TabBar cleanly)
  const keyboardOpen = kbInset > 120 && width < 1024;
  if (keyboardOpen) {
    root.setAttribute('data-keyboard-open', 'true');
  } else {
    root.removeAttribute('data-keyboard-open');
  }

  // Detect W3C Dual-Screen / Foldable Viewport Segments (Surface Duo, Z Fold, Pixel Fold, iPhone Duo)
  const segments = window.viewport?.segments;
  if (Array.isArray(segments) && segments.length >= 2) {
    const [s0, s1] = segments;
    if (Math.abs(s0.y - s1.y) < 10 && s1.x > s0.x) {
      // Horizontal dual-screen (Book posture: Left screen | Hinge | Right screen)
      const hingeW = Math.max(0, Math.round(s1.x - (s0.x + s0.width)));
      root.setAttribute('data-posture', 'dual-horizontal');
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
      root.style.setProperty('--seg-top-h', `${Math.round(s0.height)}px`);
      root.style.setProperty('--seg-hinge-h', `${hingeH}px`);
      root.style.setProperty('--seg-bottom-top', `${Math.round(s1.y)}px`);
      root.style.setProperty('--seg-bottom-h', `${Math.round(s1.height)}px`);
      return;
    }
  }

  // Fallback CSS media query detection for horizontal/vertical viewport segments
  if (window.matchMedia?.('(horizontal-viewport-segments: 2)').matches) {
    root.setAttribute('data-posture', 'dual-horizontal');
  } else if (window.matchMedia?.('(vertical-viewport-segments: 2)').matches) {
    root.setAttribute('data-posture', 'dual-vertical');
  } else {
    root.setAttribute('data-posture', 'single');
  }
}

export function initMobileBrowserCompat(): void {
  if (installed || typeof window === 'undefined') return;
  installed = true;

  updateViewportMetrics();

  // Keep --app-vh, --kb-inset & dual-screen segments synced on orientation, fold/unfold, or keyboard toggle
  window.addEventListener('resize', updateViewportMetrics, { passive: true });
  window.addEventListener('orientationchange', () => {
    window.setTimeout(updateViewportMetrics, 120);
  }, { passive: true });
  window.visualViewport?.addEventListener('resize', updateViewportMetrics, { passive: true });
  window.visualViewport?.addEventListener('scroll', updateViewportMetrics, { passive: true });

  // 1. iOS Safari ignores `user-scalable=no` since iOS 10; intercept proprietary gesture* pinch events cleanly
  const preventGestureZoom = (e: Event) => {
    e.preventDefault();
  };
  document.addEventListener('gesturestart', preventGestureZoom, { passive: false });
  document.addEventListener('gesturechange', preventGestureZoom, { passive: false });
  document.addEventListener('gestureend', preventGestureZoom, { passive: false });

  // 2. Prevent accidental multi-finger pinch zoom on touchmove (Android WebViews & iOS Safari)
  document.addEventListener(
    'touchmove',
    (e: TouchEvent) => {
      if (e.touches.length > 1) {
        e.preventDefault();
      }
    },
    { passive: false },
  );

  // 3. Prevent rapid double-tap zoom on non-interactive canvas/text (interactive buttons/nav use CSS touch-action: manipulation so double-tap click stays 100% intact!)
  let lastTouchEnd = 0;
  let lastTapX = 0;
  let lastTapY = 0;
  document.addEventListener(
    'touchend',
    (e: TouchEvent) => {
      if (e.touches.length > 0 || isTextEditable(e.target)) return;
      if (
        e.target instanceof Element &&
        e.target.closest('button, a, [role="button"], [role="tab"], nav, .recharts-wrapper')
      ) {
        return;
      }
      const touch = e.changedTouches[0];
      const now = Date.now();
      if (
        touch &&
        now - lastTouchEnd <= 280 &&
        Math.hypot(touch.clientX - lastTapX, touch.clientY - lastTapY) < 40
      ) {
        e.preventDefault();
      }
      lastTouchEnd = now;
      if (touch) {
        lastTapX = touch.clientX;
        lastTapY = touch.clientY;
      }
    },
    { passive: false },
  );

  // 4. Smoothly scroll focused mobile input into view inside its sheet or viewport above the soft keyboard
  document.addEventListener(
    'focusin',
    (e: FocusEvent) => {
      if (window.innerWidth >= 1024) return;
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
    Boolean(window.matchMedia?.('(hover: none), (pointer: coarse)').matches)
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
