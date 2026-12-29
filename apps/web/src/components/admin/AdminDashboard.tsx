import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Activity,
  ArrowLeft,
  BarChart3,
  Check,
  Copy,
  Download,
  Eye,
  EyeOff,
  Globe,
  Laptop,
  Link2,
  Loader2,
  Lock,
  LogOut,
  MessageSquare,
  Monitor,
  Moon,
  RefreshCw,
  Search,
  ShieldCheck,
  Smartphone,
  Star,
  Sun,
  Tablet,
  Trash2,
  TrendingUp,
  Users,
} from 'lucide-react';
import {
  Bar,
  CartesianGrid,
  ComposedChart,
  Line,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { fmtDateTime } from '../../lib/format.js';
import { LANGUAGE_OPTIONS, usePreferences, type LangMode } from '../../lib/preferences.js';
import { BrandMark } from '../common/BrandMark.js';
import { SegmentedTabs } from '../common/SegmentedTabs.js';
import { Select } from '../common/Select.js';

type FeedbackCategory = 'feature' | 'bug' | 'ux' | 'business' | 'other';
type FeedbackStatus = 'new' | 'in_progress' | 'resolved' | 'ignored';
type AdminTab = 'overview' | 'feedbacks' | 'audience';

interface AdminOverviewData {
  days: number;
  generatedAt: string;
  summary: {
    totalPv: number;
    totalUv: number;
    todayPv: number;
    todayUv: number;
    rangePv: number;
    rangeUv: number;
    rangeSessions: number;
    returningVisitors: number;
    totalUsers: number;
    rangeNewUsers: number;
    totalCloudLedgers: number;
    totalFeedbacks: number;
    pendingFeedbacks: number;
    avgRating: number | null;
  };
  dailySeries: Array<{
    date: string;
    pv: number;
    uv: number;
    newUsers: number;
    feedbacks: number;
  }>;
  channels: Array<{ source: string; pv: number; uv: number }>;
  campaigns: Array<{ label: string; pv: number; uv: number }>;
  funnel: Array<{ step: string; count: number; uniqueVisitors: number }>;
  devices: Array<{ key: string; pv: number; uv: number }>;
  osBreakdown: Array<{ key: string; pv: number; uv: number }>;
  browserBreakdown: Array<{ key: string; pv: number; uv: number }>;
  languages: Array<{ key: string; pv: number; uv: number }>;
  recentVisits: Array<{
    id: string;
    createdAt: string;
    channel: string;
    utmCampaign: string;
    path: string;
    deviceType: string;
    osName: string;
    browserName: string;
    lang: string;
    screenSize: string;
  }>;
  recentUsers: Array<{
    id: string;
    displayName: string;
    email: string;
    createdAt: string;
    lastLoginAt: string | null;
    cloudLedgerCount: number;
  }>;
}

interface FeedbackItem {
  id: string;
  category: FeedbackCategory;
  rating: number | null;
  content: string;
  contact: string;
  accountId: string | null;
  userEmail: string;
  visitorId: string;
  pageUrl: string;
  lang: string;
  deviceType: string;
  screenSize: string;
  userAgent: string;
  appVersion: string;
  status: FeedbackStatus;
  adminNote: string;
  createdAt: string;
  updatedAt: string;
}

interface FeedbackListResponse {
  items: FeedbackItem[];
  total: number;
  countsByStatus: Record<FeedbackStatus | 'all', number>;
}

const ADMIN_TOKEN_KEY = 'yuliu_admin_token_v1';

function loadAdminToken(): string | null {
  try {
    return sessionStorage.getItem(ADMIN_TOKEN_KEY) || localStorage.getItem(ADMIN_TOKEN_KEY);
  } catch {
    return null;
  }
}

function saveAdminToken(token: string | null, persist: boolean): void {
  try {
    sessionStorage.removeItem(ADMIN_TOKEN_KEY);
    localStorage.removeItem(ADMIN_TOKEN_KEY);
    if (token) {
      if (persist) localStorage.setItem(ADMIN_TOKEN_KEY, token);
      else sessionStorage.setItem(ADMIN_TOKEN_KEY, token);
    }
  } catch {
    // ignore
  }
}

const RANGE_OPTIONS = [
  { days: 1, label: '今日' },
  { days: 7, label: '近 7 天' },
  { days: 30, label: '近 30 天' },
  { days: 90, label: '近 90 天' },
  { days: 0, label: '全部' },
];

const CATEGORY_LABEL: Record<FeedbackCategory, string> = {
  feature: '功能建议',
  bug: '问题反馈',
  ux: '体验优化',
  business: '合作联系',
  other: '其他',
};

const CATEGORY_BADGE: Record<FeedbackCategory, string> = {
  feature: 'bg-teal-50 text-teal-800 dark:bg-teal-500/15 dark:text-teal-300',
  bug: 'bg-rose-50 text-rose-700 dark:bg-rose-500/15 dark:text-rose-300',
  ux: 'bg-violet-50 text-violet-800 dark:bg-violet-500/15 dark:text-violet-300',
  business: 'bg-amber-50 text-amber-800 dark:bg-amber-500/15 dark:text-amber-300',
  other: 'bg-zinc-100 text-zinc-700 dark:bg-zinc-800 dark:text-zinc-300',
};

const STATUS_LABEL: Record<FeedbackStatus, string> = {
  new: '待处理',
  in_progress: '处理中',
  resolved: '已解决',
  ignored: '已忽略',
};

const STATUS_BADGE: Record<FeedbackStatus, string> = {
  new: 'bg-amber-50 text-amber-800 ring-1 ring-amber-200 dark:bg-amber-500/15 dark:text-amber-300 dark:ring-amber-500/30',
  in_progress: 'bg-sky-50 text-sky-800 ring-1 ring-sky-200 dark:bg-sky-500/15 dark:text-sky-300 dark:ring-sky-500/30',
  resolved: 'bg-teal-50 text-teal-800 ring-1 ring-teal-200 dark:bg-teal-500/15 dark:text-teal-300 dark:ring-teal-500/30',
  ignored: 'bg-zinc-100 text-zinc-500 ring-1 ring-zinc-200 dark:bg-zinc-800 dark:text-zinc-400 dark:ring-zinc-700',
};

const FUNNEL_LABEL: Record<string, string> = {
  page_view: '页面访问',
  template_loaded: '载入示例 / 模板',
  ledger_created: '自建账本',
  quiz_completed: '完成命运签测评',
  poster_exported: '生成晒图海报',
  user_registered: '注册云同步账号',
  feedback_submitted: '提交意见反馈',
};

const DEVICE_LABEL: Record<string, string> = {
  desktop: '桌面端',
  mobile: '手机端',
  duo: '折叠屏 / Duo',
  tablet: '平板端',
};

const PROMO_PRESETS = [
  { id: 'wechat', label: '微信朋友圈 / 群' },
  { id: 'xiaohongshu', label: '小红书' },
  { id: 'bilibili', label: 'B站' },
  { id: 'zhihu', label: '知乎' },
  { id: 'v2ex', label: 'V2EX' },
  { id: 'douyin', label: '抖音' },
  { id: 'x', label: 'X / Twitter' },
];

export function AdminDashboard({ onBackToApp }: { onBackToApp: () => void }) {
  const { prefs, resolvedTheme, updatePrefs, tr } = usePreferences();
  const isDark = resolvedTheme === 'dark';

  const [token, setToken] = useState<string | null>(() => loadAdminToken());
  const [adminUser, setAdminUser] = useState<string | null>(null);
  const [checkingAuth, setCheckingAuth] = useState<boolean>(() => Boolean(loadAdminToken()));

  // Login state
  const [username, setUsername] = useState('kercylan');
  const [password, setPassword] = useState('');
  const [showPwd, setShowPwd] = useState(false);
  const [keepSignedIn, setKeepSignedIn] = useState(true);
  const [loginBusy, setLoginBusy] = useState(false);
  const [loginError, setLoginError] = useState<string | null>(null);

  // Dashboard state
  const [tab, setTab] = useState<AdminTab>('overview');
  const [days, setDays] = useState<number>(30);
  const [overview, setOverview] = useState<AdminOverviewData | null>(null);
  const [feedbackData, setFeedbackData] = useState<FeedbackListResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [dataError, setDataError] = useState<string | null>(null);

  // Feedback filters & editing
  const [fbStatusFilter, setFbStatusFilter] = useState<'all' | FeedbackStatus>('all');
  const [fbCatFilter, setFbCatFilter] = useState<'all' | FeedbackCategory>('all');
  const [fbSearch, setFbSearch] = useState('');
  const [noteDrafts, setNoteDrafts] = useState<Record<string, string>>({});
  const [savingId, setSavingId] = useState<string | null>(null);
  const [savedToast, setSavedToast] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  // Promotion UTM Link Builder
  const [utmSource, setUtmSource] = useState('xiaohongshu');
  const [utmCampaign, setUtmCampaign] = useState('launch');
  const [copiedPromo, setCopiedPromo] = useState(false);

  const authHeaders = useCallback(
    (tk: string) => ({
      Authorization: `Bearer ${tk}`,
      'Content-Type': 'application/json',
    }),
    [],
  );

  const handleUnauthorized = useCallback(() => {
    saveAdminToken(null, false);
    setToken(null);
    setAdminUser(null);
    setOverview(null);
    setFeedbackData(null);
  }, []);

  // Verify existing token on mount
  useEffect(() => {
    if (!token) {
      setCheckingAuth(false);
      return;
    }
    let cancelled = false;
    setCheckingAuth(true);
    fetch('/api/admin/me', { headers: { Authorization: `Bearer ${token}` } })
      .then(async (res) => {
        if (!res.ok) throw new Error('unauthorized');
        const data = (await res.json()) as { admin?: { username?: string } };
        if (!cancelled) {
          setAdminUser(data.admin?.username || 'admin');
        }
      })
      .catch(() => {
        if (!cancelled) handleUnauthorized();
      })
      .finally(() => {
        if (!cancelled) setCheckingAuth(false);
      });
    return () => {
      cancelled = true;
    };
  }, [token, handleUnauthorized]);

  const fetchDashboardData = useCallback(
    async (activeToken: string, activeDays: number) => {
      setLoading(true);
      setDataError(null);
      try {
        const params = new URLSearchParams();
        if (fbStatusFilter !== 'all') params.set('status', fbStatusFilter);
        if (fbCatFilter !== 'all') params.set('category', fbCatFilter);
        if (fbSearch.trim()) params.set('q', fbSearch.trim());
        params.set('limit', '100');

        const [ovRes, fbRes] = await Promise.all([
          fetch(`/api/admin/overview?days=${activeDays}`, {
            headers: { Authorization: `Bearer ${activeToken}` },
          }),
          fetch(`/api/admin/feedbacks?${params.toString()}`, {
            headers: { Authorization: `Bearer ${activeToken}` },
          }),
        ]);
        if (ovRes.status === 401 || fbRes.status === 401) {
          handleUnauthorized();
          return;
        }
        if (!ovRes.ok || !fbRes.ok) {
          throw new Error('加载后台数据失败');
        }
        const ovJson = (await ovRes.json()) as AdminOverviewData;
        const fbJson = (await fbRes.json()) as FeedbackListResponse;
        setOverview(ovJson);
        setFeedbackData(fbJson);
        setNoteDrafts((prev) => {
          const next = { ...prev };
          for (const item of fbJson.items) {
            if (next[item.id] === undefined) next[item.id] = item.adminNote;
          }
          return next;
        });
      } catch (err) {
        setDataError((err as Error).message || '加载失败');
      } finally {
        setLoading(false);
      }
    },
    [fbStatusFilter, fbCatFilter, fbSearch, handleUnauthorized],
  );

  useEffect(() => {
    if (token && adminUser) {
      void fetchDashboardData(token, days);
    }
  }, [token, adminUser, days, fetchDashboardData]);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoginBusy(true);
    setLoginError(null);
    try {
      const res = await fetch('/api/admin/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username: username.trim(), password }),
      });
      const data = (await res.json().catch(() => ({}))) as {
        token?: string;
        admin?: { username?: string };
        error?: string;
        code?: string;
      };
      if (!res.ok || !data.token) {
        if (data.code === 'RATE_LIMITED') {
          setLoginError(tr('登录尝试过于频繁，请稍后再试'));
        } else {
          setLoginError(tr('管理员账号或密码错误'));
        }
        return;
      }
      saveAdminToken(data.token, keepSignedIn);
      setToken(data.token);
      setAdminUser(data.admin?.username || username.trim());
      setPassword('');
    } catch {
      setLoginError(tr('无法连接服务器，请稍后重试'));
    } finally {
      setLoginBusy(false);
    }
  };

  const handleLogout = async () => {
    if (token) {
      await fetch('/api/admin/logout', {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
      }).catch(() => {});
    }
    handleUnauthorized();
  };

  const handleUpdateFeedback = async (
    id: string,
    patch: { status?: FeedbackStatus; adminNote?: string },
  ) => {
    if (!token) return;
    setSavingId(id);
    try {
      const res = await fetch(`/api/admin/feedbacks/${encodeURIComponent(id)}`, {
        method: 'PATCH',
        headers: authHeaders(token),
        body: JSON.stringify(patch),
      });
      if (res.status === 401) {
        handleUnauthorized();
        return;
      }
      if (!res.ok) throw new Error('更新失败');
      setSavedToast(tr('已保存反馈处理状态'));
      window.setTimeout(() => setSavedToast(null), 2000);
      await fetchDashboardData(token, days);
    } catch {
      setDataError(tr('保存失败，请重试'));
    } finally {
      setSavingId(null);
    }
  };

  const handleDeleteFeedback = async (id: string) => {
    if (!token) return;
    setSavingId(id);
    try {
      const res = await fetch(`/api/admin/feedbacks/${encodeURIComponent(id)}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.status === 401) {
        handleUnauthorized();
        return;
      }
      setConfirmDeleteId(null);
      await fetchDashboardData(token, days);
    } finally {
      setSavingId(null);
    }
  };

  const handleExportCsv = async () => {
    if (!token) return;
    const params = new URLSearchParams();
    if (fbStatusFilter !== 'all') params.set('status', fbStatusFilter);
    if (fbCatFilter !== 'all') params.set('category', fbCatFilter);
    if (fbSearch.trim()) params.set('q', fbSearch.trim());
    const res = await fetch(`/api/admin/feedbacks/export.csv?${params.toString()}`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    if (!res.ok) return;
    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `yuliu-feedbacks-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  const promoUrl = useMemo(() => {
    const origin =
      typeof window !== 'undefined' ? window.location.origin : 'https://yuliu.anywhere.ltd';
    const params = new URLSearchParams();
    if (utmSource.trim()) params.set('utm_source', utmSource.trim());
    if (utmCampaign.trim()) params.set('utm_campaign', utmCampaign.trim());
    const qs = params.toString();
    return qs ? `${origin}/?${qs}` : `${origin}/`;
  }, [utmSource, utmCampaign]);

  const copyPromoUrl = async () => {
    try {
      await navigator.clipboard.writeText(promoUrl);
      setCopiedPromo(true);
      window.setTimeout(() => setCopiedPromo(false), 1800);
    } catch {
      // ignore
    }
  };

  const toggleTheme = () => {
    updatePrefs({ theme: isDark ? 'light' : 'dark' });
  };

  // ==================== Checking Session ====================
  if (checkingAuth) {
    return (
      <div className="flex min-h-app-screen items-center justify-center bg-[var(--canvas)]">
        <div className="flex items-center gap-2 text-xs text-zinc-500">
          <Loader2 className="h-4 w-4 animate-spin text-teal-600" />
          <span>正在验证管理员会话...</span>
        </div>
      </div>
    );
  }

  // ==================== Admin Login View ====================
  if (!token || !adminUser) {
    return (
      <div className="flex min-h-app-screen flex-col bg-[var(--canvas)] px-4 py-6">
        <div className="mx-auto flex w-full max-w-md items-center justify-between gap-2">
          <button
            type="button"
            onClick={onBackToApp}
            className="btn-press inline-flex items-center gap-1.5 rounded-xl px-2.5 py-1.5 text-xs font-medium text-zinc-600 hover:bg-zinc-200/60 dark:text-zinc-300 dark:hover:bg-zinc-800"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>返回预流</span>
          </button>
          <div className="flex items-center gap-1.5">
            <Select
              size="sm"
              variant="subtle"
              align="right"
              className="w-[100px]"
              value={prefs.lang}
              onChange={(v) => updatePrefs({ lang: v as LangMode })}
              options={LANGUAGE_OPTIONS.map((l) => ({ value: l.id, label: l.native }))}
            />
            <button
              type="button"
              onClick={toggleTheme}
              aria-label="切换主题"
              className="btn-icon inline-flex h-8 w-8 items-center justify-center rounded-lg border border-zinc-200/80 bg-white text-zinc-600 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-300"
            >
              {isDark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </button>
          </div>
        </div>

        <div className="mx-auto my-auto w-full max-w-md py-8">
          <div className="surface-elevated rounded-3xl p-6 sm:p-7">
            <div className="flex items-center gap-3">
              <BrandMark size="md" />
              <div>
                <h1 className="text-lg font-bold tracking-tight text-zinc-900 dark:text-zinc-50">
                  预流 · 运营管理后台
                </h1>
                <p className="text-xs text-zinc-400">
                  访问量统计 · 推广渠道转化 · 用户反馈工单
                </p>
              </div>
            </div>

            <form onSubmit={handleLogin} className="mt-6 space-y-4 text-xs">
              <label className="block space-y-1.5">
                <span className="font-semibold text-zinc-700 dark:text-zinc-300">管理员账号</span>
                <input
                  type="text"
                  required
                  autoComplete="username"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder="请输入管理员账号"
                  className="h-11 w-full rounded-xl border border-zinc-200 bg-white px-3.5 text-sm text-zinc-900 focus:border-teal-500 focus:outline-none dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-100"
                />
              </label>

              <label className="block space-y-1.5">
                <span className="font-semibold text-zinc-700 dark:text-zinc-300">管理员密码</span>
                <div className="relative">
                  <input
                    type={showPwd ? 'text' : 'password'}
                    required
                    autoComplete="current-password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="请输入管理员密码"
                    className="h-11 w-full rounded-xl border border-zinc-200 bg-white pr-10 pl-3.5 text-sm text-zinc-900 focus:border-teal-500 focus:outline-none dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-100"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPwd((v) => !v)}
                    aria-label="显示或隐藏密码"
                    className="absolute top-1/2 right-2.5 -translate-y-1/2 rounded-lg p-1 text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-200"
                  >
                    {showPwd ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </label>

              <label className="flex cursor-pointer items-center gap-2 text-zinc-500 dark:text-zinc-400">
                <input
                  type="checkbox"
                  checked={keepSignedIn}
                  onChange={(e) => setKeepSignedIn(e.target.checked)}
                  className="h-4 w-4 rounded accent-teal-600"
                />
                <span>在本设备保持登录状态（7 天）</span>
              </label>

              {loginError && (
                <div className="rounded-xl bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-700 dark:bg-rose-500/15 dark:text-rose-300">
                  {loginError}
                </div>
              )}

              <button
                type="submit"
                disabled={loginBusy}
                className="btn-press inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-zinc-900 text-sm font-semibold text-white hover:bg-zinc-800 disabled:opacity-50 dark:bg-teal-500 dark:text-zinc-950 dark:hover:bg-teal-400"
              >
                {loginBusy ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Lock className="h-4 w-4" />
                )}
                <span>{loginBusy ? '正在登录...' : '登录管理后台'}</span>
              </button>
            </form>
          </div>
        </div>
      </div>
    );
  }

  // ==================== Authenticated Admin Workspace ====================
  const s = overview?.summary;
  const maxFunnelUv = Math.max(
    1,
    ...(overview?.funnel.map((f) => f.uniqueVisitors) ?? [1]),
  );
  const pvBarColor = isDark ? 'rgba(45,212,191,0.32)' : 'rgba(13,148,136,0.22)';
  const uvLineColor = isDark ? '#2DD4BF' : '#0F766E';
  const gridStroke = isDark ? 'rgba(255,255,255,0.07)' : 'rgba(24,24,27,0.06)';
  const axisColor = isDark ? '#71717A' : '#A1A1AA';

  return (
    <div className="min-h-app-screen bg-[var(--canvas)] pb-12">
      {/* Sticky Responsive Header */}
      <header className="safe-top safe-x sticky top-0 z-30 border-b border-zinc-200/80 bg-white/92 backdrop-blur-md dark:border-zinc-800 dark:bg-zinc-950/92">
        <div className="mx-auto flex max-w-[1440px] flex-wrap items-center justify-between gap-2 py-2.5 sm:px-4 lg:px-6">
          <div className="flex min-w-0 items-center gap-2.5">
            <BrandMark size="sm" />
            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <h1 className="truncate text-sm font-bold text-zinc-900 dark:text-zinc-50">
                  运营管理后台
                </h1>
                <span
                  data-no-i18n
                  className="rounded-md bg-teal-50 px-1.5 py-0.5 text-[10px] font-semibold text-teal-700 dark:bg-teal-500/15 dark:text-teal-300"
                >
                  {adminUser}
                </span>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => token && void fetchDashboardData(token, days)}
              disabled={loading}
              title="刷新数据"
              className="btn-icon inline-flex h-8 w-8 items-center justify-center rounded-lg border border-zinc-200/80 bg-white text-zinc-600 hover:bg-zinc-50 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-300"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin text-teal-500' : ''}`} />
            </button>
            <Select
              size="sm"
              variant="subtle"
              align="right"
              className="w-[96px]"
              value={prefs.lang}
              onChange={(v) => updatePrefs({ lang: v as LangMode })}
              options={LANGUAGE_OPTIONS.map((l) => ({ value: l.id, label: l.native }))}
            />
            <button
              type="button"
              onClick={toggleTheme}
              aria-label="切换主题"
              className="btn-icon inline-flex h-8 w-8 items-center justify-center rounded-lg border border-zinc-200/80 bg-white text-zinc-600 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-300"
            >
              {isDark ? <Sun className="h-3.5 w-3.5" /> : <Moon className="h-3.5 w-3.5" />}
            </button>
            <button
              type="button"
              onClick={onBackToApp}
              className="btn-press inline-flex h-8 items-center gap-1 rounded-lg border border-zinc-200/80 bg-white px-2.5 text-xs font-medium text-zinc-700 hover:bg-zinc-50 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-200"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">返回前台</span>
            </button>
            <button
              type="button"
              onClick={() => void handleLogout()}
              className="btn-press inline-flex h-8 items-center gap-1 rounded-lg bg-zinc-900 px-2.5 text-xs font-medium text-white hover:bg-zinc-800 dark:bg-zinc-100 dark:text-zinc-900"
            >
              <LogOut className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">退出</span>
            </button>
          </div>
        </div>
      </header>

      <main className="safe-x mx-auto max-w-[1440px] space-y-5 pt-4 sm:px-4 lg:px-6">
        {/* Sub-nav Tabs + Date Range Selector */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <SegmentedTabs
            variant="nav"
            value={tab}
            onChange={setTab}
            items={[
              {
                id: 'overview',
                label: '数据总览',
                icon: <BarChart3 className="h-3.5 w-3.5" />,
              },
              {
                id: 'feedbacks',
                label: '用户反馈',
                count: s?.pendingFeedbacks ?? feedbackData?.countsByStatus.new ?? 0,
                icon: <MessageSquare className="h-3.5 w-3.5" />,
              },
              {
                id: 'audience',
                label: '访客与用户',
                count: s?.totalUsers ?? 0,
                icon: <Users className="h-3.5 w-3.5" />,
              },
            ]}
          />

          <div className="flex flex-wrap items-center gap-1 rounded-xl bg-zinc-100/90 p-1 dark:bg-zinc-900">
            {RANGE_OPTIONS.map((opt) => (
              <button
                key={opt.days}
                type="button"
                onClick={() => setDays(opt.days)}
                className={`btn-press rounded-lg px-2.5 py-1 text-xs font-medium transition ${
                  days === opt.days
                    ? 'bg-white text-zinc-900 shadow-2xs dark:bg-zinc-800 dark:text-zinc-50'
                    : 'text-zinc-500 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-100'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        {dataError && (
          <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-2.5 text-xs font-medium text-rose-700 dark:border-rose-900 dark:bg-rose-950/50 dark:text-rose-300">
            {dataError}
          </div>
        )}

        {/* ==================== TAB 1: OVERVIEW ==================== */}
        {tab === 'overview' && (
          <div className="space-y-5">
            {/* 6 KPI Summary Cards */}
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6 tabular-nums">
              <div className="surface-card rounded-2xl p-4">
                <div className="flex items-center justify-between text-[11px] text-zinc-400">
                  <span>区间访问 (PV)</span>
                  <Activity className="h-3.5 w-3.5 text-teal-500" />
                </div>
                <div className="mt-1.5 text-2xl font-bold text-zinc-900 dark:text-zinc-50">
                  {(s?.rangePv ?? 0).toLocaleString()}
                </div>
                <div className="mt-1 text-[11px] text-zinc-400">
                  {`今日 +${s?.todayPv ?? 0} · 累计 ${s?.totalPv ?? 0}`}
                </div>
              </div>

              <div className="surface-card rounded-2xl p-4">
                <div className="flex items-center justify-between text-[11px] text-zinc-400">
                  <span>独立访客 (UV)</span>
                  <Users className="h-3.5 w-3.5 text-sky-500" />
                </div>
                <div className="mt-1.5 text-2xl font-bold text-zinc-900 dark:text-zinc-50">
                  {(s?.rangeUv ?? 0).toLocaleString()}
                </div>
                <div className="mt-1 text-[11px] text-zinc-400">
                  {`今日 +${s?.todayUv ?? 0} · 回访 ${s?.returningVisitors ?? 0}`}
                </div>
              </div>

              <div className="surface-card rounded-2xl p-4">
                <div className="flex items-center justify-between text-[11px] text-zinc-400">
                  <span>访问会话</span>
                  <TrendingUp className="h-3.5 w-3.5 text-violet-500" />
                </div>
                <div className="mt-1.5 text-2xl font-bold text-zinc-900 dark:text-zinc-50">
                  {(s?.rangeSessions ?? 0).toLocaleString()}
                </div>
                <div className="mt-1 text-[11px] text-zinc-400">
                  {`累计访客 ${(s?.totalUv ?? 0).toLocaleString()}`}
                </div>
              </div>

              <div className="surface-card rounded-2xl p-4">
                <div className="flex items-center justify-between text-[11px] text-zinc-400">
                  <span>注册账号</span>
                  <ShieldCheck className="h-3.5 w-3.5 text-teal-500" />
                </div>
                <div className="mt-1.5 text-2xl font-bold text-zinc-900 dark:text-zinc-50">
                  {(s?.totalUsers ?? 0).toLocaleString()}
                </div>
                <div className="mt-1 text-[11px] text-zinc-400">
                  {`区间新增 +${s?.rangeNewUsers ?? 0} · 云账本 ${s?.totalCloudLedgers ?? 0}`}
                </div>
              </div>

              <button
                type="button"
                onClick={() => setTab('feedbacks')}
                className={`surface-card rounded-2xl p-4 text-left transition hover:ring-1 hover:ring-teal-500/40 ${
                  (s?.pendingFeedbacks ?? 0) > 0
                    ? 'ring-1 ring-amber-400/50 dark:ring-amber-500/40'
                    : ''
                }`}
              >
                <div className="flex items-center justify-between text-[11px] text-zinc-400">
                  <span>待处理反馈</span>
                  <MessageSquare className="h-3.5 w-3.5 text-amber-500" />
                </div>
                <div
                  className={`mt-1.5 text-2xl font-bold ${
                    (s?.pendingFeedbacks ?? 0) > 0
                      ? 'text-amber-600 dark:text-amber-400'
                      : 'text-zinc-900 dark:text-zinc-50'
                  }`}
                >
                  {s?.pendingFeedbacks ?? 0}
                </div>
                <div className="mt-1 text-[11px] text-zinc-400">
                  {`累计反馈 ${s?.totalFeedbacks ?? 0} 条`}
                </div>
              </button>

              <div className="surface-card rounded-2xl p-4">
                <div className="flex items-center justify-between text-[11px] text-zinc-400">
                  <span>平均满意度</span>
                  <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
                </div>
                <div className="mt-1.5 text-2xl font-bold text-zinc-900 dark:text-zinc-50">
                  {s?.avgRating !== null && s?.avgRating !== undefined
                    ? s.avgRating.toFixed(1)
                    : '--'}
                </div>
                <div className="mt-1 text-[11px] text-zinc-400">满分 5.0 分</div>
              </div>
            </div>

            {/* Daily PV / UV Trend Chart */}
            <section className="surface-card rounded-2xl p-4 sm:p-5">
              <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="text-sm font-bold text-zinc-900 dark:text-zinc-100">
                    每日访问量趋势（PV / UV）
                  </h2>
                  <p className="text-[11px] text-zinc-400">
                    柱状为页面访问量 PV，曲线为独立访客数 UV（按北京时间自然日统计）
                  </p>
                </div>
                <div className="flex items-center gap-3 text-[11px] text-zinc-500">
                  <span className="inline-flex items-center gap-1">
                    <span className="h-2.5 w-2.5 rounded-xs bg-teal-500/35" />
                    <span>PV</span>
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <span className="h-0.5 w-3 bg-teal-500" />
                    <span>UV</span>
                  </span>
                </div>
              </div>

              <div className="h-[240px] w-full sm:h-[280px]">
                <ResponsiveContainer width="100%" height="100%">
                  <ComposedChart
                    data={overview?.dailySeries ?? []}
                    margin={{ top: 10, right: 12, left: -16, bottom: 0 }}
                  >
                    <CartesianGrid strokeDasharray="3 3" stroke={gridStroke} vertical={false} />
                    <XAxis
                      dataKey="date"
                      tickFormatter={(v: string) => v.slice(5)}
                      tick={{ fontSize: 10, fill: axisColor }}
                      tickLine={false}
                      axisLine={{ stroke: gridStroke }}
                      minTickGap={20}
                    />
                    <YAxis
                      allowDecimals={false}
                      tick={{ fontSize: 10, fill: axisColor }}
                      tickLine={false}
                      axisLine={false}
                    />
                    <Tooltip
                      content={({ active, payload }) => {
                        if (!active || !payload?.length) return null;
                        const row = payload[0].payload as AdminOverviewData['dailySeries'][number];
                        return (
                          <div className="surface-elevated rounded-xl p-2.5 text-xs tabular-nums">
                            <div className="font-semibold text-zinc-900 dark:text-zinc-100">
                              {row.date}
                            </div>
                            <div className="mt-1 space-y-0.5 text-[11px]">
                              <div className="flex justify-between gap-4">
                                <span className="text-zinc-400">访问量 PV</span>
                                <span className="font-bold text-zinc-900 dark:text-zinc-50">
                                  {row.pv}
                                </span>
                              </div>
                              <div className="flex justify-between gap-4">
                                <span className="text-zinc-400">独立访客 UV</span>
                                <span className="font-bold text-teal-600 dark:text-teal-400">
                                  {row.uv}
                                </span>
                              </div>
                              <div className="flex justify-between gap-4">
                                <span className="text-zinc-400">新增注册</span>
                                <span className="font-semibold text-sky-600 dark:text-sky-400">
                                  {row.newUsers}
                                </span>
                              </div>
                              <div className="flex justify-between gap-4">
                                <span className="text-zinc-400">新增反馈</span>
                                <span className="font-semibold text-amber-600 dark:text-amber-400">
                                  {row.feedbacks}
                                </span>
                              </div>
                            </div>
                          </div>
                        );
                      }}
                    />
                    <Bar
                      dataKey="pv"
                      fill={pvBarColor}
                      radius={[4, 4, 0, 0]}
                      maxBarSize={24}
                      isAnimationActive={false}
                    />
                    <Line
                      type="monotone"
                      dataKey="uv"
                      stroke={uvLineColor}
                      strokeWidth={2.2}
                      dot={{ r: 2.5, fill: uvLineColor }}
                      activeDot={{ r: 4.5 }}
                      isAnimationActive={false}
                    />
                  </ComposedChart>
                </ResponsiveContainer>
              </div>
            </section>

            {/* Channels + Conversion Funnel */}
            <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
              {/* Promotion Channels & UTM Link Generator */}
              <section className="surface-card space-y-4 rounded-2xl p-4 sm:p-5">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Globe className="h-4 w-4 text-teal-600 dark:text-teal-400" />
                    <h2 className="text-sm font-bold text-zinc-900 dark:text-zinc-100">
                      推广渠道来源
                    </h2>
                  </div>
                  <span className="text-[11px] text-zinc-400">自动识别 UTM 与来源域名</span>
                </div>

                {!overview?.channels.length ? (
                  <div className="py-6 text-center text-xs text-zinc-400">暂无访问来源记录</div>
                ) : (
                  <div className="space-y-2.5 text-xs tabular-nums">
                    {overview.channels.map((ch) => {
                      const pct = Math.round(
                        (ch.uv / Math.max(1, overview.summary.rangeUv)) * 100,
                      );
                      return (
                        <div key={ch.source} className="space-y-1">
                          <div className="flex items-center justify-between gap-2">
                            <span
                              data-no-i18n={ch.source !== 'direct' ? 'true' : undefined}
                              className="truncate font-medium text-zinc-800 dark:text-zinc-200"
                            >
                              {ch.source === 'direct' ? '直接访问' : ch.source}
                            </span>
                            <span className="shrink-0 text-[11px] text-zinc-500 dark:text-zinc-400">
                              {`UV ${ch.uv} · PV ${ch.pv} (${pct}%)`}
                            </span>
                          </div>
                          <div className="h-1.5 overflow-hidden rounded-full bg-zinc-100 dark:bg-zinc-800">
                            <div
                              className="h-full rounded-full bg-teal-500"
                              style={{ width: `${Math.max(4, pct)}%` }}
                            />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}

                {/* Quick Promo UTM Link Builder */}
                <div className="space-y-2.5 rounded-xl border border-zinc-200/75 bg-zinc-50/75 p-3.5 dark:border-zinc-800 dark:bg-zinc-900/60">
                  <div className="flex items-center gap-1.5 text-xs font-semibold text-zinc-800 dark:text-zinc-200">
                    <Link2 className="h-3.5 w-3.5 text-teal-600 dark:text-teal-400" />
                    <span>快速生成推广追踪链接</span>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {PROMO_PRESETS.map((p) => (
                      <button
                        key={p.id}
                        type="button"
                        onClick={() => setUtmSource(p.id)}
                        className={`btn-press rounded-lg px-2 py-1 text-[11px] font-medium ${
                          utmSource === p.id
                            ? 'bg-zinc-900 text-white dark:bg-teal-500 dark:text-zinc-950'
                            : 'bg-white text-zinc-600 ring-1 ring-zinc-200 dark:bg-zinc-800 dark:text-zinc-300 dark:ring-zinc-700'
                        }`}
                      >
                        {p.label}
                      </button>
                    ))}
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <input
                      type="text"
                      value={utmSource}
                      onChange={(e) => setUtmSource(e.target.value)}
                      placeholder="渠道标识 (utm_source)"
                      className="h-8 rounded-lg border border-zinc-200 bg-white px-2.5 text-xs dark:border-zinc-700 dark:bg-zinc-950"
                    />
                    <input
                      type="text"
                      value={utmCampaign}
                      onChange={(e) => setUtmCampaign(e.target.value)}
                      placeholder="活动批次 (utm_campaign)"
                      className="h-8 rounded-lg border border-zinc-200 bg-white px-2.5 text-xs dark:border-zinc-700 dark:bg-zinc-950"
                    />
                  </div>
                  <div className="flex items-center gap-2">
                    <code
                      data-no-i18n
                      className="min-w-0 flex-1 truncate rounded-lg bg-white px-2.5 py-1.5 font-mono text-[11px] text-zinc-600 ring-1 ring-zinc-200/80 dark:bg-zinc-950 dark:text-zinc-300 dark:ring-zinc-800"
                    >
                      {promoUrl}
                    </code>
                    <button
                      type="button"
                      onClick={() => void copyPromoUrl()}
                      className="btn-press inline-flex h-8 shrink-0 items-center gap-1 rounded-lg bg-teal-600 px-3 text-xs font-semibold text-white hover:bg-teal-700"
                    >
                      {copiedPromo ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                      <span>{copiedPromo ? '已复制' : '复制'}</span>
                    </button>
                  </div>
                </div>
              </section>

              {/* Product Conversion Funnel */}
              <section className="surface-card space-y-4 rounded-2xl p-4 sm:p-5">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <TrendingUp className="h-4 w-4 text-violet-500" />
                    <h2 className="text-sm font-bold text-zinc-900 dark:text-zinc-100">
                      关键行为转化漏斗
                    </h2>
                  </div>
                  <span className="text-[11px] text-zinc-400">按区间独立访客去重统计</span>
                </div>

                <div className="space-y-3 text-xs tabular-nums">
                  {(overview?.funnel ?? []).map((item) => {
                    const pct = Math.round((item.uniqueVisitors / maxFunnelUv) * 100);
                    return (
                      <div key={item.step} className="space-y-1">
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-medium text-zinc-800 dark:text-zinc-200">
                            {FUNNEL_LABEL[item.step] ?? item.step}
                          </span>
                          <span className="text-[11px] text-zinc-500 dark:text-zinc-400">
                            {`${item.uniqueVisitors} 人 · ${item.count} 次 (${pct}%)`}
                          </span>
                        </div>
                        <div className="h-2 overflow-hidden rounded-full bg-zinc-100 dark:bg-zinc-800">
                          <div
                            className="h-full rounded-full bg-gradient-to-r from-teal-500 to-violet-500"
                            style={{ width: `${item.uniqueVisitors > 0 ? Math.max(4, pct) : 0}%` }}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              </section>
            </div>

            {/* 4-Column Device / OS / Browser / Language Breakdown */}
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
              {[
                {
                  title: '设备形态',
                  icon: Smartphone,
                  list: (overview?.devices ?? []).map((d) => ({
                    ...d,
                    label: DEVICE_LABEL[d.key] ?? d.key,
                    noI18n: false,
                  })),
                },
                {
                  title: '操作系统',
                  icon: Laptop,
                  list: (overview?.osBreakdown ?? []).map((d) => ({
                    ...d,
                    label: d.key,
                    noI18n: true,
                  })),
                },
                {
                  title: '浏览器 / 客户端',
                  icon: Monitor,
                  list: (overview?.browserBreakdown ?? []).map((d) => ({
                    ...d,
                    label: d.key,
                    noI18n: true,
                  })),
                },
                {
                  title: '界面语言',
                  icon: Tablet,
                  list: (overview?.languages ?? []).map((d) => ({
                    ...d,
                    label: d.key,
                    noI18n: true,
                  })),
                },
              ].map((card) => {
                const Icon = card.icon;
                const total = Math.max(1, card.list.reduce((acc, x) => acc + x.uv, 0));
                return (
                  <section key={card.title} className="surface-card space-y-3 rounded-2xl p-4">
                    <div className="flex items-center gap-1.5 text-xs font-bold text-zinc-900 dark:text-zinc-100">
                      <Icon className="h-3.5 w-3.5 text-teal-600 dark:text-teal-400" />
                      <span>{card.title}</span>
                    </div>
                    {card.list.length === 0 ? (
                      <div className="py-4 text-center text-xs text-zinc-400">暂无数据</div>
                    ) : (
                      <div className="space-y-2 text-xs tabular-nums">
                        {card.list.map((row) => {
                          const pct = Math.round((row.uv / total) * 100);
                          return (
                            <div key={row.key} className="flex items-center justify-between gap-2">
                              <span
                                data-no-i18n={row.noI18n ? 'true' : undefined}
                                className="truncate text-zinc-700 dark:text-zinc-300"
                              >
                                {row.label}
                              </span>
                              <span className="shrink-0 text-[11px] text-zinc-400">
                                {`${row.uv} UV (${pct}%)`}
                              </span>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </section>
                );
              })}
            </div>
          </div>
        )}

        {/* ==================== TAB 2: FEEDBACK INBOX ==================== */}
        {tab === 'feedbacks' && (
          <div className="space-y-4">
            {/* Filter Toolbar */}
            <div className="surface-card flex flex-wrap items-center justify-between gap-3 rounded-2xl p-3.5">
              <div className="flex flex-wrap items-center gap-1.5">
                {(['all', 'new', 'in_progress', 'resolved', 'ignored'] as const).map((st) => {
                  const active = fbStatusFilter === st;
                  const count = feedbackData?.countsByStatus[st] ?? 0;
                  return (
                    <button
                      key={st}
                      type="button"
                      onClick={() => setFbStatusFilter(st)}
                      className={`btn-press inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-medium ${
                        active
                          ? 'bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-900'
                          : 'bg-zinc-100 text-zinc-600 hover:bg-zinc-200/80 dark:bg-zinc-800 dark:text-zinc-300'
                      }`}
                    >
                      <span>{st === 'all' ? '全部' : STATUS_LABEL[st]}</span>
                      <span className="text-[10px] opacity-75 tabular-nums">{count}</span>
                    </button>
                  );
                })}
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <Select
                  size="sm"
                  variant="bordered"
                  className="w-[120px]"
                  value={fbCatFilter}
                  onChange={(v) => setFbCatFilter(v as 'all' | FeedbackCategory)}
                  options={[
                    { value: 'all', label: '全部类型' },
                    { value: 'feature', label: '功能建议' },
                    { value: 'bug', label: '问题反馈' },
                    { value: 'ux', label: '体验优化' },
                    { value: 'business', label: '合作联系' },
                    { value: 'other', label: '其他' },
                  ]}
                />
                <div className="relative">
                  <Search className="pointer-events-none absolute top-1/2 left-2.5 h-3.5 w-3.5 -translate-y-1/2 text-zinc-400" />
                  <input
                    type="search"
                    value={fbSearch}
                    onChange={(e) => setFbSearch(e.target.value)}
                    placeholder="搜索反馈内容或联系方式"
                    className="h-8 w-[190px] rounded-lg border border-zinc-200 bg-white pr-2.5 pl-8 text-xs focus:border-teal-500 focus:outline-none dark:border-zinc-700 dark:bg-zinc-950"
                  />
                </div>
                <button
                  type="button"
                  onClick={() => void handleExportCsv()}
                  className="btn-press inline-flex h-8 items-center gap-1 rounded-lg border border-zinc-200 bg-white px-2.5 text-xs font-medium text-zinc-700 hover:bg-zinc-50 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-200"
                >
                  <Download className="h-3.5 w-3.5" />
                  <span>导出 CSV</span>
                </button>
              </div>
            </div>

            {savedToast && (
              <div className="rounded-xl bg-teal-50 px-3.5 py-2 text-xs font-semibold text-teal-800 dark:bg-teal-500/15 dark:text-teal-300">
                {savedToast}
              </div>
            )}

            {/* Ticket Cards */}
            {!feedbackData?.items.length ? (
              <div className="surface-card rounded-2xl py-14 text-center text-xs text-zinc-400">
                当前筛选条件下暂无用户反馈
              </div>
            ) : (
              <div className="space-y-3">
                {feedbackData.items.map((item) => {
                  const busy = savingId === item.id;
                  const noteVal = noteDrafts[item.id] ?? item.adminNote;
                  return (
                    <article
                      key={item.id}
                      className="surface-card space-y-3 rounded-2xl p-4 sm:p-5"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span
                            className={`rounded-md px-2 py-0.5 text-[11px] font-semibold ${CATEGORY_BADGE[item.category]}`}
                          >
                            {CATEGORY_LABEL[item.category]}
                          </span>
                          <span
                            className={`rounded-md px-2 py-0.5 text-[11px] font-semibold ${STATUS_BADGE[item.status]}`}
                          >
                            {STATUS_LABEL[item.status]}
                          </span>
                          {item.rating !== null && (
                            <span className="inline-flex items-center gap-0.5 rounded-md bg-amber-50 px-1.5 py-0.5 text-[11px] font-semibold text-amber-700 tabular-nums dark:bg-amber-500/15 dark:text-amber-300">
                              <Star className="h-3 w-3 fill-amber-400 text-amber-400" />
                              <span>{item.rating}</span>
                            </span>
                          )}
                          <span data-no-i18n className="font-mono text-[11px] text-zinc-400">
                            #{item.id}
                          </span>
                        </div>
                        <span className="text-[11px] text-zinc-400 tabular-nums">
                          {fmtDateTime(item.createdAt)}
                        </span>
                      </div>

                      <p
                        data-no-i18n
                        className="whitespace-pre-wrap break-words rounded-xl bg-zinc-50/85 p-3 text-sm leading-relaxed text-zinc-900 dark:bg-zinc-900/70 dark:text-zinc-100"
                      >
                        {item.content}
                      </p>

                      {/* Context Chips */}
                      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-zinc-500 dark:text-zinc-400">
                        {item.contact && (
                          <span>
                            联系方式：
                            <strong data-no-i18n className="text-zinc-800 dark:text-zinc-200">
                              {item.contact}
                            </strong>
                          </span>
                        )}
                        {item.userEmail && (
                          <span>
                            登录账号：
                            <strong data-no-i18n className="text-zinc-800 dark:text-zinc-200">
                              {item.userEmail}
                            </strong>
                          </span>
                        )}
                        <span>
                          {DEVICE_LABEL[item.deviceType] ?? item.deviceType}
                          {item.screenSize ? ` (${item.screenSize})` : ''}
                        </span>
                        <span data-no-i18n>{item.lang}</span>
                        {item.pageUrl && (
                          <span data-no-i18n className="max-w-[240px] truncate font-mono">
                            {item.pageUrl}
                          </span>
                        )}
                      </div>

                      {/* Triage Controls */}
                      <div className="flex flex-wrap items-center justify-between gap-2.5 border-t border-zinc-100 pt-3 dark:border-zinc-800">
                        <div className="flex flex-wrap items-center gap-1">
                          {(['new', 'in_progress', 'resolved', 'ignored'] as const).map((st) => (
                            <button
                              key={st}
                              type="button"
                              disabled={busy || item.status === st}
                              onClick={() => void handleUpdateFeedback(item.id, { status: st })}
                              className={`btn-press rounded-lg px-2 py-1 text-[11px] font-medium transition ${
                                item.status === st
                                  ? 'bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-900'
                                  : 'bg-zinc-100 text-zinc-600 hover:bg-zinc-200/80 dark:bg-zinc-800 dark:text-zinc-300'
                              }`}
                            >
                              {STATUS_LABEL[st]}
                            </button>
                          ))}
                        </div>

                        <div className="flex min-w-0 flex-1 items-center gap-1.5 sm:max-w-md">
                          <input
                            type="text"
                            value={noteVal}
                            onChange={(e) =>
                              setNoteDrafts((prev) => ({ ...prev, [item.id]: e.target.value }))
                            }
                            placeholder="填写处理备注..."
                            className="h-8 min-w-0 flex-1 rounded-lg border border-zinc-200 bg-white px-2.5 text-xs focus:border-teal-500 focus:outline-none dark:border-zinc-700 dark:bg-zinc-950"
                          />
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() =>
                              void handleUpdateFeedback(item.id, { adminNote: noteVal })
                            }
                            className="btn-press h-8 shrink-0 rounded-lg bg-teal-600 px-3 text-xs font-semibold text-white hover:bg-teal-700 disabled:opacity-50"
                          >
                            保存备注
                          </button>
                          {confirmDeleteId === item.id ? (
                            <button
                              type="button"
                              disabled={busy}
                              onClick={() => void handleDeleteFeedback(item.id)}
                              className="btn-press h-8 shrink-0 rounded-lg bg-rose-600 px-2.5 text-xs font-semibold text-white"
                            >
                              确认删
                            </button>
                          ) : (
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteId(item.id)}
                              title="删除"
                              className="btn-icon inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-zinc-400 hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-500/15"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          )}
                        </div>
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* ==================== TAB 3: RECENT VISITS & USERS ==================== */}
        {tab === 'audience' && (
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            {/* Recent Visits */}
            <section className="surface-card space-y-3 rounded-2xl p-4 sm:p-5">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-bold text-zinc-900 dark:text-zinc-100">
                  最近访问流水（最新 30 条）
                </h2>
                <span className="text-[11px] text-zinc-400">不含后台自身访问</span>
              </div>
              {!overview?.recentVisits.length ? (
                <div className="py-8 text-center text-xs text-zinc-400">暂无访问记录</div>
              ) : (
                <div className="max-h-[480px] divide-y divide-zinc-100 overflow-y-auto dark:divide-zinc-800/80">
                  {overview.recentVisits.map((v) => (
                    <div
                      key={v.id}
                      className="flex flex-wrap items-center justify-between gap-2 py-2.5 text-xs"
                    >
                      <div className="min-w-0 space-y-0.5">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span
                            data-no-i18n={v.channel !== 'direct' ? 'true' : undefined}
                            className="rounded bg-teal-50 px-1.5 py-0.5 text-[10px] font-semibold text-teal-800 dark:bg-teal-500/15 dark:text-teal-300"
                          >
                            {v.channel === 'direct' ? '直接访问' : v.channel}
                          </span>
                          {v.utmCampaign && (
                            <span
                              data-no-i18n
                              className="rounded bg-violet-50 px-1.5 py-0.5 text-[10px] text-violet-700 dark:bg-violet-500/15 dark:text-violet-300"
                            >
                              {v.utmCampaign}
                            </span>
                          )}
                          <span className="text-[11px] text-zinc-600 dark:text-zinc-300">
                            {DEVICE_LABEL[v.deviceType] ?? v.deviceType}
                          </span>
                          <span data-no-i18n className="text-[11px] text-zinc-400">
                            {`${v.osName} · ${v.browserName}`}
                          </span>
                        </div>
                        <div className="flex items-center gap-2 text-[10px] text-zinc-400">
                          <span data-no-i18n>{v.lang}</span>
                          {v.screenSize && <span data-no-i18n>{v.screenSize}</span>}
                          <span data-no-i18n className="truncate font-mono">
                            {v.path}
                          </span>
                        </div>
                      </div>
                      <span className="shrink-0 text-[10px] text-zinc-400 tabular-nums">
                        {fmtDateTime(v.createdAt)}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </section>

            {/* Registered Accounts */}
            <section className="surface-card space-y-3 rounded-2xl p-4 sm:p-5">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-bold text-zinc-900 dark:text-zinc-100">
                  注册用户列表（最新 25 位）
                </h2>
                <span className="text-[11px] text-zinc-400 tabular-nums">
                  {`共 ${overview?.summary.totalUsers ?? 0} 位`}
                </span>
              </div>
              {!overview?.recentUsers.length ? (
                <div className="py-8 text-center text-xs text-zinc-400">暂无注册用户</div>
              ) : (
                <div className="max-h-[480px] divide-y divide-zinc-100 overflow-y-auto dark:divide-zinc-800/80">
                  {overview.recentUsers.map((u) => (
                    <div
                      key={u.id}
                      className="flex items-center justify-between gap-3 py-2.5 text-xs"
                    >
                      <div className="min-w-0">
                        <div
                          data-no-i18n
                          className="truncate font-semibold text-zinc-900 dark:text-zinc-100"
                        >
                          {u.displayName}
                        </div>
                        <div data-no-i18n className="truncate text-[11px] text-zinc-400">
                          {u.email}
                        </div>
                      </div>
                      <div className="shrink-0 text-right tabular-nums">
                        <div className="text-[11px] font-semibold text-teal-700 dark:text-teal-400">
                          {`${u.cloudLedgerCount} 个云账本`}
                        </div>
                        <div className="text-[10px] text-zinc-400">
                          {fmtDateTime(u.createdAt)}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </section>
          </div>
        )}
      </main>
    </div>
  );
}
