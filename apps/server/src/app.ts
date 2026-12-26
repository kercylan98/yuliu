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
import { LedgerService } from './services/ledgerService.js';

export interface ServerContext {
  app: FastifyInstance;
  db: DbAdapter;
  repo: YuliuRepository;
  service: LedgerService;
}

export async function buildServer(
  config: AppConfig,
  options?: { db?: DbAdapter; logger?: boolean },
): Promise<ServerContext> {
  const db = options?.db ?? (await createDb(config));
  const repo = new YuliuRepository(db);
  const service = new LedgerService(repo);
  await service.ensureSeeded();

  const app = Fastify({ logger: options?.logger ?? false });
  await app.register(cors, { origin: true });

  app.setErrorHandler((err, _req, reply) => {
    const e = err as { statusCode?: number; message?: string; issues?: unknown };
    const status = e.statusCode ?? (e.issues ? 400 : 500);
    reply.status(status).send({
      error: e.message ?? 'Internal server error',
      issues: e.issues,
    });
  });

  registerApiRoutes(app, service, { dbDriver: db.dialect });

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

  return { app, db, repo, service };
}
