# Roadmap

Mirror of AGENTS.md section 10. Keep both in sync.

## Phase 0 — Foundations (weeks 1–2)

- [x] Init pnpm + Turborepo monorepo with the layout in AGENTS.md section 3
- [x] Shared tsconfig, eslint (incl. import boundaries), prettier, commit hooks (installed on first `pnpm install` after `git init`)
- [ ] `supabase init` ✅; local stack runs ✅ (migrations, seed and pgTAP pass); separate Supabase projects for `dev`, `staging`, `prod` (not created yet)
- [ ] PowerSync: local Docker service pointed at local Supabase ✅ (replicating; branch server connects and syncs with a dev token); PowerSync Cloud dev instance connected to the `dev` project (not created yet)
- [x] Skeletons: branch-server (health route + PowerSync connected status), desktop (Electron main + renderer), owner-web (Supabase login page)
- [ ] CI: install, lint, typecheck, unit tests, `supabase db reset` + `supabase test db`, build (workflow written; first run pending a GitHub remote)
- [x] ADRs: `0001-supabase-powersync.md`, `0002-money-and-quantities.md`, `0003-branch-server-topology.md` (proposed), `0004-electron-desktop.md`; `docs/glossary.md`
- [x] `packages/domain/money.ts` and `quantity.ts` with property tests
- [ ] **Exit:** `pnpm dev` runs all apps against local Supabase + PowerSync; CI green.

## Phase 1 — Data model, auth and sync skeleton (weeks 3–6)

- [ ] Migrations: branches, devices, settings, profiles, roles, permissions, role_permissions, user_branches, user_sessions, audit_logs; RLS helpers and policies
- [ ] Catalogue: categories, brands, units, products, product_variants, variant_units, barcodes, tax_rates, price_tiers, variant_prices, quantity_breaks, branch_price_overrides
- [ ] Parties: customers (tier, credit_limit, KRA PIN), suppliers
- [ ] Inventory core: stock_locations, stock_movements (append-only), stock_levels trigger, stock_alerts
- [ ] PowerSync: database role + `powersync` publication; first Sync Streams (global catalogue, per-branch reference data)
- [ ] `device-register` Edge Function; branch server stores device credentials and connects PowerSync
- [ ] `powersync-upload` Edge Function + `apply_crud_transaction` + `applied_upload_transactions` + `sync_rejections` (master data only for now)
- [ ] Owner web: login, users and roles, catalogue CRUD, customers, suppliers
- [ ] Excel/CSV product import in owner web (validate, preview, commit)
- [ ] `packages/domain/pricing.ts`, `units.ts`, `tax.ts` with property tests
- [ ] **Exit:** a product created in owner web appears on a branch server; a price edited on the branch reaches Postgres; RLS tests pass.

## Phase 2 — Offline checkout MVP (weeks 7–11)

- [ ] Branch server LAN API (Fastify) + WebSocket push to tills; local PIN login
- [ ] FTS5 local search table + barcode lookup; benchmark 30k SKUs < 100 ms
- [ ] Sales schema: sales, sale_lines (snapshots), payments, receipts, returns, return_lines (migrations + PowerSync schema + streams)
- [ ] Shifts: open/close, float, pay-in/out, cash drops, blind close, Z-report
- [ ] Desktop cashier UI: login, scan/search, cart, unit picker, tier pricing, discounts + override, hold/recall, cash tender + change, receipt print, drawer kick, returns, reprint
- [ ] `packages/printing` receipt builder (58/80 mm) with snapshot tests
- [ ] Stock movements on sale/return; local stock-on-hand query; negative-stock alerts
- [ ] Audit logging for voids, discounts, overrides, drawer opens
- [ ] Standalone mode: branch server inside Electron main process
- [ ] **Exit:** a full trading day with the internet unplugged; till and stock reconcile locally.

## Phase 3 — Sync hardening (weeks 10–13)

- [ ] Upload rules for documents and ledgers in `apply_crud_transaction` (ownership, immutability, LWW for master data, `sync_conflicts`)
- [ ] Sync Streams for documents (open + last 90 days) and on-demand history stream
- [ ] Sync status UI on every till (online, pending uploads, last sync, rejections)
- [ ] Rejections and conflicts review screen for managers; alerts to owner
- [ ] Nightly reconciliation job (pg_cron): per-branch totals in Postgres vs totals reported by each branch server
- [ ] New-device bootstrap and branch-server replacement procedure
- [ ] Sync chaos suite in CI
- [ ] **Exit (Gate 1 — offline MVP):** two branch servers with two tills each sell offline for 24 h, reconnect, and Postgres matches every branch to the shilling and the unit.

## Phase 4 — Payments and fiscal (weeks 14–16)

- [ ] `mpesa_transactions`; `mpesa-stk-push`, `mpesa-callback` (public), STK status query; results reach the branch via sync
- [ ] `mpesa-c2b` validation + confirmation; matching to sales; unmatched-payments screen
- [ ] Offline M-Pesa code entry + later verification
- [ ] Split tender; credit tender with limit check
- [ ] eTIMS: Supabase Queue, `etims-worker` on pg_cron, QR and invoice data on receipts, credit notes
- [ ] FakeDaraja / FakeEtims; sandbox end-to-end scripts
- [ ] **Exit:** sandbox M-Pesa and eTIMS pass end to end, including timeouts, duplicates and retries.

## Phase 5 — Inventory and purchasing (weeks 17–20)

- [ ] Purchase orders, GRN (partial receipts), supplier invoices, supplier payments, purchase returns
- [ ] Weighted average cost on receipt; cost history
- [ ] Stock transfers between locations and branches (both branches' streams)
- [ ] Stock takes (scanner-driven count screen, variance approval)
- [ ] Adjustments with reasons and approval
- [ ] Reorder levels + reorder suggestion report → draft PO
- [ ] Barcode label printing (ZPL/TSPL) from product list and GRN
- [ ] Expenses: categories, petty cash from till, receipt upload to Supabase Storage
- [ ] **Exit:** purchase → receive → sell → count cycle gives correct stock and cost on the branch and in Postgres.

## Phase 6 — Hardware-specific selling (weeks 21–23)

- [ ] Quotations / proformas (print/PDF, validity, convert to sale or order slip)
- [ ] Order slips: attendant UI, cashier load-by-number/QR, storekeeper release (full/partial)
- [ ] Deposits and balance-due enforcement
- [ ] Customer ledger, payments with allocation, statements (print/PDF), aging
- [ ] Delivery notes and part deliveries
- [ ] Serial number capture and warranty lookup
- [ ] **Exit:** contractor quoted → credit invoice → part delivery → instalments → correct statement.

## Phase 7 — Owner web and reports (weeks 24–26)

- [ ] Owner web: branch switcher, users/roles/permissions, catalogue, settings, devices (register, revoke)
- [ ] Sales, purchases, expenses, customers, suppliers across branches
- [ ] Reports as SQL views/functions (`security_invoker`) or the `reports` Edge Function
- [ ] Manager report portal in desktop: branch-scoped, local data for the last 90 days, Supabase when online for older periods
- [ ] CSV and PDF export
- [ ] **Exit:** every report matches a hand-checked sample day.

## Phase 8 — Hardening and pilot (weeks 27–30)

- [ ] Code-signed Windows installers (electron-builder), auto-update channel, branch server as a Windows service
- [ ] Backups: Supabase PITR on prod; nightly local copy of the branch SQLite; restore a branch by re-syncing a new device (< 30 min)
- [ ] Data migration tooling (products, customers, opening stock, opening balances)
- [ ] Load test: 30k SKUs, 5 tills, 2,000 sales/day; sync on a poor connection; PowerSync plan limits checked
- [ ] Security review: RLS audit, Edge Function auth, rate limits, dependency audit, secrets scan; 2FA for owners
- [ ] User guides per role; admin runbook (`docs/runbook.md`)
- [ ] Pilot at one store; daily reconciliation checks; bug triage
- [ ] **Exit (Gate 2):** two weeks live at the pilot store with no data loss and an empty `sync_rejections` table.
