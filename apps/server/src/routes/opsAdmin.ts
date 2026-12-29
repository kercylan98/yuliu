import type { FastifyInstance, FastifyRequest } from 'fastify';
import { z } from 'zod';
import { AuthCloudService, AuthHttpError } from '../services/authCloudService.js';
import {
  OpsAdminService,
  type DeviceType,
  type FeedbackCategory,
  type FeedbackStatus,
  type TelemetryEventType,
} from '../services/opsAdminService.js';

const telemetrySchema = z.object({
  eventType: z.enum([
    'page_view',
    'ledger_created',
    'template_loaded',
    'quiz_completed',
    'poster_exported',
    'user_registered',
    'user_logged_in',
    'cloud_synced',
    'feedback_submitted',
  ]),
  visitorId: z.string().max(80).optional(),
  sessionId: z.string().max(80).optional(),
  path: z.string().max(200).optional(),
  referrer: z.string().max(400).optional(),
  utmSource: z.string().max(80).optional(),
  utmMedium: z.string().max(80).optional(),
  utmCampaign: z.string().max(120).optional(),
  deviceType: z.enum(['desktop', 'mobile', 'duo', 'tablet']).optional(),
  lang: z.string().max(24).optional(),
  screenSize: z.string().max(32).optional(),
  meta: z.record(z.unknown()).optional(),
});

const feedbackSubmitSchema = z.object({
  category: z.enum(['feature', 'bug', 'ux', 'business', 'other']).default('feature'),
  rating: z.number().int().min(1).max(5).nullable().optional(),
  content: z.string().min(4).max(2000),
  contact: z.string().max(160).optional(),
  visitorId: z.string().max(80).optional(),
  pageUrl: z.string().max(320).optional(),
  lang: z.string().max(24).optional(),
  deviceType: z.enum(['desktop', 'mobile', 'duo', 'tablet']).optional(),
  screenSize: z.string().max(32).optional(),
  appVersion: z.string().max(48).optional(),
});

const adminLoginSchema = z.object({
  username: z.string().min(1).max(80),
  password: z.string().min(1).max(160),
});

const feedbackPatchSchema = z.object({
  status: z.enum(['new', 'in_progress', 'resolved', 'ignored']).optional(),
  adminNote: z.string().max(1000).optional(),
});

function createSlidingLimiter(maxHits: number, windowMs: number) {
  const hits = new Map<string, number[]>();
  return (key: string): boolean => {
    const now = Date.now();
    const list = (hits.get(key) ?? []).filter((ts) => now - ts < windowMs);
    if (list.length >= maxHits) {
      hits.set(key, list);
      return false;
    }
    list.push(now);
    hits.set(key, list);
    if (hits.size > 5000) {
      for (const [k, v] of hits) {
        if (v.length === 0 || now - v[v.length - 1] >= windowMs) hits.delete(k);
      }
    }
    return true;
  };
}

function getClientIp(req: FastifyRequest): string {
  return (
    (req.headers['cf-connecting-ip'] as string) ||
    (req.headers['x-forwarded-for'] as string)?.split(',')[0]?.trim() ||
    req.ip ||
    ''
  );
}

function extractAdminBearer(req: FastifyRequest): string {
  const header = req.headers.authorization;
  if (!header || !header.toLowerCase().startsWith('bearer ')) {
    throw new AuthHttpError(401, 'ADMIN_UNAUTHORIZED', '请先登录管理后台');
  }
  return header.slice(7).trim();
}

export function registerOpsAdminRoutes(
  app: FastifyInstance,
  opsService: OpsAdminService,
  authService: AuthCloudService,
  options?: { disableRateLimit?: boolean },
): void {
  const telemetryLimiter = createSlidingLimiter(160, 5 * 60 * 1000);
  const feedbackLimiter = createSlidingLimiter(12, 15 * 60 * 1000);
  const adminLoginLimiter = createSlidingLimiter(12, 15 * 60 * 1000);

  // Public privacy-safe telemetry ingestion
  app.post('/api/telemetry/event', async (req) => {
    const ip = getClientIp(req);
    if (!options?.disableRateLimit && !telemetryLimiter(`tel:${ip}`)) {
      return { ok: true, throttled: true };
    }
    const body = telemetrySchema.parse(req.body);

    let accountId: string | null = null;
    const authHeader = req.headers.authorization;
    if (authHeader && authHeader.toLowerCase().startsWith('bearer ')) {
      try {
        const res = await authService.authenticateToken(authHeader.slice(7).trim());
        accountId = res.user.id;
      } catch {
        // Ignore expired/invalid user token on telemetry pings
      }
    }

    const res = await opsService.recordTelemetryEvent({
      eventType: body.eventType as TelemetryEventType,
      visitorId: body.visitorId,
      sessionId: body.sessionId,
      accountId,
      path: body.path,
      referrer: body.referrer,
      utmSource: body.utmSource,
      utmMedium: body.utmMedium,
      utmCampaign: body.utmCampaign,
      deviceType: body.deviceType as DeviceType | undefined,
      lang: body.lang,
      screenSize: body.screenSize,
      userAgent: String(req.headers['user-agent'] || ''),
      ip,
      meta: body.meta,
    });
    return { ok: true, recorded: res.recorded };
  });

  // Public user feedback submission (guest or signed-in)
  app.post('/api/feedback', async (req, reply) => {
    const ip = getClientIp(req);
    if (!options?.disableRateLimit && !feedbackLimiter(`fb:${ip}`)) {
      throw new AuthHttpError(429, 'RATE_LIMITED', '提交过于频繁，请稍后再试');
    }
    const body = feedbackSubmitSchema.parse(req.body);

    let accountId: string | null = null;
    let userEmail = '';
    const authHeader = req.headers.authorization;
    if (authHeader && authHeader.toLowerCase().startsWith('bearer ')) {
      try {
        const res = await authService.authenticateToken(authHeader.slice(7).trim());
        accountId = res.user.id;
        userEmail = res.user.email;
      } catch {
        // Allow guest submission even if stored user token expired
      }
    }

    const saved = await opsService.submitFeedback({
      category: body.category as FeedbackCategory,
      rating: body.rating ?? null,
      content: body.content,
      contact: body.contact,
      accountId,
      userEmail,
      visitorId: body.visitorId,
      pageUrl: body.pageUrl,
      lang: body.lang,
      deviceType: body.deviceType as DeviceType | undefined,
      screenSize: body.screenSize,
      userAgent: String(req.headers['user-agent'] || ''),
      appVersion: body.appVersion,
      ip,
    });
    return reply.status(201).send({ ok: true, ...saved });
  });

  // Admin auth
  app.post('/api/admin/login', async (req) => {
    const ip = getClientIp(req);
    if (!options?.disableRateLimit && !adminLoginLimiter(`adm:${ip}`)) {
      throw new AuthHttpError(429, 'RATE_LIMITED', '登录尝试过于频繁，请 15 分钟后再试');
    }
    const body = adminLoginSchema.parse(req.body);
    return opsService.adminLogin(body);
  });

  app.post('/api/admin/logout', async (req) => {
    const header = req.headers.authorization;
    if (header && header.toLowerCase().startsWith('bearer ')) {
      await opsService.adminLogout(header.slice(7).trim());
    }
    return { ok: true };
  });

  app.get('/api/admin/me', async (req) => {
    const token = extractAdminBearer(req);
    const admin = await opsService.authenticateAdminToken(token);
    return { admin: { username: admin.username } };
  });

  // Admin analytics overview
  app.get('/api/admin/overview', async (req) => {
    const token = extractAdminBearer(req);
    await opsService.authenticateAdminToken(token);
    const q = (req.query || {}) as { days?: string };
    const days = q.days !== undefined ? Number(q.days) : 30;
    return opsService.getOverviewStats(Number.isFinite(days) ? days : 30);
  });

  // Admin feedback management
  app.get('/api/admin/feedbacks', async (req) => {
    const token = extractAdminBearer(req);
    await opsService.authenticateAdminToken(token);
    const q = (req.query || {}) as {
      status?: string;
      category?: string;
      q?: string;
      limit?: string;
      offset?: string;
    };
    return opsService.listFeedbacks({
      status: q.status,
      category: q.category,
      q: q.q,
      limit: q.limit ? Number(q.limit) : 50,
      offset: q.offset ? Number(q.offset) : 0,
    });
  });

  app.get('/api/admin/feedbacks/export.csv', async (req, reply) => {
    const token = extractAdminBearer(req);
    await opsService.authenticateAdminToken(token);
    const q = (req.query || {}) as { status?: string; category?: string; q?: string };
    const csv = await opsService.exportFeedbacksCsv(q);
    reply
      .header('Content-Type', 'text/csv; charset=utf-8')
      .header('Content-Disposition', 'attachment; filename="yuliu-feedbacks.csv"');
    return reply.send(csv);
  });

  app.patch('/api/admin/feedbacks/:id', async (req) => {
    const token = extractAdminBearer(req);
    await opsService.authenticateAdminToken(token);
    const params = req.params as { id: string };
    const body = feedbackPatchSchema.parse(req.body);
    const item = await opsService.updateFeedback(params.id, {
      status: body.status as FeedbackStatus | undefined,
      adminNote: body.adminNote,
    });
    return { item };
  });

  app.delete('/api/admin/feedbacks/:id', async (req) => {
    const token = extractAdminBearer(req);
    await opsService.authenticateAdminToken(token);
    const params = req.params as { id: string };
    await opsService.deleteFeedback(params.id);
    return { ok: true };
  });
}
