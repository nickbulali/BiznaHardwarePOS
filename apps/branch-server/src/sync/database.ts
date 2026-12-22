import { PowerSyncDatabase } from '@powersync/node';
import { AppSchema } from '@bizna/powersync-schema';
import type { PowerSyncStatus } from '@bizna/contracts';
import type { BranchServerConfig } from '../config.js';
import { createUploader } from './connector.js';
import { DeviceAuthenticator, StaticDevCredentials } from './credentials.js';
import { NOT_CONFIGURED, toPowerSyncStatus } from './status.js';

export interface BranchSync {
  db: PowerSyncDatabase;
  status(): PowerSyncStatus;
  close(): Promise<void>;
}

/**
 * Opens the branch SQLite database and, when sync is configured, starts PowerSync.
 * `connect()` runs in the background; tills keep working from local data while offline.
 */
export function openBranchSync(config: BranchServerConfig): BranchSync {
  const db = new PowerSyncDatabase({ schema: AppSchema, database: { dbFilename: config.dbPath } });
  const sync = config.sync;

  if (sync) {
    const credentials = new StaticDevCredentials(sync.devToken);
    void db.connect({
      powerSyncEndpoint: sync.powerSyncUrl,
      authenticator: new DeviceAuthenticator(credentials),
      upload: createUploader({
        uploadUrl: sync.uploadUrl,
        supabaseAnonKey: sync.supabaseAnonKey,
        credentials,
      }),
    });
  }

  return {
    db,
    status: () => (sync ? toPowerSyncStatus(db.currentStatus) : NOT_CONFIGURED),
    close: () => db.close(),
  };
}
