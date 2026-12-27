import { isTouchLikeViewport } from './mobileCompat.js';

export type SavePngOutcome =
  | { status: 'shared' }
  | { status: 'downloaded' }
  | { status: 'cancelled' }
  | { status: 'fallback_preview'; dataUrl: string };

function canvasToBlobSafe(canvas: HTMLCanvasElement): Promise<Blob | null> {
  return new Promise((resolve) => {
    try {
      canvas.toBlob((blob) => resolve(blob), 'image/png');
    } catch {
      resolve(null);
    }
  });
}

function dataUrlToBlob(dataUrl: string): Blob {
  const [header, b64] = dataUrl.split(',');
  const mime = header?.match(/:(.*?);/)?.[1] ?? 'image/png';
  const binary = atob(b64 ?? '');
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return new Blob([bytes], { type: mime });
}

export function triggerBlobDownloadPng(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.rel = 'noopener';
  a.style.display = 'none';
  document.body.appendChild(a);
  a.click();
  window.setTimeout(() => {
    a.remove();
    URL.revokeObjectURL(url);
  }, 8000);
}

function isInAppWebView(): boolean {
  if (typeof navigator === 'undefined') return false;
  return /MicroMessenger|QQ\/|Weibo|XiaoHongShu|AlipayClient|DingTalk|Lark/i.test(
    navigator.userAgent,
  );
}

/**
 * Cross-platform bulletproof PNG export for iOS Safari, Android Chrome, WeChat/In-App WebViews,
 * PWA standalone mode, Duo/Foldables, and Desktop browsers:
 * 1. Mobile/Touch: tries Web Share Level 2 (`navigator.share({ files })` -> native "Save Image" to Photos / Share to WeChat).
 * 2. In-app WebView / unsupported mobile browser: immediately returns `fallback_preview` so the UI opens
 *    a crisp full-view `<img>` long-press-to-save lightbox (zero silent failures!).
 * 3. Desktop: reliable Blob URL download attached to document.body.
 */
export async function saveCanvasAsPng(
  canvas: HTMLCanvasElement,
  filename: string,
  title: string,
): Promise<SavePngOutcome> {
  const dataUrl = canvas.toDataURL('image/png');
  const blob = (await canvasToBlobSafe(canvas)) ?? dataUrlToBlob(dataUrl);
  const safeName = filename.endsWith('.png') ? filename : `${filename}.png`;
  const isTouch = isTouchLikeViewport();

  if (isTouch) {
    // 1. Prefer native OS Share Sheet with File (works on iOS Safari 15+, iOS Chrome, Android Chrome/Edge, PWA)
    if (!isInAppWebView() && typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
      try {
        const file = new File([blob], safeName, { type: 'image/png' });
        const canShareFiles =
          typeof navigator.canShare === 'function' ? navigator.canShare({ files: [file] }) : false;
        if (canShareFiles) {
          await navigator.share({
            files: [file],
            title,
          });
          return { status: 'shared' };
        }
      } catch (err) {
        if ((err as DOMException)?.name === 'AbortError') {
          return { status: 'cancelled' };
        }
        // Fall through to long-press preview sheet cleanly
      }
    }

    // 2. Mobile fallback (WeChat / iOS WebView / HTTP / older mobile browser): show guaranteed long-press <img> sheet
    return { status: 'fallback_preview', dataUrl };
  }

  // 3. Desktop browser: clean Blob ObjectURL download
  triggerBlobDownloadPng(blob, safeName);
  return { status: 'downloaded' };
}
