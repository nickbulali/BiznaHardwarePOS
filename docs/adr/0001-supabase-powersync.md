# 0001 — Supabase as backend, PowerSync for offline sync

- Status: Accepted (fixed stack, AGENTS.md section 2)
- Date: 2026-12-22
- Supersedes: the earlier "0001 — Tech Stack" (NestJS cloud API, self-managed Postgres + Redis)
  and "0003 — Sync Model" (custom outbox + row-version cursor), both removed.

## Context

Hardware stores in Kenya must keep selling through internet outages. The previous scaffold
planned a NestJS cloud API, a self-managed Postgres and Redis, and a hand-written outbox and
pull-cursor sync protocol. That is a large amount of sync and backend code to build and get right.

## Decision

- **Supabase** is the system of record: Postgres with RLS, Auth, Storage, Edge Functions (Deno),
  pg_cron and Supabase Queues. Schema changes are forward-only SQL migrations in `supabase/migrations`.
- **PowerSync** replicates Postgres into SQLite on each branch server, filtered by Sync Streams
  (`powersync/sync-config.yaml`), and queues local writes for upload.
- Uploads go through the `powersync-upload` Edge Function, which validates and applies each CRUD
  transaction atomically via `apply_crud_transaction(jsonb)` (AGENTS.md rule 13).
- No custom outbox tables or sync cursors (rule 5).

### Environments

| Environment        | Supabase                 | PowerSync                                                            |
| ------------------ | ------------------------ | -------------------------------------------------------------------- |
| Local dev / CI     | `supabase start`         | Self-hosted Docker stack in `powersync/docker` (`pnpm powersync:up`) |
| dev, staging, prod | Separate hosted projects | PowerSync Cloud instance per project                                 |

### Replication setup per hosted environment

Run once per hosted project with a generated password (never committed, never in a migration):

```sql
create role powersync_role with replication bypassrls login password '<generated>';
grant select on all tables in schema public to powersync_role;
alter default privileges in schema public grant select on tables to powersync_role;
```

The `powersync` publication itself is created by migration
`20261222132218_powersync_publication.sql`; each synced table is added to it in the migration that
creates it. Local development replicates as the local `postgres` user.

## Consequences

- Far less sync code to own; conflict rules live in one SQL function and `packages/domain/conflicts.ts`.
- Adding a synced column touches a migration, the PowerSync client schema and Sync Streams together (rule 17).
- Postgres `numeric` would sync as text, so money and quantities are integers (ADR 0002).
- Dependence on PowerSync Cloud in production; plan limits checked in Phase 8. Cloud vs
  self-hosting in production is still an open question (AGENTS.md section 12).
