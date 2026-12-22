import { loadConfig } from './config.js';
import { createBranchServer } from './server.js';

const config = loadConfig();
const server = createBranchServer(config);

if (!config.sync) {
  server.app.log.warn(
    'PowerSync not configured: set POWERSYNC_URL, SUPABASE_URL, SUPABASE_ANON_KEY and POWERSYNC_DEV_TOKEN.',
  );
}

async function shutdown(signal: string): Promise<void> {
  server.app.log.info({ signal }, 'shutting down');
  await server.stop();
  process.exit(0);
}

process.once('SIGINT', () => void shutdown('SIGINT'));
process.once('SIGTERM', () => void shutdown('SIGTERM'));

try {
  await server.start();
} catch (error: unknown) {
  server.app.log.error(error);
  process.exit(1);
}
