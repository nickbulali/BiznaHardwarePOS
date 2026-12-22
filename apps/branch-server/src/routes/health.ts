import type { FastifyInstance } from 'fastify';
import type { BranchHealth, PowerSyncStatus } from '@bizna/contracts';

export interface HealthDeps {
  version: string;
  powerSyncStatus(): PowerSyncStatus;
}

export function registerHealthRoute(app: FastifyInstance, deps: HealthDeps): void {
  app.get('/health', async (): Promise<BranchHealth> => ({
    status: 'ok',
    version: deps.version,
    powersync: deps.powerSyncStatus(),
  }));
}
