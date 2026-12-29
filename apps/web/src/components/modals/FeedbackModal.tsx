import { useState } from 'react';
import {
  Bug,
  CheckCircle2,
  Handshake,
  Lightbulb,
  Loader2,
  MessageSquarePlus,
  Send,
  ShieldCheck,
  Sparkles,
  Star,
  X,
} from 'lucide-react';
import { useDismissTransition } from '../../hooks/useDismissTransition.js';
import { usePreferences } from '../../lib/preferences.js';
import { submitUserFeedback, type FeedbackCategory } from '../../lib/telemetry.js';

interface FeedbackModalProps {
  defaultContact?: string;
  onClose: () => void;
}

const CATEGORIES: Array<{
  id: FeedbackCategory;
  label: string;
  icon: typeof Lightbulb;
  activeClass: string;
}> = [
  {
    id: 'feature',
    label: '功能建议',
    icon: Lightbulb,
    activeClass: 'border-teal-500 bg-teal-50 text-teal-800 dark:border-teal-400 dark:bg-teal-500/15 dark:text-teal-200',
  },
  {
    id: 'bug',
    label: '问题反馈',
    icon: Bug,
    activeClass: 'border-rose-500 bg-rose-50 text-rose-800 dark:border-rose-400 dark:bg-rose-500/15 dark:text-rose-200',
  },
  {
    id: 'ux',
    label: '体验优化',
    icon: Sparkles,
    activeClass: 'border-violet-500 bg-violet-50 text-violet-800 dark:border-violet-400 dark:bg-violet-500/15 dark:text-violet-200',
  },
  {
    id: 'business',
    label: '合作联系',
    icon: Handshake,
    activeClass: 'border-amber-500 bg-amber-50 text-amber-800 dark:border-amber-400 dark:bg-amber-500/15 dark:text-amber-200',
  },
];

const RATING_LABELS: Record<number, string> = {
  1: '待改进',
  2: '一般',
  3: '还不错',
  4: '很好用',
  5: '非常推荐',
};

export function FeedbackModal({ defaultContact = '', onClose }: FeedbackModalProps) {
  const { prefs, tr } = usePreferences();
  const { closing, requestClose, backdropRef, panelRef, panelStyle, backdropStyle } =
    useDismissTransition(onClose);

  const [category, setCategory] = useState<FeedbackCategory>('feature');
  const [rating, setRating] = useState<number | null>(5);
  const [content, setContent] = useState('');
  const [contact, setContact] = useState(defaultContact);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submittedId, setSubmittedId] = useState<string | null>(null);

  const charCount = content.trim().length;
  const canSubmit = charCount >= 4 && charCount <= 2000 && !submitting;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!canSubmit) {
      setError(tr('请至少输入 4 个字的反馈内容'));
      return;
    }
    setSubmitting(true);
    setError(null);
    try {
      const res = await submitUserFeedback({
        category,
        rating,
        content,
        contact,
        lang: prefs.lang,
      });
      setSubmittedId(res.id);
    } catch (err) {
      const eObj = err as Error & { code?: string };
      if (eObj.code === 'RATE_LIMITED') {
        setError(tr('提交过于频繁，请稍后再试'));
      } else if (eObj.code === 'INVALID_FEEDBACK') {
        setError(tr('反馈内容长度需在 4 至 2000 字之间'));
      } else {
        setError(tr('发送失败，请检查网络连接后重试'));
      }
    } finally {
      setSubmitting(false);
    }
  };

  const resetForm = () => {
    setContent('');
    setSubmittedId(null);
    setError(null);
  };

  return (
    <div
      ref={backdropRef}
      style={backdropStyle}
      onClick={requestClose}
      className={`${closing ? 'animate-backdrop-out' : 'animate-backdrop-in'} duo-modal-backdrop mobile-sheet-backdrop fixed inset-0 z-50 flex items-end justify-center bg-zinc-950/50 p-0 backdrop-blur-xs sm:items-center sm:p-4`}
    >
      <div
        ref={(el) => {
          panelRef.current = el;
        }}
        style={panelStyle}
        onClick={(e) => e.stopPropagation()}
        className={`${closing ? 'animate-slide-down-sheet sm:animate-modal-pop-out' : 'animate-slide-up-sheet sm:animate-pop-in'} mobile-sheet-panel safe-bottom surface-elevated flex max-h-[82dvh] w-full flex-col overflow-hidden rounded-t-3xl sm:max-h-[88dvh] sm:max-w-[480px] sm:rounded-2xl`}
      >
        <div data-sheet-handle className="shrink-0">
          <div className="flex justify-center pt-2.5 sm:hidden">
            <span className="h-1 w-10 rounded-full bg-zinc-300 dark:bg-zinc-700" />
          </div>
          <div className="flex items-center justify-between gap-2 border-b border-zinc-100 px-5 py-3.5 dark:border-zinc-800">
            <div className="flex min-w-0 items-center gap-2.5">
              <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-teal-50 text-teal-700 dark:bg-teal-500/15 dark:text-teal-300">
                <MessageSquarePlus className="h-4 w-4" />
              </span>
              <div className="min-w-0">
                <h3 className="truncate text-sm font-bold text-zinc-900 dark:text-zinc-100">
                  意见反馈与建议
                </h3>
                <p className="truncate text-[11px] text-zinc-400">
                  你的每一条真实声音都会直接送达开发者
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={requestClose}
              aria-label="关闭"
              className="btn-icon shrink-0 rounded-lg p-1.5 text-zinc-400 hover:bg-zinc-100 hover:text-zinc-700 dark:hover:bg-zinc-800 dark:hover:text-zinc-100"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        <div className="sheet-scroll flex-1 overflow-y-auto px-5 py-4">
          {submittedId ? (
            <div className="space-y-4 py-6 text-center">
              <div className="mx-auto inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-teal-50 text-teal-600 dark:bg-teal-500/15 dark:text-teal-400">
                <CheckCircle2 className="h-6 w-6" />
              </div>
              <div className="space-y-1">
                <h4 className="text-base font-bold text-zinc-900 dark:text-zinc-100">
                  已收到你的反馈，感谢支持！
                </h4>
                <p className="text-xs leading-relaxed text-zinc-500 dark:text-zinc-400">
                  我们会认真阅读并尽快优化迭代；如留有联系方式，处理进展会及时同步给你。
                </p>
                <div className="pt-1 font-mono text-[11px] text-zinc-400" data-no-i18n>
                  #{submittedId}
                </div>
              </div>
              <div className="flex items-center justify-center gap-2 pt-2">
                <button
                  type="button"
                  onClick={resetForm}
                  className="btn-press rounded-xl border border-zinc-200 bg-white px-4 py-2 text-xs font-medium text-zinc-700 hover:bg-zinc-50 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-200"
                >
                  再提一条
                </button>
                <button
                  type="button"
                  onClick={requestClose}
                  className="btn-press rounded-xl bg-zinc-900 px-5 py-2 text-xs font-semibold text-white hover:bg-zinc-800 dark:bg-zinc-100 dark:text-zinc-900"
                >
                  完成
                </button>
              </div>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4 text-xs">
              {/* Category selector (2x2 on narrow/Duo, 4-col on desktop) */}
              <div className="space-y-1.5">
                <div className="font-semibold text-zinc-700 dark:text-zinc-300">反馈类型</div>
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                  {CATEGORIES.map((cat) => {
                    const Icon = cat.icon;
                    const active = category === cat.id;
                    return (
                      <button
                        key={cat.id}
                        type="button"
                        onClick={() => setCategory(cat.id)}
                        className={`btn-press flex items-center justify-center gap-1.5 rounded-xl border px-2.5 py-2 text-xs font-semibold transition ${
                          active
                            ? cat.activeClass
                            : 'border-zinc-200 bg-white text-zinc-600 hover:bg-zinc-50 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-300'
                        }`}
                      >
                        <Icon className="h-3.5 w-3.5 shrink-0" />
                        <span>{cat.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Optional Satisfaction Rating */}
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-zinc-50 px-3 py-2.5 dark:bg-zinc-900/65">
                <span className="font-medium text-zinc-600 dark:text-zinc-300">整体体验评分</span>
                <div className="flex items-center gap-1">
                  {[1, 2, 3, 4, 5].map((n) => {
                    const filled = rating !== null && n <= rating;
                    return (
                      <button
                        key={n}
                        type="button"
                        onClick={() => setRating(rating === n ? null : n)}
                        aria-label={`${n}`}
                        className="btn-icon p-0.5 text-amber-400 transition hover:scale-110"
                      >
                        <Star
                          className={`h-4 w-4 ${
                            filled
                              ? 'fill-amber-400 text-amber-400'
                              : 'text-zinc-300 dark:text-zinc-700'
                          }`}
                        />
                      </button>
                    );
                  })}
                  {rating !== null && (
                    <span className="ml-1 text-[11px] font-medium text-amber-700 dark:text-amber-300">
                      {RATING_LABELS[rating]}
                    </span>
                  )}
                </div>
              </div>

              {/* Main Content Textarea */}
              <label className="block space-y-1.5">
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-zinc-700 dark:text-zinc-300">详细内容 *</span>
                  <span
                    className={`text-[11px] tabular-nums ${
                      charCount > 2000 ? 'font-semibold text-rose-500' : 'text-zinc-400'
                    }`}
                  >
                    {`${charCount} / 2000`}
                  </span>
                </div>
                <textarea
                  rows={4}
                  required
                  minLength={4}
                  maxLength={2000}
                  value={content}
                  onChange={(e) => {
                    setContent(e.target.value);
                    if (error) setError(null);
                  }}
                  placeholder="欢迎描述你遇到的具体问题、想要的新能力或任何改进建议..."
                  className="w-full resize-none rounded-xl border border-zinc-200 bg-white px-3.5 py-2.5 text-sm leading-relaxed text-zinc-900 placeholder:text-zinc-400 focus:border-teal-500 focus:outline-none sm:text-xs dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-100"
                />
              </label>

              {/* Optional Contact */}
              <label className="block space-y-1.5">
                <span className="font-semibold text-zinc-700 dark:text-zinc-300">
                  联系方式（选填）
                </span>
                <input
                  type="text"
                  maxLength={160}
                  value={contact}
                  onChange={(e) => setContact(e.target.value)}
                  placeholder="邮箱 / 微信号 / 手机号，方便我们回复跟进"
                  className="w-full rounded-xl border border-zinc-200 bg-white px-3.5 py-2 text-sm text-zinc-900 placeholder:text-zinc-400 focus:border-teal-500 focus:outline-none sm:text-xs dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-100"
                />
              </label>

              {/* Privacy Reassurance */}
              <div className="flex items-start gap-2 rounded-xl bg-teal-50/60 px-3 py-2 text-[11px] leading-relaxed text-teal-900 dark:bg-teal-500/10 dark:text-teal-200">
                <ShieldCheck className="mt-0.5 h-3.5 w-3.5 shrink-0 text-teal-600 dark:text-teal-400" />
                <span>
                  仅附带当前语言与屏幕设备类型以便定位适配问题，绝不会上传你的账本金额与财务数据。
                </span>
              </div>

              {error && (
                <div className="rounded-xl bg-rose-50 px-3 py-2 text-xs font-medium text-rose-700 dark:bg-rose-500/15 dark:text-rose-300">
                  {error}
                </div>
              )}

              <div className="flex items-center justify-end gap-2 pt-1">
                <button
                  type="button"
                  onClick={requestClose}
                  className="btn-press rounded-xl border border-zinc-200 bg-white px-4 py-2 text-xs font-medium text-zinc-600 hover:bg-zinc-50 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-300"
                >
                  取消
                </button>
                <button
                  type="submit"
                  disabled={!canSubmit}
                  className="btn-press inline-flex items-center gap-1.5 rounded-xl bg-teal-600 px-5 py-2 text-xs font-semibold text-white hover:bg-teal-700 disabled:opacity-45"
                >
                  {submitting ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <Send className="h-3.5 w-3.5" />
                  )}
                  <span>{submitting ? '正在提交...' : '提交反馈'}</span>
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
