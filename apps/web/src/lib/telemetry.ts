import { loadStoredSession } from './cloudSync.js';

export type ClientTelemetryEventType =
  | 'page_view'
  | 'ledger_created'
  | 'template_loaded'
  | 'quiz_completed'
  | 'poster_exported'
  | 'user_registered'
  | 'user_logged_in'
  | 'cloud_synced'
  | 'feedback_submitted';

export type ClientDeviceType = 'desktop' | 'mobile' | 'duo' | 'tablet';
export type FeedbackCategory = 'feature' | 'bug' | 'ux' | 'business' | 'other';

const VISITOR_KEY = 'yuliu_vid_v1';
const SESSION_KEY = 'yuliu_sid_v1';
const UTM_KEY = 'yuliu_utm_v1';

interface StoredUtm {
  utmSource: string;
  utmMedium: string;
  utmCampaign: string;
  referrer: string;
}

function randomId(prefix: string): string {
  try {
    if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
      return `${prefix}_${crypto.randomUUID().replace(/-/g, '').slice(0, 16)}`;
    }
  } catch {
    // ignore
  }
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 10)}`;
}

export function getVisitorId(): string {
  if (typeof window === 'undefined') return '';
  try {
    const existing = localStorage.getItem(VISITOR_KEY);
    if (existing && existing.length >= 6) return existing;
    const next = randomId('v');
    localStorage.setItem(VISITOR_KEY, next);
    return next;
  } catch {
    return randomId('v');
  }
}

export function getSessionId(): string {
  if (typeof window === 'undefined') return '';
  try {
    const existing = sessionStorage.getItem(SESSION_KEY);
    if (existing && existing.length >= 6) return existing;
    const next = randomId('s');
    sessionStorage.setItem(SESSION_KEY, next);
    return next;
  } catch {
    return randomId('s');
  }
}

export function detectDeviceType(): ClientDeviceType {
  if (typeof window === 'undefined') return 'desktop';
  const ds = document.documentElement.dataset;
  if (
    ds.duoWide === 'true' ||
    ds.posture === 'dual-horizontal' ||
    Boolean(window.matchMedia?.('(horizontal-viewport-segments: 2)').matches)
  ) {
    return 'duo';
  }
  const w = window.innerWidth;
  const coarse = Boolean(window.matchMedia?.('(pointer: coarse), (hover: none)').matches);
  if (w < 768) return 'mobile';
  if (coarse && w <= 1240) return 'tablet';
  return 'desktop';
}

export function getScreenSizeLabel(): string {
  if (typeof window === 'undefined') return '';
  return `${Math.round(window.innerWidth)}x${Math.round(window.innerHeight)}`;
}

function captureUtmContext(): StoredUtm {
  if (typeof window === 'undefined') {
    return { utmSource: '', utmMedium: '', utmCampaign: '', referrer: '' };
  }
  try {
    const params = new URLSearchParams(window.location.search);
    const utmSource = (params.get('utm_source') || params.get('ref') || params.get('from') || '')
      .trim()
      .slice(0, 80);
    const utmMedium = (params.get('utm_medium') || '').trim().slice(0, 80);
    const utmCampaign = (params.get('utm_campaign') || '').trim().slice(0, 120);
    const referrer = (document.referrer || '').trim().slice(0, 400);

    if (utmSource || utmMedium || utmCampaign) {
      const fresh: StoredUtm = { utmSource, utmMedium, utmCampaign, referrer };
      sessionStorage.setItem(UTM_KEY, JSON.stringify(fresh));
      return fresh;
    }

    const raw = sessionStorage.getItem(UTM_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<StoredUtm>;
      return {
        utmSource: parsed.utmSource || '',
        utmMedium: parsed.utmMedium || '',
        utmCampaign: parsed.utmCampaign || '',
        referrer: parsed.referrer || referrer,
      };
    }

    const init: StoredUtm = { utmSource: '', utmMedium: '', utmCampaign: '', referrer };
    sessionStorage.setItem(UTM_KEY, JSON.stringify(init));
    return init;
  } catch {
    return { utmSource: '', utmMedium: '', utmCampaign: '', referrer: '' };
  }
}

function isAdminPath(): boolean {
  if (typeof window === 'undefined') return false;
  const p = window.location.pathname || '/';
  return p === '/admin' || p.startsWith('/admin/');
}

let pageViewSent = false;

/** Fire-and-forget privacy-safe product telemetry (never blocks UI, never pollutes admin visits) */
export function trackEvent(
  eventType: ClientTelemetryEventType,
  meta?: Record<string, unknown>,
  lang?: string,
): void {
  if (typeof window === 'undefined' || isAdminPath()) return;
  try {
    const utm = captureUtmContext();
    const session = loadStoredSession();
    const resolvedLang = lang || document.documentElement.lang || 'zh-CN';
    const payload = {
      eventType,
      visitorId: getVisitorId(),
      sessionId: getSessionId(),
      path: `${window.location.pathname || '/'}${window.location.search ? '' : ''}`.slice(0, 200),
      referrer: utm.referrer,
      utmSource: utm.utmSource,
      utmMedium: utm.utmMedium,
      utmCampaign: utm.utmCampaign,
      deviceType: detectDeviceType(),
      lang: resolvedLang,
      screenSize: getScreenSizeLabel(),
      meta: meta ?? {},
    };

    const headers: Record<string, string> = { 'Content-Type': 'application/json' };
    if (session?.token) {
      headers.Authorization = `Bearer ${session.token}`;
    }

    void fetch('/api/telemetry/event', {
      method: 'POST',
      headers,
      body: JSON.stringify(payload),
      keepalive: true,
    }).catch(() => {
      // Completely silent offline/dev fallback
    });
  } catch {
    // Ignore
  }
}

export function trackInitialPageView(lang?: string): void {
  if (pageViewSent || isAdminPath()) return;
  pageViewSent = true;
  trackEvent('page_view', {}, lang);
}

export async function submitUserFeedback(input: {
  category: FeedbackCategory;
  rating: number | null;
  content: string;
  contact: string;
  lang: string;
}): Promise<{ id: string; createdAt: string }> {
  const session = loadStoredSession();
  const headers: Record<string, string> = { 'Content-Type': 'application/json' };
  if (session?.token) {
    headers.Authorization = `Bearer ${session.token}`;
  }

  const res = await fetch('/api/feedback', {
    method: 'POST',
    headers,
    body: JSON.stringify({
      category: input.category,
      rating: input.rating,
      content: input.content.trim(),
      contact: input.contact.trim(),
      visitorId: getVisitorId(),
      pageUrl: typeof window !== 'undefined' ? window.location.pathname + window.location.search : '/',
      lang: input.lang,
      deviceType: detectDeviceType(),
      screenSize: getScreenSizeLabel(),
      appVersion: 'web-2026.12',
    }),
  });

  const data = (await res.json().catch(() => ({}))) as {
    id?: string;
    createdAt?: string;
    error?: string;
    code?: string;
  };
  if (!res.ok) {
    const err = new Error(data.error || '提交失败，请稍后重试') as Error & { code?: string };
    err.code = data.code;
    throw err;
  }
  return {
    id: data.id || `fb-${Date.now().toString(36)}`,
    createdAt: data.createdAt || new Date().toISOString(),
  };
}
