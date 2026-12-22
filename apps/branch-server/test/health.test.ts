import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import { branchHealthSchema } from '@bizna/contracts';
import { createBranchServer, type BranchServer } from '../src/server.js';

// Uses a real PowerSync SQLite database on disk; no sync service is needed because
// sync is left unconfigured.
describe('GET /health', () => {
  let server: BranchServer | undefined;
  let dir: string | undefined;

  afterEach(async () => {
    await server?.stop();
    if (dir) rmSync(dir, { recursive: true, force: true });
  });

  it('reports ok and that PowerSync is not configured', async () => {
    dir = mkdtempSync(join(tmpdir(), 'bizna-branch-'));
    server = createBranchServer({ host: '127.0.0.1', port: 0, dbPath: join(dir, 'branch.db') });
    server.app.log.level = 'silent';

    const response = await server.app.inject({ method: 'GET', url: '/health' });

    expect(response.statusCode).toBe(200);
    const health = branchHealthSchema.parse(response.json());
    expect(health.status).toBe('ok');
    expect(health.powersync).toMatchObject({
      configured: false,
      connected: false,
      lastSyncedAt: null,
    });
  });
});
