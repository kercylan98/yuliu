import { useState } from 'react';
import {
  Check,
  Coffee,
  Copy,
  Download,
  ExternalLink,
  Heart,
  Mail,
  ShieldCheck,
  Smartphone,
  Sparkles,
  X,
} from 'lucide-react';
import { useDismissTransition } from '../../hooks/useDismissTransition.js';
import { usePreferences } from '../../lib/preferences.js';
import { SegmentedTabs } from '../common/SegmentedTabs.js';

interface SponsorModalProps {
  onClose: () => void;
}

type SponsorChannel = 'wechat' | 'alipay' | 'afdian' | 'paypal';

const PAYPAL_EMAIL = 'kercylan@gmail.com';
const PAYPAL_SEND_URL = 'https://www.paypal.com/myaccount/transfer/homepage';
const AFDIAN_URL = 'https://ifdian.net/a/yuliuapp';

export function SponsorModal({ onClose }: SponsorModalProps) {
  const { prefs } = usePreferences();
  const { closing, requestClose, backdropRef, panelRef, panelStyle, backdropStyle } =
    useDismissTransition(onClose);

  const isChineseLocale = prefs.lang === 'zh-CN' || prefs.lang === 'zh-TW';
  const [channel, setChannel] = useState<SponsorChannel>(isChineseLocale ? 'wechat' : 'paypal');
  const [copiedKey, setCopiedKey] = useState<'paypal' | 'afdian' | null>(null);

  const copyValue = async (val: string, key: 'paypal' | 'afdian') => {
    try {
      await navigator.clipboard.writeText(val);
      setCopiedKey(key);
      window.setTimeout(() => setCopiedKey(null), 2000);
    } catch {
      // Fallback ignored
    }
  };

  return (
    <div
      ref={backdropRef}
      style={backdropStyle}
      onClick={requestClose}
      className={`${closing ? 'animate-backdrop-out' : 'animate-backdrop-in'} duo-modal-backdrop mobile-sheet-backdrop fixed inset-0 z-50 flex items-end justify-center bg-zinc-950/60 p-0 backdrop-blur-xs sm:items-center sm:p-4`}
    >
      <div
        ref={(el) => {
          panelRef.current = el;
        }}
        style={panelStyle}
        onClick={(e) => e.stopPropagation()}
        className={`${closing ? 'animate-slide-down-sheet sm:animate-modal-pop-out' : 'animate-slide-up-sheet sm:animate-pop-in'} mobile-sheet-panel safe-bottom surface-elevated flex max-h-[86dvh] w-full flex-col overflow-hidden rounded-t-3xl sm:max-h-[90dvh] sm:max-w-[540px] sm:rounded-2xl`}
      >
        {/* Header with subtle warm ambient banner */}
        <div data-sheet-handle className="shrink-0">
          <div className="flex justify-center pt-2.5 sm:hidden">
            <span className="h-1 w-10 rounded-full bg-zinc-300 dark:bg-zinc-700" />
          </div>
          <div className="relative overflow-hidden border-b border-zinc-100 px-5 py-4 dark:border-zinc-800">
            <div className="pointer-events-none absolute -top-12 -right-12 h-32 w-32 rounded-full bg-amber-400/15 blur-2xl dark:bg-amber-400/10" />
            <div className="pointer-events-none absolute -bottom-10 -left-10 h-28 w-28 rounded-full bg-teal-400/15 blur-2xl dark:bg-teal-400/10" />
            <div className="relative flex items-start justify-between gap-3">
              <div className="flex items-start gap-3">
                <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-amber-500/20 via-rose-500/15 to-teal-500/20 text-amber-600 ring-1 ring-amber-500/25 dark:text-amber-300">
                  <Coffee className="h-5 w-5" />
                </span>
                <div>
                  <h3 className="text-sm font-bold text-zinc-900 dark:text-zinc-100">
                    请作者喝杯咖啡 · 支持预流持续开源
                  </h3>
                  <p className="mt-0.5 text-[11px] leading-relaxed text-zinc-500 dark:text-zinc-400">
                    坚持四不做原则：不导流网贷 · 不卖理财课 · 不贩卖焦虑 · 免费透明
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={requestClose}
                className="btn-icon shrink-0 rounded-lg p-1.5 text-zinc-400 hover:bg-zinc-100 hover:text-zinc-700 dark:hover:bg-zinc-800 dark:hover:text-zinc-100"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>
        </div>

        {/* Scrollable Body */}
        <div className="sheet-scroll flex-1 space-y-4 overflow-y-auto p-5 text-xs">
          {/* Payment Channel Switcher */}
          <SegmentedTabs
            variant="grid"
            value={channel}
            onChange={setChannel}
            items={[
              { id: 'wechat', label: '微信' },
              { id: 'alipay', label: '支付宝' },
              { id: 'afdian', label: '爱发电' },
              { id: 'paypal', label: 'PayPal' },
            ]}
          />

          {/* Channel 1: WeChat Pay */}
          {channel === 'wechat' && (
            <div className="animate-field-swap flex flex-col items-center rounded-2xl border border-emerald-200/80 bg-gradient-to-b from-emerald-50/70 via-white to-white p-5 text-center dark:border-emerald-500/25 dark:from-emerald-500/12 dark:via-zinc-900/70 dark:to-zinc-900/90">
              <div className="inline-flex items-center gap-1.5 rounded-full bg-emerald-600/10 px-3 py-1 text-[11px] font-semibold text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300">
                <Sparkles className="h-3 w-3" />
                <span>微信扫一扫 · 随心赞赏</span>
              </div>

              <div className="mt-4 overflow-hidden rounded-2xl bg-white p-2 shadow-lg ring-1 ring-emerald-200/80 dark:ring-emerald-500/30">
                <img
                  src="/sponsor/wechat.jpg"
                  alt="WeChat Pay QR Code"
                  className="h-auto w-[228px] max-w-full rounded-xl object-contain sm:w-[250px]"
                />
              </div>

              <div className="mt-3 flex flex-wrap items-center justify-center gap-2">
                <a
                  href="/sponsor/wechat.jpg"
                  download="Yuliu_WeChat_Sponsor.jpg"
                  className="btn-press inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-3.5 py-2 text-xs font-semibold text-white shadow-xs hover:bg-emerald-700"
                >
                  <Download className="h-3.5 w-3.5" />
                  <span>保存微信收款码</span>
                </a>
              </div>

              <p className="mt-2.5 inline-flex items-center gap-1 text-[11px] text-zinc-500 dark:text-zinc-400">
                <Smartphone className="h-3 w-3 shrink-0" />
                <span>手机端可长按图片或保存后，在微信扫一扫相册识别</span>
              </p>
            </div>
          )}

          {/* Channel 2: Alipay */}
          {channel === 'alipay' && (
            <div className="animate-field-swap flex flex-col items-center rounded-2xl border border-sky-200/80 bg-gradient-to-b from-sky-50/75 via-white to-white p-5 text-center dark:border-sky-500/25 dark:from-sky-500/12 dark:via-zinc-900/70 dark:to-zinc-900/90">
              <div className="inline-flex items-center gap-1.5 rounded-full bg-sky-600/10 px-3 py-1 text-[11px] font-semibold text-sky-700 dark:bg-sky-500/15 dark:text-sky-300">
                <Sparkles className="h-3 w-3" />
                <span>支付宝扫一扫 · 随心赞赏</span>
              </div>

              <div className="mt-4 overflow-hidden rounded-2xl bg-white p-2 shadow-lg ring-1 ring-sky-200/80 dark:ring-sky-500/30">
                <img
                  src="/sponsor/alipay.jpg"
                  alt="Alipay QR Code"
                  className="h-auto w-[228px] max-w-full rounded-xl object-contain sm:w-[250px]"
                />
              </div>

              <div className="mt-3 flex flex-wrap items-center justify-center gap-2">
                <a
                  href="/sponsor/alipay.jpg"
                  download="Yuliu_Alipay_Sponsor.jpg"
                  className="btn-press inline-flex items-center gap-1.5 rounded-xl bg-sky-600 px-3.5 py-2 text-xs font-semibold text-white shadow-xs hover:bg-sky-700"
                >
                  <Download className="h-3.5 w-3.5" />
                  <span>保存支付宝收款码</span>
                </a>
              </div>

              <p className="mt-2.5 inline-flex items-center gap-1 text-[11px] text-zinc-500 dark:text-zinc-400">
                <Smartphone className="h-3 w-3 shrink-0" />
                <span>手机端可长按图片或保存后，在支付宝扫一扫相册识别</span>
              </p>
            </div>
          )}

          {/* Channel 3: Afdian (爱发电) */}
          {channel === 'afdian' && (
            <div className="animate-field-swap space-y-4 rounded-2xl border border-violet-200/80 bg-gradient-to-b from-violet-50/75 via-white to-white p-5 dark:border-violet-500/25 dark:from-violet-500/12 dark:via-zinc-900/70 dark:to-zinc-900/90">
              <div className="flex items-center justify-between gap-2">
                <div className="inline-flex items-center gap-1.5 rounded-full bg-violet-600/10 px-3 py-1 text-[11px] font-semibold text-violet-700 dark:bg-violet-500/20 dark:text-violet-300">
                  <Sparkles className="h-3 w-3" />
                  <span>爱发电 · 创作者主页</span>
                </div>
                <span className="text-[11px] text-zinc-400">支持微信 / 支付宝</span>
              </div>

              <div className="rounded-xl border border-violet-200/75 bg-white/90 p-4 dark:border-violet-500/25 dark:bg-zinc-950/70">
                <div className="text-[11px] text-zinc-500 dark:text-zinc-400">爱发电主页网址</div>
                <div className="mt-1.5 flex flex-wrap items-center justify-between gap-2">
                  <span
                    data-no-i18n
                    className="min-w-0 truncate font-mono text-sm font-bold text-zinc-900 select-all dark:text-zinc-100"
                  >
                    {AFDIAN_URL}
                  </span>
                  <button
                    type="button"
                    onClick={() => void copyValue(AFDIAN_URL, 'afdian')}
                    className="btn-press inline-flex shrink-0 items-center gap-1.5 rounded-lg bg-violet-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-violet-700"
                  >
                    {copiedKey === 'afdian' ? (
                      <>
                        <Check className="h-3.5 w-3.5" />
                        <span>已复制链接</span>
                      </>
                    ) : (
                      <>
                        <Copy className="h-3.5 w-3.5" />
                        <span>复制网址</span>
                      </>
                    )}
                  </button>
                </div>
              </div>

              <p className="text-[11px] leading-relaxed text-zinc-600 dark:text-zinc-300">
                前往爱发电「预流」创作者主页，可自选单次或按月随心发电支持开源维护，全程支持微信与支付宝。
              </p>

              <a
                href={AFDIAN_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="btn-press flex w-full items-center justify-center gap-2 rounded-xl bg-violet-600 py-2.5 text-xs font-semibold text-white shadow-xs hover:bg-violet-700"
              >
                <span>前往爱发电主页支持</span>
                <ExternalLink className="h-3.5 w-3.5" />
              </a>
            </div>
          )}

          {/* Channel 4: PayPal International */}
          {channel === 'paypal' && (
            <div className="animate-field-swap space-y-4 rounded-2xl border border-indigo-200/80 bg-gradient-to-b from-indigo-50/70 via-white to-white p-5 dark:border-indigo-500/25 dark:from-indigo-500/12 dark:via-zinc-900/70 dark:to-zinc-900/90">
              <div className="flex items-center justify-between gap-2">
                <div className="inline-flex items-center gap-1.5 rounded-full bg-indigo-600/10 px-3 py-1 text-[11px] font-semibold text-indigo-700 dark:bg-indigo-500/20 dark:text-indigo-300">
                  <Heart className="h-3 w-3" />
                  <span>PayPal 国际赞赏通道</span>
                </div>
                <span className="text-[11px] text-zinc-400">USD / EUR / JPY / Any</span>
              </div>

              <div className="rounded-xl border border-indigo-200/75 bg-white/90 p-4 dark:border-indigo-500/25 dark:bg-zinc-950/70">
                <div className="text-[11px] text-zinc-500 dark:text-zinc-400">PayPal 收款邮箱</div>
                <div className="mt-1.5 flex flex-wrap items-center justify-between gap-2">
                  <div className="inline-flex min-w-0 items-center gap-2 font-mono text-sm font-bold text-zinc-900 select-all dark:text-zinc-100">
                    <Mail className="h-4 w-4 shrink-0 text-indigo-500" />
                    <span className="truncate" data-no-i18n>
                      {PAYPAL_EMAIL}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => void copyValue(PAYPAL_EMAIL, 'paypal')}
                    className="btn-press inline-flex shrink-0 items-center gap-1.5 rounded-lg bg-indigo-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-indigo-700"
                  >
                    {copiedKey === 'paypal' ? (
                      <>
                        <Check className="h-3.5 w-3.5" />
                        <span>已复制邮箱</span>
                      </>
                    ) : (
                      <>
                        <Copy className="h-3.5 w-3.5" />
                        <span>复制邮箱</span>
                      </>
                    )}
                  </button>
                </div>
              </div>

              <div className="space-y-2 text-[11px] leading-relaxed text-zinc-600 dark:text-zinc-300">
                <p>
                  复制上方邮箱后，前往 PayPal 转账页面输入该邮箱即可随心赞助任意金额（一杯咖啡的心意就足够温暖）。
                </p>
              </div>

              <a
                href={PAYPAL_SEND_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="btn-press flex w-full items-center justify-center gap-2 rounded-xl bg-zinc-900 py-2.5 text-xs font-semibold text-white shadow-xs hover:bg-zinc-800 dark:bg-zinc-100 dark:text-zinc-950 dark:hover:bg-white"
              >
                <span>打开 PayPal 转账页面</span>
                <ExternalLink className="h-3.5 w-3.5" />
              </a>
            </div>
          )}

          {/* Warm Promise Box */}
          <div className="flex items-start gap-2.5 rounded-xl bg-zinc-50 px-3.5 py-3 text-[11px] leading-relaxed text-zinc-500 dark:bg-zinc-900/70 dark:text-zinc-400">
            <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-teal-600 dark:text-teal-400" />
            <span>
              您的每一份心意，都将直接用于服务器运维与开源版本迭代。打赏完全自愿，即便不打赏，预流的全部核心功能也永远免费开放。
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
