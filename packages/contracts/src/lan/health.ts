import { z } from 'zod';

/** PowerSync connection state as reported by the branch server. */
export const powerSyncStatusSchema = z.object({
  /** False when the branch server has no PowerSync endpoint or credentials configured. */
  configured: z.boolean(),
  connected: z.boolean(),
  connecting: z.boolean(),
  hasSynced: z.boolean(),
  /** ISO-8601 UTC timestamp of the last completed sync, or null if never synced. */
  lastSyncedAt: z.iso.datetime().nullable(),
  uploading: z.boolean(),
  downloading: z.boolean(),
});
export type PowerSyncStatus = z.infer<typeof powerSyncStatusSchema>;

/** Response of `GET /health` on the branch server LAN API. */
export const branchHealthSchema = z.object({
  status: z.literal('ok'),
  version: z.string(),
  powersync: powerSyncStatusSchema,
});
export type BranchHealth = z.infer<typeof branchHealthSchema>;
