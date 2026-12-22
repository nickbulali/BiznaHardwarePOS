import { Schema } from '@powersync/common';

/**
 * PowerSync client schema for the branch SQLite database.
 *
 * Empty in Phase 0. Phase 1 adds the synced tables (catalogue, parties, inventory),
 * Phase 2 the local-only tables (device document sequences, FTS search).
 * Each table added here needs a matching Supabase migration and Sync Streams change
 * in the same PR (AGENTS.md rule 17). Never declare an `id` column: PowerSync adds it.
 */
export const AppSchema = new Schema({});

export type AppDatabase = (typeof AppSchema)['types'];
