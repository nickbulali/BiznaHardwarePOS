import type { SyncStatus } from '@powersync/node';
import type { PowerSyncStatus } from '@bizna/contracts';

export const NOT_CONFIGURED: PowerSyncStatus = {
  configured: false,
  connected: false,
  connecting: false,
  hasSynced: false,
  lastSyncedAt: null,
  uploading: false,
  downloading: false,
};

export function toPowerSyncStatus(status: SyncStatus): PowerSyncStatus {
  return {
    configured: true,
    connected: status.connected,
    connecting: status.connecting,
    hasSynced: status.hasSynced ?? false,
    lastSyncedAt: status.lastSyncedAt?.toISOString() ?? null,
    uploading: status.dataFlowStatus.uploading ?? false,
    downloading: status.dataFlowStatus.downloading ?? false,
  };
}
