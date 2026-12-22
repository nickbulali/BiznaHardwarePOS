# Bizna Hardware POS

Offline-first point of sale and back office for hardware stores in Kenya.
Supabase is the backend, PowerSync syncs it to a branch server on each store's LAN, cashiers use an
Electron till, and owners use a web app. **Read [AGENTS.md](AGENTS.md) before working on the code.**

## Requirements

- Node.js 22 LTS (`.nvmrc`) and pnpm 10 (`corepack enable`)
- Docker Desktop (local Supabase and the local PowerSync service)

The Supabase and PowerSync CLIs are dev dependencies: run them with `pnpm exec supabase …` and
`pnpm exec powersync …`.

## First run

```bash
pnpm install
cp .env.example .env                                   # then fill in values from the next steps
cp powersync/docker/.env.example powersync/docker/.env # set PS_DEV_JWT_KEY

pnpm exec supabase start      # prints the local anon key → SUPABASE_ANON_KEY, VITE_SUPABASE_ANON_KEY
pnpm exec supabase db reset   # applies migrations + seed.sql
pnpm powersync:up             # PowerSync service on http://127.0.0.1:8080
pnpm powersync:token          # dev JWT → POWERSYNC_DEV_TOKEN (Phase 0 only)

pnpm dev                      # branch server, desktop till and owner web
```

| App             | URL                                          |
| --------------- | -------------------------------------------- |
| Branch server   | http://127.0.0.1:3100/health                 |
| Owner web       | http://127.0.0.1:5173                        |
| Desktop till    | Electron window (talks to the branch server) |
| Supabase Studio | http://127.0.0.1:54323                       |

Public sign-up is disabled. Create a local owner login in Supabase Studio → Authentication.

## Everyday commands

```bash
pnpm lint && pnpm typecheck && pnpm test   # must pass before a task is done
pnpm exec supabase test db                 # pgTAP: RLS, triggers, SQL functions
pnpm exec supabase migration new <name>    # new forward-only migration
pnpm db:types                              # regenerate packages/contracts/src/database.types.ts
pnpm --filter desktop package              # Windows installer
```

## Layout

See AGENTS.md section 3. In short: `apps/` (branch-server, desktop, owner-web), `packages/`
(domain, contracts, powersync-schema, printing, ui, config, test-utils), `supabase/` (migrations,
Edge Functions, pgTAP tests), `powersync/` (Sync Streams and the local service), `docs/` (ADRs, roadmap).
