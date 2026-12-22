import { z } from 'zod';

const emptyToUndefined = (value: unknown) => (value === '' ? undefined : value);
const optionalString = z.preprocess(emptyToUndefined, z.string().min(1).optional());
const optionalUrl = z.preprocess(emptyToUndefined, z.url().optional());

const envSchema = z.object({
  BRANCH_SERVER_HOST: z.string().default('127.0.0.1'),
  BRANCH_SERVER_PORT: z.coerce.number().int().min(1).max(65535).default(3100),
  BRANCH_DB_PATH: z.string().default('branch.db'),
  // Browser origins allowed to call the LAN API: the till renderer. `null` is the packaged
  // Electron renderer (file://); http://127.0.0.1:5174 is its dev server.
  BRANCH_SERVER_CORS_ORIGINS: z.string().default('null,http://127.0.0.1:5174'),
  POWERSYNC_URL: optionalUrl,
  SUPABASE_URL: optionalUrl,
  SUPABASE_ANON_KEY: optionalString,
  POWERSYNC_DEV_TOKEN: optionalString,
});

export interface BranchServerConfig {
  host: string;
  port: number;
  dbPath: string;
  corsOrigins: string[];
  /** Present only when every value needed to sync is configured. */
  sync?: {
    powerSyncUrl: string;
    uploadUrl: string;
    supabaseAnonKey: string;
    devToken: string;
  };
}

export function loadConfig(env: NodeJS.ProcessEnv = process.env): BranchServerConfig {
  const parsed = envSchema.parse(env);
  const config: BranchServerConfig = {
    host: parsed.BRANCH_SERVER_HOST,
    port: parsed.BRANCH_SERVER_PORT,
    dbPath: parsed.BRANCH_DB_PATH,
    corsOrigins: parsed.BRANCH_SERVER_CORS_ORIGINS.split(',')
      .map((origin) => origin.trim())
      .filter(Boolean),
  };
  const { POWERSYNC_URL, SUPABASE_URL, SUPABASE_ANON_KEY, POWERSYNC_DEV_TOKEN } = parsed;
  if (POWERSYNC_URL && SUPABASE_URL && SUPABASE_ANON_KEY && POWERSYNC_DEV_TOKEN) {
    config.sync = {
      powerSyncUrl: POWERSYNC_URL,
      uploadUrl: new URL('/functions/v1/powersync-upload', SUPABASE_URL).toString(),
      supabaseAnonKey: SUPABASE_ANON_KEY,
      devToken: POWERSYNC_DEV_TOKEN,
    };
  }
  return config;
}
