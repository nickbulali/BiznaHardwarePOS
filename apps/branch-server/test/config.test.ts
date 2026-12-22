import { describe, expect, it } from 'vitest';
import { loadConfig } from '../src/config.js';

describe('loadConfig', () => {
  it('uses safe defaults with no environment', () => {
    expect(loadConfig({})).toEqual({
      host: '127.0.0.1',
      port: 3100,
      dbPath: 'branch.db',
      corsOrigins: ['null', 'http://127.0.0.1:5174'],
    });
  });

  it('parses a comma-separated CORS allowlist', () => {
    const config = loadConfig({ BRANCH_SERVER_CORS_ORIGINS: ' null , http://10.0.0.5:5174 ,' });
    expect(config.corsOrigins).toEqual(['null', 'http://10.0.0.5:5174']);
  });

  it('treats empty values as unset, so sync stays off', () => {
    expect(loadConfig({ POWERSYNC_URL: '', POWERSYNC_DEV_TOKEN: '' }).sync).toBeUndefined();
  });

  it('enables sync only when every value is present', () => {
    const config = loadConfig({
      POWERSYNC_URL: 'http://127.0.0.1:8080',
      SUPABASE_URL: 'http://127.0.0.1:54321',
      SUPABASE_ANON_KEY: 'anon',
      POWERSYNC_DEV_TOKEN: 'token',
    });
    expect(config.sync).toEqual({
      powerSyncUrl: 'http://127.0.0.1:8080',
      uploadUrl: 'http://127.0.0.1:54321/functions/v1/powersync-upload',
      supabaseAnonKey: 'anon',
      devToken: 'token',
    });
  });

  it('rejects an invalid port', () => {
    expect(() => loadConfig({ BRANCH_SERVER_PORT: '99999' })).toThrow();
  });
});
