# 0003 — One branch server per store

- Status: Proposed. Open question in AGENTS.md section 12: needs human approval.
- Date: 2026-12-22

## Context

Every till must keep working offline. Two shapes are possible with PowerSync:

1. **One branch server per store (current design).** A Node service on the store LAN embeds
   `@powersync/node` and holds the branch's SQLite copy. Tills (Electron) talk only to it over
   HTTP + WebSocket.
2. **Every till is its own PowerSync client.** Simpler to deploy, but tills cannot see each other's
   sales, order slips or stock changes while the internet is down.

## Decision (proposed)

Option 1. The order-slip flow (attendant → cashier → storekeeper) and shared stock-on-hand only
work offline if all tills share one local database. A single-till shop runs the same branch server
inside the Electron main process (standalone mode), so there is one codebase.

## Consequences

- The branch server is a single point of failure in the store: it needs a Windows service, nightly
  local SQLite backups and a fast re-sync procedure (Phase 8, target < 30 min).
- LAN API contracts live in `packages/contracts`; permissions are enforced on the branch server as
  well as in the upload Edge Function and RLS.
- Each branch server is one device account and one PowerSync client, which keeps PowerSync
  connection counts low.
