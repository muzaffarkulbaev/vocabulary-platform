import http from 'node:http';
import { loadEnv } from './config/env.js';
import { createLogger } from './infrastructure/logger.js';
import { createPrisma } from './infrastructure/prisma.js';
import { createApp } from './presentation/app.js';

const env = loadEnv();
const logger = createLogger(env);
const db = createPrisma(env.DATABASE_URL);
const app = createApp({ env, db, logger });
const server = http.createServer(app);

server.listen(env.PORT, () => {
  logger.info({ port: env.PORT }, 'Vocabulary API listening');
});

async function shutdown(signal: string) {
  logger.info({ signal }, 'Shutting down');
  server.close(async () => {
    await db.$disconnect();
    process.exit(0);
  });
  setTimeout(() => process.exit(1), 10_000).unref();
}

process.on('SIGINT', () => void shutdown('SIGINT'));
process.on('SIGTERM', () => void shutdown('SIGTERM'));
