import { buildServer } from './app.js';
import { loadConfig } from './config.js';

async function main() {
  const config = loadConfig();
  const { app, db } = await buildServer(config, { logger: true });

  const shutdown = async () => {
    await app.close();
    await db.close();
    process.exit(0);
  };
  process.on('SIGINT', shutdown);
  process.on('SIGTERM', shutdown);

  await app.listen({ port: config.port, host: config.host });
  console.log(
    `[yuliu] Server listening on http://${config.host}:${config.port} (db=${config.dbDriver})`,
  );
}

main().catch((err) => {
  console.error('[yuliu] Startup failed:', err);
  process.exit(1);
});
