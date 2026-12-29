import type { FastifyInstance, FastifyRequest } from 'fastify';
import { z } from 'zod';
import {
  AuthCloudService,
  AuthHttpError,
  type CloudLedgerPayload,
} from '../services/authCloudService.js';

const registerSchema = z.object({
  email: z.string().email().max(160),
  password: z.string().min(8).max(128),
  displayName: z.string().max(48).optional(),
  acceptPolicies: z.boolean(),
  deviceLabel: z.string().max(120).optional(),
});

const loginSchema = z.object({
  email: z.string().email().max(160),
  password: z.string().min(1).max(128),
  deviceLabel: z.string().max(120).optional(),
});

const updateProfileSchema = z.object({
  displayName: z.string().min(1).max(48).optional(),
  currentPassword: z.string().min(1).max(128).optional(),
  newPassword: z.string().min(8).max(128).optional(),
});

const deleteAccountSchema = z.object({
  password: z.string().min(1).max(128),
});

const syncSchema = z.object({
  ledgers: z
    .array(
      z.object({
        ledgerId: z.string().min(1).max(160),
        data: z.record(z.unknown()),
        contentHash: z.string().min(4).max(128),
        updatedAt: z.string().min(8).max(64),
        baseSyncedHash: z.string().nullable().optional(),
      }),
    )
    .max(200),
  deletedLedgers: z.record(z.string()).optional(),
  conflictSuffix: z.string().max(48).optional(),
});

// Simple sliding-window in-memory rate limiter for auth endpoints
function createRateLimiter(maxHits: number, windowMs: number) {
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
    // Prevent unbounded map growth
    if (hits.size > 5000) {
      for (const [k, v] of hits) {
        if (v.length === 0 || now - v[v.length - 1] >= windowMs) hits.delete(k);
      }
    }
    return true;
  };
}

function extractBearerToken(req: FastifyRequest): string {
  const header = req.headers.authorization;
  if (!header || !header.toLowerCase().startsWith('bearer ')) {
    throw new AuthHttpError(401, 'UNAUTHORIZED', '未登录或登录凭证缺失');
  }
  return header.slice(7).trim();
}

export function registerAuthCloudRoutes(
  app: FastifyInstance,
  authService: AuthCloudService,
  options?: {
    disableRateLimit?: boolean;
    onTelemetryEvent?: (
      eventType: 'user_registered' | 'user_logged_in',
      accountId: string,
      req: FastifyRequest,
    ) => void;
  },
): void {
  const authRateLimit = createRateLimiter(30, 15 * 60 * 1000);

  const checkRateLimit = (req: FastifyRequest, bucket: string) => {
    if (options?.disableRateLimit) return;
    const ip =
      (req.headers['cf-connecting-ip'] as string) ||
      (req.headers['x-forwarded-for'] as string)?.split(',')[0]?.trim() ||
      req.ip ||
      'unknown';
    if (!authRateLimit(`${bucket}:${ip}`)) {
      throw new AuthHttpError(429, 'RATE_LIMITED', '请求过于频繁，请稍后再试');
    }
  };

  app.post('/api/auth/register', async (req, reply) => {
    checkRateLimit(req, 'register');
    const body = registerSchema.parse(req.body);
    const res = await authService.register(body);
    options?.onTelemetryEvent?.('user_registered', res.user.id, req);
    return reply.status(201).send(res);
  });

  app.post('/api/auth/login', async (req) => {
    checkRateLimit(req, 'login');
    const body = loginSchema.parse(req.body);
    const res = await authService.login(body);
    options?.onTelemetryEvent?.('user_logged_in', res.user.id, req);
    return res;
  });

  app.get('/api/auth/me', async (req) => {
    const token = extractBearerToken(req);
    const { user } = await authService.authenticateToken(token);
    const cloudStats = await authService.getCloudStats(user.id);
    return { user, cloudStats };
  });

  app.patch('/api/auth/me', async (req) => {
    const token = extractBearerToken(req);
    const { user } = await authService.authenticateToken(token);
    const body = updateProfileSchema.parse(req.body);
    const updated = await authService.updateProfile(user.id, body);
    return { user: updated };
  });

  app.post('/api/auth/logout', async (req) => {
    const header = req.headers.authorization;
    if (header && header.toLowerCase().startsWith('bearer ')) {
      await authService.logout(header.slice(7).trim());
    }
    return { ok: true };
  });

  app.delete('/api/auth/account', async (req) => {
    const token = extractBearerToken(req);
    const { user } = await authService.authenticateToken(token);
    const body = deleteAccountSchema.parse(req.body);
    await authService.deleteAccount(user.id, body.password);
    return { ok: true };
  });

  app.get('/api/cloud/ledgers', async (req) => {
    const token = extractBearerToken(req);
    const { user } = await authService.authenticateToken(token);
    return authService.getCloudStats(user.id);
  });

  app.post('/api/cloud/sync', async (req) => {
    const token = extractBearerToken(req);
    const { user } = await authService.authenticateToken(token);
    const body = syncSchema.parse(req.body);
    return authService.syncLedgers(user.id, {
      ledgers: body.ledgers.map((item) => ({
        ledgerId: item.ledgerId,
        data: item.data as unknown as CloudLedgerPayload,
        contentHash: item.contentHash,
        updatedAt: item.updatedAt,
        baseSyncedHash: item.baseSyncedHash ?? null,
      })),
      deletedLedgers: body.deletedLedgers,
      conflictSuffix: body.conflictSuffix,
    });
  });
}
