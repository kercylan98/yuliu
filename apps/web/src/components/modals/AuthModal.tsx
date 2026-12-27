import { useEffect, useState } from 'react';
import {
  CheckCircle2,
  Cloud,
  Eye,
  EyeOff,
  Loader2,
  Lock,
  Mail,
  User,
  X,
} from 'lucide-react';
import type { CloudSyncSummary } from '../../lib/cloudSync.js';
import type { CloudAuthController } from '../../hooks/useCloudAuth.js';
import { useDismissTransition } from '../../hooks/useDismissTransition.js';
import type { LegalDocTab } from './LegalDocsModal.js';

interface AuthModalProps {
  auth: CloudAuthController;
  localLedgerCount: number;
  initialMode?: 'login' | 'register';
  onOpenLegal: (tab: LegalDocTab) => void;
  onSuccess?: (summary: CloudSyncSummary | null) => void;
  onClose: () => void;
}

export function AuthModal({
  auth,
  localLedgerCount,
  initialMode = 'login',
  onOpenLegal,
  onSuccess,
  onClose,
}: AuthModalProps) {
  const [mode, setMode] = useState<'login' | 'register'>(initialMode);
  const [email, setEmail] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [acceptPolicies, setAcceptPolicies] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [localError, setLocalError] = useState<string | null>(null);
  const { closing, requestClose, backdropRef, panelRef, panelStyle, backdropStyle } =
    useDismissTransition(onClose);
  const isDesktopFocus = typeof window !== 'undefined' && window.innerWidth >= 768;

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') requestClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [requestClose]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLocalError(null);
    auth.clearError();

    const trimmedEmail = email.trim();
    if (!trimmedEmail || !trimmedEmail.includes('@')) {
      setLocalError('请输入有效的电子邮箱地址');
      return;
    }
    if (password.length < 8) {
      setLocalError('密码长度需为 8 至 128 位');
      return;
    }

    if (mode === 'register') {
      if (password !== confirmPassword) {
        setLocalError('两次输入的密码不一致');
        return;
      }
      if (!acceptPolicies) {
        setLocalError('请先阅读并勾选同意《用户协议》和《隐私政策》');
        return;
      }
    }

    setSubmitting(true);
    try {
      const summary =
        mode === 'register'
          ? await auth.register({
              email: trimmedEmail,
              password,
              displayName: displayName.trim() || undefined,
              acceptPolicies: true,
            })
          : await auth.login({
              email: trimmedEmail,
              password,
            });
      onSuccess?.(summary);
      onClose();
    } catch (err) {
      setLocalError(err instanceof Error ? err.message : '操作失败，请稍后再试');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      ref={backdropRef}
      style={backdropStyle}
      className={`${closing ? 'animate-backdrop-out' : 'animate-backdrop-in'} duo-modal-backdrop mobile-sheet-backdrop fixed inset-0 z-50 flex items-end justify-center bg-black/50 p-0 backdrop-blur-xs sm:items-center sm:p-4`}
      onClick={requestClose}
    >
      <div
        ref={(el) => {
          panelRef.current = el;
        }}
        style={panelStyle}
        className={`${closing ? 'animate-modal-pop-out' : 'animate-modal-pop'} mobile-sheet-panel safe-bottom flex max-h-[78dvh] w-full max-w-md flex-col overflow-hidden rounded-t-3xl bg-white shadow-2xl sm:max-h-[88dvh] sm:rounded-2xl dark:bg-zinc-950 dark:ring-1 dark:ring-zinc-800`}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Mobile grab bar */}
        <div data-sheet-handle className="shrink-0">
          <div className="flex justify-center pt-2.5 sm:hidden">
            <span className="h-1 w-10 rounded-full bg-zinc-300 dark:bg-zinc-700" />
          </div>
          {/* Header */}
          <div className="flex items-center justify-between border-b border-zinc-100 px-5 py-3.5 dark:border-zinc-800">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-teal-50 text-teal-600 dark:bg-teal-500/15 dark:text-teal-400">
              <Cloud className="h-4 w-4" />
            </div>
            <div>
              <h2 className="text-sm font-bold text-zinc-900 dark:text-zinc-100">
                {mode === 'login' ? '登录预流云同步' : '注册预流账号'}
              </h2>
              <p className="text-[11px] text-zinc-500 dark:text-zinc-400">
                跨设备云存储 · 多端新增账本自动无损合并
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={requestClose}
            className="rounded-lg p-1.5 text-zinc-400 hover:bg-zinc-100 hover:text-zinc-700 dark:hover:bg-zinc-800 dark:hover:text-zinc-200"
          >
            <X className="h-4 w-4" />
          </button>
          </div>
        </div>

        {/* Mode Switcher */}
        <div className="px-5 pt-4">
          <div className="grid grid-cols-2 rounded-xl bg-zinc-100 p-1 dark:bg-zinc-900">
            <button
              type="button"
              onClick={() => {
                setMode('login');
                setLocalError(null);
              }}
              className={`rounded-lg py-1.5 text-xs font-semibold transition ${
                mode === 'login'
                  ? 'bg-white text-zinc-900 shadow-xs dark:bg-zinc-800 dark:text-zinc-100'
                  : 'text-zinc-500 dark:text-zinc-400'
              }`}
            >
              账号登录
            </button>
            <button
              type="button"
              onClick={() => {
                setMode('register');
                setLocalError(null);
              }}
              className={`rounded-lg py-1.5 text-xs font-semibold transition ${
                mode === 'register'
                  ? 'bg-white text-zinc-900 shadow-xs dark:bg-zinc-800 dark:text-zinc-100'
                  : 'text-zinc-500 dark:text-zinc-400'
              }`}
            >
              免费注册
            </button>
          </div>
        </div>

        {/* Smart Merge Reassurance */}
        <div className="px-5 pt-3">
          <div className="flex items-start gap-2 rounded-xl bg-teal-50/75 px-3 py-2 text-[11px] leading-relaxed text-teal-900 dark:bg-teal-500/10 dark:text-teal-300">
            <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-teal-600 dark:text-teal-400" />
            <span>
              {localLedgerCount > 0
                ? `当前本机已有 ${localLedgerCount} 个账本，登录后会自动上传云端并与你其他设备的账本无损合并。`
                : '登录后将自动拉取你云端保存的全部账本，随时随地无缝继续推演。'}
            </span>
          </div>
        </div>

        {/* Form */}
        <form onSubmit={(e) => void handleSubmit(e)} className="sheet-scroll space-y-3 overflow-y-auto px-5 py-4 text-xs">
          {mode === 'register' && (
            <label className="block space-y-1">
              <span className="font-medium text-zinc-600 dark:text-zinc-400">昵称（选填）</span>
              <div className="relative">
                <User className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-zinc-400" />
                <input
                  type="text"
                  maxLength={48}
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  placeholder="例如：阿明"
                  className="w-full rounded-xl border border-zinc-200 bg-zinc-50/70 py-2.5 pr-3 pl-9 text-sm sm:text-xs focus:border-zinc-500 focus:bg-white focus:outline-none dark:border-zinc-800 dark:bg-zinc-900/70 dark:focus:bg-zinc-900"
                />
              </div>
            </label>
          )}

          <label className="block space-y-1">
            <span className="font-medium text-zinc-600 dark:text-zinc-400">电子邮箱</span>
            <div className="relative">
              <Mail className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-zinc-400" />
              <input
                type="email"
                required
                autoFocus={isDesktopFocus}
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="name@example.com"
                className="w-full rounded-xl border border-zinc-200 bg-zinc-50/70 py-2.5 pr-3 pl-9 text-sm sm:text-xs focus:border-zinc-500 focus:bg-white focus:outline-none dark:border-zinc-800 dark:bg-zinc-900/70 dark:focus:bg-zinc-900"
              />
            </div>
          </label>

          <label className="block space-y-1">
            <span className="font-medium text-zinc-600 dark:text-zinc-400">密码</span>
            <div className="relative">
              <Lock className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-zinc-400" />
              <input
                type={showPassword ? 'text' : 'password'}
                required
                minLength={8}
                autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="至少 8 位字符"
                className="w-full rounded-xl border border-zinc-200 bg-zinc-50/70 py-2.5 pr-9 pl-9 text-sm sm:text-xs focus:border-zinc-500 focus:bg-white focus:outline-none dark:border-zinc-800 dark:bg-zinc-900/70 dark:focus:bg-zinc-900"
              />
              <button
                type="button"
                onClick={() => setShowPassword((v) => !v)}
                className="absolute top-1/2 right-2.5 -translate-y-1/2 rounded p-1 text-zinc-400 hover:text-zinc-600 dark:hover:text-zinc-200"
              >
                {showPassword ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
              </button>
            </div>
          </label>

          {mode === 'register' && (
            <label className="block space-y-1">
              <span className="font-medium text-zinc-600 dark:text-zinc-400">确认密码</span>
              <div className="relative">
                <Lock className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-zinc-400" />
                <input
                  type={showPassword ? 'text' : 'password'}
                  required
                  minLength={8}
                  autoComplete="new-password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="请再次输入密码"
                  className="w-full rounded-xl border border-zinc-200 bg-zinc-50/70 py-2.5 pr-3 pl-9 text-sm sm:text-xs focus:border-zinc-500 focus:bg-white focus:outline-none dark:border-zinc-800 dark:bg-zinc-900/70 dark:focus:bg-zinc-900"
                />
              </div>
            </label>
          )}

          {mode === 'register' ? (
            <label className="flex cursor-pointer items-start gap-2 pt-1 text-[11px] leading-relaxed text-zinc-600 dark:text-zinc-400">
              <input
                type="checkbox"
                checked={acceptPolicies}
                onChange={(e) => setAcceptPolicies(e.target.checked)}
                className="mt-0.5 h-3.5 w-3.5 shrink-0 accent-teal-600"
              />
              <span>
                <span>我已阅读并同意</span>{' '}
                <button
                  type="button"
                  onClick={() => onOpenLegal('terms')}
                  className="font-semibold text-teal-700 underline underline-offset-2 hover:text-teal-800 dark:text-teal-400"
                >
                  《用户协议》
                </button>{' '}
                <span>和</span>{' '}
                <button
                  type="button"
                  onClick={() => onOpenLegal('privacy')}
                  className="font-semibold text-teal-700 underline underline-offset-2 hover:text-teal-800 dark:text-teal-400"
                >
                  《隐私政策》
                </button>
              </span>
            </label>
          ) : (
            <div className="pt-0.5 text-[11px] text-zinc-400">
              <span>登录即表示你已知悉并同意</span>{' '}
              <button
                type="button"
                onClick={() => onOpenLegal('terms')}
                className="text-zinc-600 underline underline-offset-2 hover:text-zinc-900 dark:text-zinc-300"
              >
                《用户协议》
              </button>{' '}
              <span>和</span>{' '}
              <button
                type="button"
                onClick={() => onOpenLegal('privacy')}
                className="text-zinc-600 underline underline-offset-2 hover:text-zinc-900 dark:text-zinc-300"
              >
                《隐私政策》
              </button>
            </div>
          )}

          {localError && (
            <div className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700 dark:border-rose-900/60 dark:bg-rose-950/50 dark:text-rose-300">
              {localError}
            </div>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="btn-press inline-flex min-h-[42px] w-full items-center justify-center gap-2 rounded-xl bg-zinc-900 px-4 py-2.5 text-sm font-semibold text-white hover:bg-zinc-800 disabled:opacity-60 sm:text-xs dark:bg-zinc-100 dark:text-zinc-900 dark:hover:bg-white"
          >
            {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
            <span>
              {submitting
                ? '正在验证并同步云端...'
                : mode === 'login'
                  ? '登录并合并云端账本'
                  : '注册并开启云存储'}
            </span>
          </button>
        </form>
      </div>
    </div>
  );
}
