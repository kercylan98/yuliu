import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import cors from '@fastify/cors';
import fastifyStatic from '@fastify/static';
import Fastify, { type FastifyInstance } from 'fastify';
import type { AppConfig } from './config.js';
import { createDb, type DbAdapter } from './db/index.js';
import { YuliuRepository } from './db/repo.js';
import { registerApiRoutes } from './routes/api.js';
import { registerAuthCloudRoutes } from './routes/authCloud.js';
import { registerOpsAdminRoutes } from './routes/opsAdmin.js';
import { AuthCloudService } from './services/authCloudService.js';
import { LedgerService } from './services/ledgerService.js';
import { OpsAdminService } from './services/opsAdminService.js';

export interface ServerContext {
  app: FastifyInstance;
  db: DbAdapter;
  repo: YuliuRepository;
  service: LedgerService;
  authCloudService: AuthCloudService;
  opsAdminService: OpsAdminService;
}

export async function buildServer(
  config: AppConfig,
  options?: { db?: DbAdapter; logger?: boolean; disableAuthRateLimit?: boolean },
): Promise<ServerContext> {
  const db = options?.db ?? (await createDb(config));
  const repo = new YuliuRepository(db);
  const service = new LedgerService(repo);
  const authCloudService = new AuthCloudService(db);
  const opsAdminService = new OpsAdminService(db);
  await service.ensureSeeded();

  const app = Fastify({
    logger: options?.logger ?? false,
    bodyLimit: 20 * 1024 * 1024, // 20 MB for multi-ledger cloud sync
  });
  await app.register(cors, { origin: true });

  app.setErrorHandler((err, _req, reply) => {
    const e = err as { statusCode?: number; code?: string; message?: string; issues?: unknown };
    const status = e.statusCode ?? (e.issues ? 400 : 500);
    reply.status(status).send({
      error: e.message ?? 'Internal server error',
      code: e.code,
      issues: e.issues,
    });
  });

  registerApiRoutes(app, service, { dbDriver: db.dialect });
  registerAuthCloudRoutes(app, authCloudService, {
    disableRateLimit: options?.disableAuthRateLimit,
    onTelemetryEvent: (eventType, accountId, req) => {
      const ip =
        (req.headers['cf-connecting-ip'] as string) ||
        (req.headers['x-forwarded-for'] as string)?.split(',')[0]?.trim() ||
        req.ip ||
        '';
      void opsAdminService
        .recordTelemetryEvent({
          eventType,
          accountId,
          visitorId: `acct-${accountId}`,
          path: '/auth',
          userAgent: String(req.headers['user-agent'] || ''),
          ip,
          skipBotFilter: true,
        })
        .catch(() => {});
    },
  });
  registerOpsAdminRoutes(app, opsAdminService, authCloudService, {
    disableRateLimit: options?.disableAuthRateLimit,
  });

  // Serve built web assets in production if present (cwd-independent via import.meta.url)
  const serverDir = path.dirname(fileURLToPath(import.meta.url));
  const webDist = path.resolve(serverDir, '..', '..', 'web', 'dist');
  if (fs.existsSync(webDist)) {
    await app.register(fastifyStatic, {
      root: webDist,
      prefix: '/',
    });
    app.setNotFoundHandler((req, reply) => {
      if (req.url.startsWith('/api/')) {
        return reply.status(404).send({ error: 'API route not found' });
      }
      return reply.sendFile('index.html');
    });
  }

  return { app, db, repo, service, authCloudService, opsAdminService };
}
