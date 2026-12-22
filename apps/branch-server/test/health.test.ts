import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { branchHealthSchema } from '@bizna/contracts';
import { createBranchServer, type BranchServer } from '../src/server.js';

const TILL_ORIGIN = 'http://127.0.0.1:5174';

// Uses a real PowerSync SQLite database on disk; no sync service is needed because
// sync is left unconfigured.
describe('GET /health', () => {
  let server: BranchServer;
  let dir: string;

  beforeEach(() => {
    dir = mkdtempSync(join(tmpdir(), 'bizna-branch-'));
    server = createBranchServer({
      host: '127.0.0.1',
      port: 0,
      dbPath: join(dir, 'branch.db'),
      corsOrigins: [TILL_ORIGIN],
    });
    server.app.log.level = 'silent';
  });

  afterEach(async () => {
    await server.stop();
    rmSync(dir, { recursive: true, force: true });
  });

  it('reports ok and that PowerSync is not configured', async () => {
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

  it('lets the till renderer read the response (CORS)', async () => {
    const response = await server.app.inject({
      method: 'GET',
      url: '/health',
      headers: { origin: TILL_ORIGIN },
    });
    expect(response.headers['access-control-allow-origin']).toBe(TILL_ORIGIN);
  });

  it('sends no CORS header to an unknown origin', async () => {
    const response = await server.app.inject({
      method: 'GET',
      url: '/health',
      headers: { origin: 'http://evil.example' },
    });
    expect(response.headers['access-control-allow-origin']).toBeUndefined();
  });
});
