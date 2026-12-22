import { describe, expect, it } from 'vitest';
import { branchHealthSchema } from './health.js';

describe('branchHealthSchema', () => {
  const healthy = {
    status: 'ok',
    version: '0.0.0',
    powersync: {
      configured: true,
      connected: true,
      connecting: false,
      hasSynced: true,
      lastSyncedAt: '2026-12-22T09:30:00.000Z',
      uploading: false,
      downloading: false,
    },
  };

  it('accepts a connected branch server', () => {
    expect(branchHealthSchema.parse(healthy)).toEqual(healthy);
  });

  it('accepts a branch server that has never synced', () => {
    const neverSynced = {
      ...healthy,
      powersync: { ...healthy.powersync, hasSynced: false, lastSyncedAt: null },
    };
    expect(branchHealthSchema.safeParse(neverSynced).success).toBe(true);
  });

  it('rejects a non-ISO last sync time', () => {
    const bad = { ...healthy, powersync: { ...healthy.powersync, lastSyncedAt: 'yesterday' } };
    expect(branchHealthSchema.safeParse(bad).success).toBe(false);
  });
});
