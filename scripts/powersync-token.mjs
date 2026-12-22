// Generates a PowerSync dev JWT for the local self-hosted service (Phase 0 only).
// The CLI parses powersync/service.yaml before signing, so every `!env PS_*` value must be
// set: load them from powersync/docker/.env, the same file the Docker container uses.
import { existsSync } from 'node:fs';
import { spawnSync } from 'node:child_process';

const envFile = 'powersync/docker/.env';
if (!existsSync(envFile)) {
  console.error(`Missing ${envFile}: copy powersync/docker/.env.example and set PS_DEV_JWT_KEY.`);
  process.exit(1);
}
process.loadEnvFile(envFile);

const result = spawnSync(
  'pnpm',
  ['exec', 'powersync', 'generate', 'token', '--subject=dev-device', ...process.argv.slice(2)],
  {
    stdio: 'inherit',
    shell: process.platform === 'win32',
  },
);
process.exit(result.status ?? 1);
