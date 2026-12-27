import { useState } from 'react';
import { Monitor, Moon, Sun, Trash2, X } from 'lucide-react';
import {
  usePreferences,
  type CurrencyCode,
  type LangMode,
  type ThemeMode,
} from '../../lib/preferences.js';
import { Select } from '../common/Select.js';
import { useDismissTransition } from '../../hooks/useDismissTransition.js';

interface SettingsModalProps {
  ledgerCount: number;
  onOpenShare: () => void;
  onClearAllData: () => void;
  onClose: () => void;
}

export function SettingsModal({
  ledgerCount,
  onOpenShare,
  onClearAllData,
  onClose,
}: SettingsModalProps) {
  const { prefs, updatePrefs } = usePreferences();
  const { closing, requestClose, backdropRef, panelRef, panelStyle, backdropStyle } =
    useDismissTransition(onClose);
  const [confirmClear, setConfirmClear] = useState(false);

  const storageKb = (() => {
    try {
      const raw = localStorage.getItem('yuliu_local_ledgers_v2') ?? '';
      return (new Blob([raw]).size / 1024).toFixed(1);
    } catch {
      return '0.0';
    }
  })();

  return (
    <div
      ref={backdropRef}
      style={backdropStyle}
      onClick={requestClose}
      className={`${closing ? 'animate-backdrop-out' : 'animate-backdrop-in'} mobile-sheet-backdrop fixed inset-0 z-50 flex items-end justify-center bg-zinc-950/45 p-0 backdrop-blur-xs sm:items-center sm:p-4`}
    >
      <div
        ref={(el) => {
          panelRef.current = el;
        }}
        style={panelStyle}
        onClick={(e) => e.stopPropagation()}
        className={`${closing ? 'animate-slide-down-sheet sm:animate-modal-pop-out' : 'animate-slide-up-sheet sm:animate-pop-in'} mobile-sheet-panel surface-elevated flex max-h-[78dvh] w-full flex-col overflow-hidden rounded-t-3xl sm:max-h-[88dvh] sm:max-w-lg sm:rounded-2xl`}
      >
        <div data-sheet-handle className="shrink-0">
          <div className="flex justify-center pt-2.5 pb-1 sm:hidden">
            <span className="h-1 w-10 rounded-full bg-zinc-300 dark:bg-zinc-700" />
          </div>
          <div className="flex items-center justify-between border-b border-zinc-100 px-5 py-3 dark:border-zinc-800">
            <h3 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
              偏好设置
            </h3>
            <button
              type="button"
              onClick={requestClose}
              className="btn-icon rounded-lg p-1 text-zinc-400 hover:bg-zinc-100 hover:text-zinc-700 dark:hover:bg-zinc-800 dark:hover:text-zinc-200"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        <div className="sheet-scroll flex-1 space-y-5 overflow-y-auto p-5 text-[13px]">
          {/* Appearance Theme */}
          <div>
            <div className="mb-2 text-xs font-medium text-zinc-500 dark:text-zinc-400">
              外观主题
            </div>
            <div className="grid grid-cols-3 gap-2.5">
              {(
                [
                  { id: 'light', label: '明亮', icon: Sun },
                  { id: 'dark', label: '暗黑', icon: Moon },
                  { id: 'system', label: '跟随系统', icon: Monitor },
                ] as Array<{ id: ThemeMode; label: string; icon: typeof Sun }>
              ).map((opt) => {
                const Icon = opt.icon;
                const active = prefs.theme === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => updatePrefs({ theme: opt.id })}
                    className={`btn-press flex flex-col items-center gap-2 rounded-xl px-3 py-3 text-xs font-medium ${
                      active
                        ? 'bg-zinc-900 text-white shadow-xs dark:bg-zinc-100 dark:text-zinc-900'
                        : 'bg-zinc-100/80 text-zinc-600 hover:bg-zinc-200/70 dark:bg-zinc-800/80 dark:text-zinc-300 dark:hover:bg-zinc-800'
                    }`}
                  >
                    <Icon className="h-4 w-4" />
                    <span>{opt.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Language & Currency */}
          <div className="grid grid-cols-2 gap-4">
            <div>
              <div className="mb-2 text-xs font-medium text-zinc-500 dark:text-zinc-400">
                界面语言
              </div>
              <Select
                size="md"
                variant="bordered"
                className="w-full"
                value={prefs.lang}
                onChange={(v) => updatePrefs({ lang: v as LangMode })}
                options={[
                  { value: 'zh-CN', label: '简体中文' },
                  { value: 'zh-TW', label: '繁體中文' },
                  { value: 'en-US', label: 'English' },
                  { value: 'ja-JP', label: '日本語' },
                  { value: 'ko-KR', label: '한국어' },
                ]}
              />
            </div>

            <div>
              <div className="mb-2 text-xs font-medium text-zinc-500 dark:text-zinc-400">
                货币单位
              </div>
              <Select
                size="md"
                variant="bordered"
                className="w-full"
                value={prefs.currency}
                onChange={(v) => updatePrefs({ currency: v as CurrencyCode })}
                options={[
                  { value: 'CNY', label: 'CNY (¥)' },
                  { value: 'TWD', label: 'TWD (NT$)' },
                  { value: 'USD', label: 'USD ($)' },
                  { value: 'HKD', label: 'HKD (HK$)' },
                  { value: 'EUR', label: 'EUR (€)' },
                  { value: 'JPY', label: 'JPY (¥)' },
                  { value: 'KRW', label: 'KRW (₩)' },
                ]}
              />
            </div>
          </div>

          {/* Display Toggles */}
          <div className="space-y-2.5 border-t border-zinc-100 pt-4 dark:border-zinc-800">
            <label className="flex cursor-pointer items-center justify-between">
              <div>
                <div className="text-xs font-medium text-zinc-800 dark:text-zinc-200">
                  金额小数位柔化显示
                </div>
                <div className="text-[11px] text-zinc-400">
                  突出整数部分，扫读金额更轻松
                </div>
              </div>
              <input
                type="checkbox"
                checked={prefs.dimCents}
                onChange={(e) => updatePrefs({ dimCents: e.target.checked })}
                className="h-4 w-4 accent-teal-700"
              />
            </label>

            <label className="flex cursor-pointer items-center justify-between">
              <div>
                <div className="text-xs font-medium text-zinc-800 dark:text-zinc-200">
                  数值变动平滑过渡
                </div>
                <div className="text-[11px] text-zinc-400">
                  拖拽概率滑块时数字丝滑滚动
                </div>
              </div>
              <input
                type="checkbox"
                checked={prefs.animateNumbers}
                onChange={(e) => updatePrefs({ animateNumbers: e.target.checked })}
                className="h-4 w-4 accent-teal-700"
              />
            </label>
          </div>

          {/* Local Storage Summary */}
          <div className="rounded-xl bg-zinc-50 p-3.5 dark:bg-zinc-900/70">
            <div className="flex items-center justify-between text-xs">
              <div>
                <div className="font-medium text-zinc-800 dark:text-zinc-200">
                  本机浏览器存储
                </div>
                <div className="mt-0.5 text-[11px] text-zinc-400 tabular-nums">
                  {`已保存 ${ledgerCount} 个账本 · 占用 ${storageKb} KB`}
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpenShare();
                }}
                className="rounded-lg bg-white px-2.5 py-1.5 text-xs font-medium text-zinc-700 ring-1 ring-zinc-200 transition hover:bg-zinc-50 dark:bg-zinc-800 dark:text-zinc-200 dark:ring-zinc-700"
              >
                备份与分享
              </button>
            </div>

            {ledgerCount > 0 && (
              <div className="mt-3 flex items-center justify-end border-t border-zinc-200/70 pt-2.5 dark:border-zinc-800">
                {!confirmClear ? (
                  <button
                    type="button"
                    onClick={() => setConfirmClear(true)}
                    className="inline-flex items-center gap-1 text-[11px] text-rose-600 hover:underline"
                  >
                    <Trash2 className="h-3 w-3" />
                    <span>清空本机全部账本</span>
                  </button>
                ) : (
                  <div className="flex items-center gap-2 text-[11px]">
                    <span className="text-rose-600">确认清空？建议先导出备份</span>
                    <button
                      type="button"
                      onClick={() => setConfirmClear(false)}
                      className="rounded px-2 py-0.5 text-zinc-500 hover:bg-zinc-200/60"
                    >
                      取消
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        onClearAllData();
                        onClose();
                      }}
                      className="rounded bg-rose-600 px-2.5 py-0.5 font-medium text-white"
                    >
                      确认清空
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
