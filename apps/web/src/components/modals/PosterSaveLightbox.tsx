import { Download, Smartphone, X } from 'lucide-react';
import { useDismissTransition } from '../../hooks/useDismissTransition.js';
import { triggerBlobDownloadPng } from '../../lib/savePosterImage.js';
import type { LangMode } from '../../lib/preferences.js';

interface PosterSaveLightboxProps {
  dataUrl: string;
  filename: string;
  lang: LangMode;
  onClose: () => void;
}

const COPY: Record<
  LangMode,
  { title: string; instruction: string; browserDl: string; close: string }
> = {
  'zh-CN': {
    title: '长按下方海报保存到相册',
    instruction: '手指长按图片 1 秒 → 选择「存储图像 / 保存到相册」或直接转发给好友',
    browserDl: '尝试浏览器直接下载',
    close: '关闭',
  },
  'zh-TW': {
    title: '長按下方海報儲存至相簿',
    instruction: '手指長按圖片 1 秒 → 選擇「儲存影像 / 儲存到相簿」或直接轉傳好友',
    browserDl: '嘗試瀏覽器直接下載',
    close: '關閉',
  },
  'en-US': {
    title: 'Press & Hold Image to Save',
    instruction: 'Long-press the poster below → tap "Save to Photos" or share directly',
    browserDl: 'Try browser download',
    close: 'Close',
  },
  'ja-JP': {
    title: '画像を長押しして写真に保存',
    instruction: '下の画像を長押し →「写真に保存」を選択してください',
    browserDl: 'ブラウザで直接ダウンロード',
    close: '閉じる',
  },
  'ko-KR': {
    title: '이미지를 길게 눌러 앨범에 저장',
    instruction: '아래 포스터를 길게 눌러「사진 앱에 저장」을 선택하세요',
    browserDl: '브라우저 직접 다운로드 시도',
    close: '닫기',
  },
};

export function PosterSaveLightbox({
  dataUrl,
  filename,
  lang,
  onClose,
}: PosterSaveLightboxProps) {
  const c = COPY[lang] ?? COPY['zh-CN'];
  const { closing, requestClose, backdropRef, panelRef, panelStyle, backdropStyle } =
    useDismissTransition(onClose, { allowDesktopBackdropClose: true });

  const handleFallbackDownload = () => {
    try {
      const [header, b64] = dataUrl.split(',');
      const mime = header?.match(/:(.*?);/)?.[1] ?? 'image/png';
      const bin = atob(b64 ?? '');
      const bytes = new Uint8Array(bin.length);
      for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
      triggerBlobDownloadPng(new Blob([bytes], { type: mime }), filename);
    } catch {
      // Ignore
    }
  };

  return (
    <div
      ref={backdropRef}
      style={backdropStyle}
      onClick={requestClose}
      className={`${closing ? 'animate-backdrop-out' : 'animate-backdrop-in'} duo-modal-backdrop mobile-sheet-backdrop fixed inset-0 z-[75] flex items-end justify-center bg-black/75 p-0 backdrop-blur-sm sm:items-center sm:p-4`}
    >
      <div
        ref={(el) => {
          panelRef.current = el;
        }}
        style={panelStyle}
        onClick={(e) => e.stopPropagation()}
        className={`${closing ? 'animate-slide-down-sheet sm:animate-modal-pop-out' : 'animate-slide-up-sheet sm:animate-pop-in'} mobile-sheet-panel surface-elevated flex max-h-[84dvh] w-full flex-col overflow-hidden rounded-t-3xl sm:max-w-[460px] sm:rounded-3xl`}
      >
        <div data-sheet-handle className="shrink-0">
          <div className="flex justify-center pt-2.5 pb-1 sm:hidden">
            <span className="h-1 w-10 rounded-full bg-zinc-300 dark:bg-zinc-700" />
          </div>
          <div className="flex items-center justify-between border-b border-zinc-100 px-4 py-3 dark:border-zinc-800">
            <div className="flex items-center gap-2">
              <Smartphone className="h-4 w-4 text-teal-600 dark:text-teal-400" />
              <span className="text-sm font-bold text-zinc-900 dark:text-zinc-50">{c.title}</span>
            </div>
            <button
              type="button"
              onClick={requestClose}
              className="btn-icon rounded-lg p-1.5 text-zinc-400 hover:bg-zinc-100 dark:hover:bg-zinc-800"
              aria-label={c.close}
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        <div className="sheet-scroll flex flex-1 flex-col items-center gap-3 overflow-y-auto p-4">
          <p className="rounded-xl bg-teal-50/90 px-3 py-2 text-center text-xs font-semibold text-teal-800 dark:bg-teal-500/15 dark:text-teal-300">
            {c.instruction}
          </p>
          <img
            data-poster-img
            src={dataUrl}
            alt={filename}
            className="max-h-[54dvh] w-auto rounded-2xl shadow-xl ring-1 ring-black/15 dark:ring-white/15"
          />
          <button
            type="button"
            onClick={handleFallbackDownload}
            className="btn-press inline-flex items-center gap-1.5 rounded-xl border border-zinc-200 bg-white px-3.5 py-2 text-xs font-medium text-zinc-600 hover:bg-zinc-50 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-300"
          >
            <Download className="h-3.5 w-3.5" />
            <span>{c.browserDl}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
