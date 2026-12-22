import type { PowerSyncStatus } from '@bizna/contracts';
import { cn } from '@bizna/ui';
import { useBranchHealth } from './useBranchHealth';

function describe(powersync: PowerSyncStatus): { label: string; tone: 'ok' | 'warn' } {
  if (!powersync.configured) return { label: 'Sync not configured', tone: 'warn' };
  if (powersync.connected) return { label: 'Online', tone: 'ok' };
  if (powersync.connecting) return { label: 'Connecting…', tone: 'warn' };
  return { label: 'Offline: selling from local data', tone: 'warn' };
}

const nairobiTime = new Intl.DateTimeFormat('en-KE', {
  timeZone: 'Africa/Nairobi',
  dateStyle: 'medium',
  timeStyle: 'short',
});

/** Sync status shown on every till (AGENTS.md rule 32). Pending uploads and rejections: Phase 3. */
export function SyncStatusBar() {
  const state = useBranchHealth();

  if (state.kind !== 'ok') {
    return (
      <footer className="border-t border-slate-200 bg-white px-4 py-2 text-sm">
        <span className="text-red-700">
          {state.kind === 'loading' ? 'Checking branch server…' : 'Branch server unreachable'}
        </span>
      </footer>
    );
  }

  const { powersync } = state.health;
  const { label, tone } = describe(powersync);
  return (
    <footer className="flex gap-6 border-t border-slate-200 bg-white px-4 py-2 text-sm">
      <span className={cn(tone === 'ok' ? 'text-green-700' : 'text-amber-700')}>{label}</span>
      <span className="text-slate-600">
        Last sync:{' '}
        {powersync.lastSyncedAt ? nairobiTime.format(new Date(powersync.lastSyncedAt)) : 'never'}
      </span>
      {powersync.uploading && <span className="text-slate-600">Uploading…</span>}
    </footer>
  );
}
