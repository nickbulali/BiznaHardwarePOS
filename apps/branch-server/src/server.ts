import cors from '@fastify/cors';
import Fastify, { type FastifyInstance } from 'fastify';
import packageJson from '../package.json' with { type: 'json' };
import type { BranchServerConfig } from './config.js';
import { registerHealthRoute } from './routes/health.js';
import { openBranchSync, type BranchSync } from './sync/database.js';

export interface BranchServer {
  app: FastifyInstance;
  sync: BranchSync;
  start(): Promise<string>;
  stop(): Promise<void>;
}

/**
 * Builds the branch server. Used by `main.ts` (LAN service) and, in standalone mode,
 * by the Electron main process: same code, one install.
 */
export function createBranchServer(config: BranchServerConfig): BranchServer {
  const app = Fastify({ logger: true });
  const sync = openBranchSync(config);

  // Only listed till origins get CORS headers; other browser pages cannot read responses.
  void app.register(cors, { origin: config.corsOrigins });

  registerHealthRoute(app, { version: packageJson.version, powerSyncStatus: sync.status });

  return {
    app,
    sync,
    start: () => app.listen({ host: config.host, port: config.port }),
    stop: async () => {
      await app.close();
      await sync.close();
    },
  };
}
