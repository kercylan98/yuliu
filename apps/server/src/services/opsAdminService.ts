import crypto from 'node:crypto';
import type { DbAdapter } from '../db/adapter.js';
import { AuthHttpError, verifyPassword } from './authCloudService.js';

export type TelemetryEventType =
  | 'page_view'
  | 'ledger_created'
  | 'template_loaded'
  | 'quiz_completed'
  | 'poster_exported'
  | 'user_registered'
  | 'user_logged_in'
  | 'cloud_synced'
  | 'feedback_submitted';

export type FeedbackCategory = 'feature' | 'bug' | 'ux' | 'business' | 'other';
export type FeedbackStatus = 'new' | 'in_progress' | 'resolved' | 'ignored';
export type DeviceType = 'desktop' | 'mobile' | 'duo' | 'tablet';

const ADMIN_SESSION_TTL_MS = 7 * 24 * 60 * 60 * 1000; // 7 days
const DEFAULT_ADMIN_USERNAME = 'kercylan';
// Precomputed salted scrypt hash (no plaintext password stored in source code)
const DEFAULT_ADMIN_PASSWORD_HASH =
  'scrypt$0af1453c14a3abcf4ba89c93b784a821$b2c08691c1c27a20f9a4ea20742afbac787ccd959cf89b2a4048a4eef964e69a16d0e9bd582b90f763161b5ab677fba66be51019d2948ebadbdadfa4e41de030';

export interface FeedbackItemPublic {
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

export interface AdminOverviewPayload {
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
  funnel: Array<{ step: TelemetryEventType; count: number; uniqueVisitors: number }>;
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

function sha256Hex(input: string): string {
  return crypto.createHash('sha256').update(input).digest('hex');
}

function toIsoStr(v: unknown): string {
  if (v instanceof Date) return v.toISOString();
  return String(v ?? '');
}

function toIsoStrOrNull(v: unknown): string | null {
  if (v === null || v === undefined || v === '') return null;
  return toIsoStr(v);
}

function toDateKeyUtc8(iso: string): string {
  const ms = Date.parse(iso);
  if (!Number.isFinite(ms)) return iso.slice(0, 10);
  // Shift to Asia/Shanghai (UTC+8) so China-based operators see local-day PV/UV buckets cleanly
  const shifted = new Date(ms + 8 * 3600 * 1000);
  return shifted.toISOString().slice(0, 10);
}

function getTodayKeyUtc8(): string {
  return toDateKeyUtc8(new Date().toISOString());
}

function isLikelyBot(ua: string): boolean {
  if (!ua) return false;
  return /bot|crawler|spider|slurp|bingpreview|lighthouse|pingdom|uptime|statuscake|curl\/|wget\/|python-requests|go-http-client|headlesschrome/i.test(
    ua,
  );
}

export function parseUserAgent(ua: string): { osName: string; browserName: string } {
  const s = ua || '';
  let osName = 'Other';
  if (/iphone|ipad|ipod/i.test(s)) osName = 'iOS';
  else if (/android/i.test(s)) osName = 'Android';
  else if (/harmonyos|openharmony/i.test(s)) osName = 'HarmonyOS';
  else if (/windows/i.test(s)) osName = 'Windows';
  else if (/mac os x|macintosh/i.test(s)) osName = 'macOS';
  else if (/linux/i.test(s)) osName = 'Linux';

  let browserName = 'Other';
  if (/micromessenger/i.test(s)) browserName = 'WeChat';
  else if (/qq\/|mqqbrowser/i.test(s)) browserName = 'QQ';
  else if (/edg\//i.test(s)) browserName = 'Edge';
  else if (/firefox|fxios/i.test(s)) browserName = 'Firefox';
  else if (/chrome|crios/i.test(s)) browserName = 'Chrome';
  else if (/safari/i.test(s)) browserName = 'Safari';

  return { osName, browserName };
}

export function normalizeReferrerHost(referrer: string): string {
  const raw = referrer.trim();
  if (!raw) return 'direct';
  try {
    const u = new URL(raw);
    const host = u.hostname.toLowerCase().replace(/^www\./, '');
    if (!host || host === 'yuliu.anywhere.ltd' || host === 'localhost' || host === '127.0.0.1') {
      return 'direct';
    }
    return host.slice(0, 120);
  } catch {
    return 'direct';
  }
}

export function hashVisitorIp(ip: string): string {
  const salt = process.env.ANALYTICS_IP_SALT || 'yuliu-privacy-ip-v1';
  if (!ip) return '';
  return sha256Hex(`${salt}:${ip}`).slice(0, 32);
}

function escapeCsvCell(val: unknown): string {
  const s = String(val ?? '');
  if (/[",\r\n]/.test(s)) {
    return `"${s.replace(/"/g, '""')}"`;
  }
  return s;
}

export interface OpsAdminOptions {
  adminUsername?: string;
  adminPasswordHash?: string;
  adminPassword?: string;
}

export class OpsAdminService {
  private readonly adminUsername: string;
  private readonly adminPasswordHash: string;
  private readonly adminPasswordPlain: string | null;

  constructor(
    private readonly db: DbAdapter,
    options?: OpsAdminOptions,
  ) {
    this.adminUsername = (
      options?.adminUsername ||
      process.env.ADMIN_USERNAME ||
      DEFAULT_ADMIN_USERNAME
    )
      .trim()
      .toLowerCase();
    this.adminPasswordHash = (
      options?.adminPasswordHash ||
      process.env.ADMIN_PASSWORD_HASH ||
      DEFAULT_ADMIN_PASSWORD_HASH
    ).trim();
    const plain = options?.adminPassword || process.env.ADMIN_PASSWORD || '';
    this.adminPasswordPlain = plain ? plain : null;
  }

  private verifyAdminCredentials(username: string, password: string): boolean {
    const normUser = username.trim().toLowerCase();
    const userBufA = Buffer.from(sha256Hex(normUser), 'hex');
    const userBufB = Buffer.from(sha256Hex(this.adminUsername), 'hex');
    const userOk = crypto.timingSafeEqual(userBufA, userBufB);

    let passOk = false;
    if (this.adminPasswordPlain !== null) {
      const pA = Buffer.from(sha256Hex(password), 'hex');
      const pB = Buffer.from(sha256Hex(this.adminPasswordPlain), 'hex');
      passOk = crypto.timingSafeEqual(pA, pB);
    } else {
      passOk = verifyPassword(password, this.adminPasswordHash);
    }
    return userOk && passOk;
  }

  async adminLogin(input: {
    username: string;
    password: string;
  }): Promise<{ token: string; expiresAt: string; admin: { username: string } }> {
    if (!this.verifyAdminCredentials(input.username, input.password)) {
      throw new AuthHttpError(401, 'INVALID_ADMIN_CREDENTIALS', '管理员账号或密码错误');
    }
    const now = new Date();
    const nowIso = now.toISOString();
    const expiresAt = new Date(now.getTime() + ADMIN_SESSION_TTL_MS).toISOString();
    const token = `yla_${crypto.randomBytes(32).toString('base64url')}`;
    const id = `adm-${crypto.randomUUID()}`;

    await this.db.execute('DELETE FROM admin_sessions WHERE expires_at < ?', [nowIso]);
    await this.db.execute(
      `INSERT INTO admin_sessions (id, username, token_hash, expires_at, created_at, last_used_at)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [id, this.adminUsername, sha256Hex(token), expiresAt, nowIso, nowIso],
    );
    return {
      token,
      expiresAt,
      admin: { username: this.adminUsername },
    };
  }

  async authenticateAdminToken(token: string): Promise<{ username: string; sessionId: string }> {
    const trimmed = token.trim();
    if (!trimmed) {
      throw new AuthHttpError(401, 'ADMIN_UNAUTHORIZED', '请先登录管理后台');
    }
    const row = await this.db.queryOne<{
      id: string;
      username: string;
      expires_at: unknown;
      last_used_at: unknown;
    }>('SELECT id, username, expires_at, last_used_at FROM admin_sessions WHERE token_hash = ?', [
      sha256Hex(trimmed),
    ]);
    if (!row) {
      throw new AuthHttpError(401, 'ADMIN_UNAUTHORIZED', '管理员登录已失效，请重新登录');
    }
    const nowIso = new Date().toISOString();
    if (Date.parse(toIsoStr(row.expires_at)) <= Date.now()) {
      await this.db.execute('DELETE FROM admin_sessions WHERE id = ?', [row.id]);
      throw new AuthHttpError(401, 'ADMIN_SESSION_EXPIRED', '管理员会话已过期，请重新登录');
    }
    const lastUsedMs = Date.parse(toIsoStr(row.last_used_at));
    if (!Number.isFinite(lastUsedMs) || Date.now() - lastUsedMs > 3600 * 1000) {
      const nextExp = new Date(Date.now() + ADMIN_SESSION_TTL_MS).toISOString();
      await this.db.execute(
        'UPDATE admin_sessions SET last_used_at = ?, expires_at = ? WHERE id = ?',
        [nowIso, nextExp, row.id],
      );
    }
    return { username: row.username, sessionId: row.id };
  }

  async adminLogout(token: string): Promise<void> {
    const trimmed = token.trim();
    if (!trimmed) return;
    await this.db.execute('DELETE FROM admin_sessions WHERE token_hash = ?', [sha256Hex(trimmed)]);
  }

  async recordTelemetryEvent(input: {
    eventType: TelemetryEventType;
    visitorId?: string;
    sessionId?: string;
    accountId?: string | null;
    path?: string;
    referrer?: string;
    utmSource?: string;
    utmMedium?: string;
    utmCampaign?: string;
    deviceType?: DeviceType;
    lang?: string;
    screenSize?: string;
    userAgent?: string;
    ip?: string;
    meta?: Record<string, unknown>;
    skipBotFilter?: boolean;
  }): Promise<{ recorded: boolean }> {
    const ua = (input.userAgent || '').slice(0, 320);
    if (!input.skipBotFilter && isLikelyBot(ua)) {
      return { recorded: false };
    }
    const ipHash = hashVisitorIp(input.ip || '');
    const visitorId =
      (input.visitorId || '').trim().slice(0, 80) ||
      (ipHash ? `anon-${ipHash.slice(0, 16)}` : `anon-${crypto.randomUUID().slice(0, 12)}`);
    const sessionId =
      (input.sessionId || '').trim().slice(0, 80) || `ses-${visitorId.slice(0, 16)}`;
    const { osName, browserName } = parseUserAgent(ua);
    const referrer = (input.referrer || '').trim().slice(0, 400);
    const referrerHost = normalizeReferrerHost(referrer);
    const pathClean = ((input.path || '/').trim() || '/').slice(0, 200);
    const nowIso = new Date().toISOString();

    await this.db.execute(
      `INSERT INTO analytics_events
       (id, event_type, visitor_id, session_id, account_id, path, referrer, referrer_host, utm_source, utm_medium, utm_campaign, device_type, os_name, browser_name, lang, screen_size, ip_hash, meta_json, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        `evt-${crypto.randomUUID()}`,
        input.eventType,
        visitorId,
        sessionId,
        input.accountId ?? null,
        pathClean,
        referrer,
        referrerHost,
        (input.utmSource || '').trim().slice(0, 80),
        (input.utmMedium || '').trim().slice(0, 80),
        (input.utmCampaign || '').trim().slice(0, 120),
        input.deviceType || (osName === 'iOS' || osName === 'Android' ? 'mobile' : 'desktop'),
        osName,
        browserName,
        (input.lang || 'zh-CN').trim().slice(0, 24),
        (input.screenSize || '').trim().slice(0, 32),
        ipHash,
        JSON.stringify(input.meta ?? {}),
        nowIso,
      ],
    );
    return { recorded: true };
  }

  async submitFeedback(input: {
    category: FeedbackCategory;
    rating?: number | null;
    content: string;
    contact?: string;
    accountId?: string | null;
    userEmail?: string;
    visitorId?: string;
    pageUrl?: string;
    lang?: string;
    deviceType?: DeviceType;
    screenSize?: string;
    userAgent?: string;
    appVersion?: string;
    ip?: string;
  }): Promise<{ id: string; createdAt: string }> {
    const content = input.content.trim();
    if (content.length < 4 || content.length > 2000) {
      throw new AuthHttpError(400, 'INVALID_FEEDBACK', '反馈内容长度需在 4 至 2000 字之间');
    }
    const id = `fb-${Date.now().toString(36)}-${crypto.randomBytes(3).toString('hex')}`;
    const nowIso = new Date().toISOString();
    const ipHash = hashVisitorIp(input.ip || '');
    const ratingVal =
      input.rating !== undefined && input.rating !== null
        ? Math.max(1, Math.min(5, Math.round(input.rating)))
        : null;

    await this.db.execute(
      `INSERT INTO user_feedbacks
       (id, category, rating, content, contact, account_id, user_email, visitor_id, page_url, lang, device_type, screen_size, user_agent, app_version, ip_hash, status, admin_note, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'new', '', ?, ?)`,
      [
        id,
        input.category,
        ratingVal,
        content,
        (input.contact || '').trim().slice(0, 160),
        input.accountId ?? null,
        (input.userEmail || '').trim().slice(0, 160),
        (input.visitorId || '').trim().slice(0, 80),
        (input.pageUrl || '').trim().slice(0, 320),
        (input.lang || 'zh-CN').trim().slice(0, 24),
        input.deviceType || 'desktop',
        (input.screenSize || '').trim().slice(0, 32),
        (input.userAgent || '').trim().slice(0, 320),
        (input.appVersion || '').trim().slice(0, 48),
        ipHash,
        nowIso,
        nowIso,
      ],
    );

    // Record funnel event automatically (best-effort)
    await this.recordTelemetryEvent({
      eventType: 'feedback_submitted',
      visitorId: input.visitorId,
      accountId: input.accountId,
      path: input.pageUrl || '/',
      deviceType: input.deviceType,
      lang: input.lang,
      screenSize: input.screenSize,
      userAgent: input.userAgent,
      ip: input.ip,
      meta: { category: input.category, rating: ratingVal },
      skipBotFilter: true,
    }).catch(() => {});

    return { id, createdAt: nowIso };
  }

  async getOverviewStats(rawDays: number): Promise<AdminOverviewPayload> {
    const days = rawDays === 0 ? 0 : Math.max(1, Math.min(365, Math.round(rawDays || 30)));
    const nowIso = new Date().toISOString();
    const todayKey = getTodayKeyUtc8();
    const cutoffIso =
      days === 0 ? null : new Date(Date.now() - (days - 1) * 86400 * 1000 - 16 * 3600 * 1000).toISOString();

    const allEvents = await this.db.query<{
      id: string;
      event_type: string;
      visitor_id: string;
      session_id: string;
      path: string;
      referrer_host: string;
      utm_source: string;
      utm_medium: string;
      utm_campaign: string;
      device_type: string;
      os_name: string;
      browser_name: string;
      lang: string;
      screen_size: string;
      created_at: unknown;
    }>(
      `SELECT id, event_type, visitor_id, session_id, path, referrer_host, utm_source, utm_medium, utm_campaign, device_type, os_name, browser_name, lang, screen_size, created_at
       FROM analytics_events
       ORDER BY created_at DESC`,
    );

    const allUsers = await this.db.query<{
      id: string;
      display_name: string;
      email: string;
      created_at: unknown;
      last_login_at: unknown;
    }>(
      `SELECT id, display_name, email, created_at, last_login_at
       FROM auth_accounts
       ORDER BY created_at DESC`,
    );

    const cloudLedgerRows = await this.db.query<{ account_id: string }>(
      'SELECT account_id FROM cloud_ledgers WHERE deleted = ?',
      [false],
    );
    const ledgerCountByAccount = new Map<string, number>();
    for (const r of cloudLedgerRows) {
      ledgerCountByAccount.set(r.account_id, (ledgerCountByAccount.get(r.account_id) ?? 0) + 1);
    }

    const allFeedbacks = await this.db.query<{
      id: string;
      status: string;
      rating: number | null;
      created_at: unknown;
    }>('SELECT id, status, rating, created_at FROM user_feedbacks ORDER BY created_at DESC');

    // Compute date keys to show on chart
    const chartDaysCount = days === 0 ? 30 : Math.min(90, days);
    const dateKeys: string[] = [];
    const nowMs = Date.now();
    for (let i = chartDaysCount - 1; i >= 0; i--) {
      dateKeys.push(toDateKeyUtc8(new Date(nowMs - i * 86400 * 1000).toISOString()));
    }
    const rangeStartKey = days === 0 ? '1970-01-01' : dateKeys[0] ?? todayKey;

    const dailyMap = new Map<
      string,
      { pv: number; uvSet: Set<string>; newUsers: number; feedbacks: number }
    >();
    for (const dk of dateKeys) {
      dailyMap.set(dk, { pv: 0, uvSet: new Set(), newUsers: 0, feedbacks: 0 });
    }

    let totalPv = 0;
    const totalUvSet = new Set<string>();
    let todayPv = 0;
    const todayUvSet = new Set<string>();
    let rangePv = 0;
    const rangeUvSet = new Set<string>();
    const rangeSessionSet = new Set<string>();
    const visitorDaySet = new Map<string, Set<string>>();

    const channelMap = new Map<string, { pv: number; uv: Set<string> }>();
    const campaignMap = new Map<string, { pv: number; uv: Set<string> }>();
    const deviceMap = new Map<string, { pv: number; uv: Set<string> }>();
    const osMap = new Map<string, { pv: number; uv: Set<string> }>();
    const browserMap = new Map<string, { pv: number; uv: Set<string> }>();
    const langMap = new Map<string, { pv: number; uv: Set<string> }>();
    const funnelMap = new Map<TelemetryEventType, { count: number; uv: Set<string> }>();

    const funnelSteps: TelemetryEventType[] = [
      'page_view',
      'template_loaded',
      'ledger_created',
      'quiz_completed',
      'poster_exported',
      'user_registered',
      'feedback_submitted',
    ];
    for (const st of funnelSteps) {
      funnelMap.set(st, { count: 0, uv: new Set() });
    }

    const addBucket = (map: Map<string, { pv: number; uv: Set<string> }>, key: string, vid: string) => {
      const k = key || 'Unknown';
      let item = map.get(k);
      if (!item) {
        item = { pv: 0, uv: new Set() };
        map.set(k, item);
      }
      item.pv += 1;
      item.uv.add(vid);
    };

    const recentVisits: AdminOverviewPayload['recentVisits'] = [];

    for (const ev of allEvents) {
      const createdIso = toIsoStr(ev.created_at);
      const dk = toDateKeyUtc8(createdIso);
      const inRange = days === 0 || (cutoffIso ? dk >= rangeStartKey : true);
      const evType = ev.event_type as TelemetryEventType;

      if (evType === 'page_view') {
        totalPv += 1;
        totalUvSet.add(ev.visitor_id);
        let vDays = visitorDaySet.get(ev.visitor_id);
        if (!vDays) {
          vDays = new Set();
          visitorDaySet.set(ev.visitor_id, vDays);
        }
        vDays.add(dk);

        if (dk === todayKey) {
          todayPv += 1;
          todayUvSet.add(ev.visitor_id);
        }

        if (inRange) {
          rangePv += 1;
          rangeUvSet.add(ev.visitor_id);
          rangeSessionSet.add(ev.session_id);

          const daily = dailyMap.get(dk);
          if (daily) {
            daily.pv += 1;
            daily.uvSet.add(ev.visitor_id);
          }

          const channel = ev.utm_source
            ? ev.utm_source
            : ev.referrer_host && ev.referrer_host !== 'direct'
              ? ev.referrer_host
              : 'direct';
          addBucket(channelMap, channel, ev.visitor_id);

          if (ev.utm_source || ev.utm_campaign || ev.utm_medium) {
            const campLabel = [ev.utm_source, ev.utm_medium, ev.utm_campaign]
              .filter(Boolean)
              .join(' / ');
            addBucket(campaignMap, campLabel, ev.visitor_id);
          }

          addBucket(deviceMap, ev.device_type || 'desktop', ev.visitor_id);
          addBucket(osMap, ev.os_name || 'Other', ev.visitor_id);
          addBucket(browserMap, ev.browser_name || 'Other', ev.visitor_id);
          addBucket(langMap, ev.lang || 'zh-CN', ev.visitor_id);

          if (recentVisits.length < 30) {
            recentVisits.push({
              id: ev.id,
              createdAt: createdIso,
              channel,
              utmCampaign: ev.utm_campaign || '',
              path: ev.path || '/',
              deviceType: ev.device_type || 'desktop',
              osName: ev.os_name || 'Other',
              browserName: ev.browser_name || 'Other',
              lang: ev.lang || 'zh-CN',
              screenSize: ev.screen_size || '',
            });
          }
        }
      }

      if (inRange && funnelMap.has(evType)) {
        const f = funnelMap.get(evType)!;
        f.count += 1;
        f.uv.add(ev.visitor_id);
      }
    }

    let returningVisitors = 0;
    for (const vid of rangeUvSet) {
      if ((visitorDaySet.get(vid)?.size ?? 0) >= 2) {
        returningVisitors += 1;
      }
    }

    let rangeNewUsers = 0;
    for (const u of allUsers) {
      const dk = toDateKeyUtc8(toIsoStr(u.created_at));
      if (days === 0 || dk >= rangeStartKey) {
        rangeNewUsers += 1;
      }
      const daily = dailyMap.get(dk);
      if (daily) daily.newUsers += 1;
    }

    let pendingFeedbacks = 0;
    let ratingSum = 0;
    let ratingCount = 0;
    for (const fb of allFeedbacks) {
      if (fb.status === 'new' || fb.status === 'in_progress') pendingFeedbacks += 1;
      if (typeof fb.rating === 'number' && fb.rating >= 1 && fb.rating <= 5) {
        ratingSum += fb.rating;
        ratingCount += 1;
      }
      const dk = toDateKeyUtc8(toIsoStr(fb.created_at));
      const daily = dailyMap.get(dk);
      if (daily) daily.feedbacks += 1;
    }

    const toSortedList = (map: Map<string, { pv: number; uv: Set<string> }>, limit = 12) =>
      Array.from(map.entries())
        .map(([key, v]) => ({ key, pv: v.pv, uv: v.uv.size }))
        .sort((a, b) => b.uv - a.uv || b.pv - a.pv)
        .slice(0, limit);

    return {
      days,
      generatedAt: nowIso,
      summary: {
        totalPv,
        totalUv: totalUvSet.size,
        todayPv,
        todayUv: todayUvSet.size,
        rangePv,
        rangeUv: rangeUvSet.size,
        rangeSessions: rangeSessionSet.size,
        returningVisitors,
        totalUsers: allUsers.length,
        rangeNewUsers,
        totalCloudLedgers: cloudLedgerRows.length,
        totalFeedbacks: allFeedbacks.length,
        pendingFeedbacks,
        avgRating: ratingCount > 0 ? Number((ratingSum / ratingCount).toFixed(2)) : null,
      },
      dailySeries: dateKeys.map((date) => {
        const d = dailyMap.get(date)!;
        return {
          date,
          pv: d.pv,
          uv: d.uvSet.size,
          newUsers: d.newUsers,
          feedbacks: d.feedbacks,
        };
      }),
      channels: toSortedList(channelMap, 12).map((x) => ({
        source: x.key,
        pv: x.pv,
        uv: x.uv,
      })),
      campaigns: toSortedList(campaignMap, 10).map((x) => ({
        label: x.key,
        pv: x.pv,
        uv: x.uv,
      })),
      funnel: funnelSteps.map((step) => {
        const f = funnelMap.get(step)!;
        return { step, count: f.count, uniqueVisitors: f.uv.size };
      }),
      devices: toSortedList(deviceMap, 8),
      osBreakdown: toSortedList(osMap, 8),
      browserBreakdown: toSortedList(browserMap, 8),
      languages: toSortedList(langMap, 8),
      recentVisits,
      recentUsers: allUsers.slice(0, 25).map((u) => ({
        id: u.id,
        displayName: u.display_name,
        email: u.email,
        createdAt: toIsoStr(u.created_at),
        lastLoginAt: toIsoStrOrNull(u.last_login_at),
        cloudLedgerCount: ledgerCountByAccount.get(u.id) ?? 0,
      })),
    };
  }

  async listFeedbacks(query: {
    status?: string;
    category?: string;
    q?: string;
    limit?: number;
    offset?: number;
  }): Promise<{
    items: FeedbackItemPublic[];
    total: number;
    countsByStatus: Record<FeedbackStatus | 'all', number>;
  }> {
    const rows = await this.db.query<{
      id: string;
      category: string;
      rating: number | null;
      content: string;
      contact: string;
      account_id: string | null;
      user_email: string;
      visitor_id: string;
      page_url: string;
      lang: string;
      device_type: string;
      screen_size: string;
      user_agent: string;
      app_version: string;
      status: string;
      admin_note: string;
      created_at: unknown;
      updated_at: unknown;
    }>('SELECT * FROM user_feedbacks ORDER BY created_at DESC');

    const countsByStatus: Record<FeedbackStatus | 'all', number> = {
      all: rows.length,
      new: 0,
      in_progress: 0,
      resolved: 0,
      ignored: 0,
    };

    const mapped: FeedbackItemPublic[] = rows.map((r) => {
      const st = (r.status || 'new') as FeedbackStatus;
      if (st in countsByStatus) countsByStatus[st] += 1;
      return {
        id: r.id,
        category: (r.category || 'other') as FeedbackCategory,
        rating: r.rating !== null && r.rating !== undefined ? Number(r.rating) : null,
        content: r.content,
        contact: r.contact || '',
        accountId: r.account_id ?? null,
        userEmail: r.user_email || '',
        visitorId: r.visitor_id || '',
        pageUrl: r.page_url || '',
        lang: r.lang || 'zh-CN',
        deviceType: r.device_type || 'desktop',
        screenSize: r.screen_size || '',
        userAgent: r.user_agent || '',
        appVersion: r.app_version || '',
        status: st,
        adminNote: r.admin_note || '',
        createdAt: toIsoStr(r.created_at),
        updatedAt: toIsoStr(r.updated_at),
      };
    });

    const statusFilter = query.status && query.status !== 'all' ? query.status : null;
    const catFilter = query.category && query.category !== 'all' ? query.category : null;
    const kw = (query.q || '').trim().toLowerCase();

    const filtered = mapped.filter((item) => {
      if (statusFilter && item.status !== statusFilter) return false;
      if (catFilter && item.category !== catFilter) return false;
      if (kw) {
        const hay = `${item.id} ${item.content} ${item.contact} ${item.userEmail} ${item.adminNote} ${item.pageUrl}`.toLowerCase();
        if (!hay.includes(kw)) return false;
      }
      return true;
    });

    const offset = Math.max(0, Number(query.offset || 0));
    const limit = Math.max(1, Math.min(200, Number(query.limit || 50)));
    return {
      items: filtered.slice(offset, offset + limit),
      total: filtered.length,
      countsByStatus,
    };
  }

  async updateFeedback(
    id: string,
    patch: { status?: FeedbackStatus; adminNote?: string },
  ): Promise<FeedbackItemPublic> {
    const existing = await this.db.queryOne<{ id: string; status: string; admin_note: string }>(
      'SELECT id, status, admin_note FROM user_feedbacks WHERE id = ?',
      [id],
    );
    if (!existing) {
      throw new AuthHttpError(404, 'FEEDBACK_NOT_FOUND', '反馈记录不存在');
    }
    const nextStatus = patch.status ?? (existing.status as FeedbackStatus);
    const nextNote =
      patch.adminNote !== undefined ? patch.adminNote.slice(0, 1000) : existing.admin_note;
    const nowIso = new Date().toISOString();
    await this.db.execute(
      'UPDATE user_feedbacks SET status = ?, admin_note = ?, updated_at = ? WHERE id = ?',
      [nextStatus, nextNote, nowIso, id],
    );
    const list = await this.listFeedbacks({ q: id, limit: 5 });
    const updated = list.items.find((x) => x.id === id);
    if (!updated) {
      throw new AuthHttpError(404, 'FEEDBACK_NOT_FOUND', '反馈记录不存在');
    }
    return updated;
  }

  async deleteFeedback(id: string): Promise<void> {
    await this.db.execute('DELETE FROM user_feedbacks WHERE id = ?', [id]);
  }

  async exportFeedbacksCsv(query: {
    status?: string;
    category?: string;
    q?: string;
  }): Promise<string> {
    const res = await this.listFeedbacks({ ...query, limit: 5000, offset: 0 });
    const headers = [
      'ID',
      'CreatedAt',
      'Status',
      'Category',
      'Rating',
      'Content',
      'Contact',
      'UserEmail',
      'Device',
      'Screen',
      'Lang',
      'PageUrl',
      'AdminNote',
    ];
    const lines = [headers.join(',')];
    for (const row of res.items) {
      lines.push(
        [
          row.id,
          row.createdAt,
          row.status,
          row.category,
          row.rating ?? '',
          row.content,
          row.contact,
          row.userEmail,
          row.deviceType,
          row.screenSize,
          row.lang,
          row.pageUrl,
          row.adminNote,
        ]
          .map(escapeCsvCell)
          .join(','),
      );
    }
    return `\uFEFF${lines.join('\r\n')}`;
  }
}
