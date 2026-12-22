# AGENTS.md — Hardware POS

Instructions for AI coding agents (and humans) building this repository from an empty folder to a production pilot. Read this file in full before every task. If anything here conflicts with a task request, stop and ask.

---

## 1. What we are building

An offline-first point-of-sale and back-office system for **hardware stores** (building materials, tools, electricals, plumbing, paint) in Kenya.

- **Backend: Supabase** — Postgres (system of record), Auth, Row Level Security, Storage, Edge Functions, pg_cron and Queues.
- **Sync: PowerSync** — the PowerSync Service replicates Supabase Postgres into a local SQLite database on each branch, filtered by **Sync Streams**, and uploads local writes back to Supabase through our upload connector.
- Every store runs a **branch server** on its LAN: a Node service that embeds the **PowerSync Node.js SDK** (`@powersync/node`). It holds the branch's SQLite copy, so selling never waits on the internet, and every till in the store shares the same local data even while offline.
- **Cashier, attendant, storekeeper and manager** use an installed **Electron** desktop app that talks only to the branch server over the LAN.
- **Standalone mode:** a single-till shop runs the branch server inside the Electron main process. Same code, one install.
- The **owner (admin)** uses a web app that talks directly to Supabase (online only).
- Payments: cash, **M-Pesa (Safaricom Daraja: STK push + C2B)**, and credit (customer accounts).
- Fiscalisation: **KRA eTIMS** invoice signing.
- Currency KES, timezone `Africa/Nairobi`.

This is a **new, independent codebase and a new Supabase project**. Do not reuse the bar and restaurant POS code or database. Its proven design ideas (UUID keys created on the client, soft deletes, append-only stock ledger, snapshotting prices onto sale lines, branch-device document numbers, permissions as data with RLS helper functions) are adopted on purpose.

### Data flow

```
Owner web ──supabase-js──▶ Supabase (Postgres + RLS, Auth, Storage, Edge Functions)
                                 │  logical replication          ▲
                                 ▼                               │ upload connector → Edge Function
                          PowerSync Service ──Sync Streams──▶ Branch server (@powersync/node, SQLite)
                                                                 ▲
                                          LAN (HTTP + WebSocket) │
                         Cashier / Attendant / Storekeeper / Manager (Electron)
                         + receipt printer, cash drawer, scanner, label printer
```

### Roles

| Role | App | Can do |
|---|---|---|
| `cashier` | Desktop | Sell, take payments, returns (with approval rules), open/close own shift, view own sales |
| `attendant` | Desktop / tablet | Create quotations and order slips; cannot take payment |
| `storekeeper` | Desktop | Receive goods (GRN), release paid order slips, stock takes, transfers, print labels |
| `manager` | Desktop | Everything in the branch: catalogue, prices, purchases, suppliers, expenses, stock control, credit customers, approvals, branch reports |
| `owner` | Web | Everything, all branches: users, roles, permissions, catalogue, sales, purchases, expenses, all reports, settings |

Permissions are data (`permissions`, `role_permissions`), never hard-coded role-name checks, except `owner`, which bypasses all checks. The same permission codes are enforced in three places: RLS (owner web), the upload Edge Function (branch writes), and the branch server (till UI).

### Hardware-store specifics (do not forget these)

- Large catalogues (5k–30k SKUs), barcode-first. Product search must return in < 100 ms on the branch server.
- **Units of measure with conversions.** Stock is held in a base unit per variant; items may be sold or bought in other units (kg, piece, box of 100, metre, roll of 100 m, bag, carton).
- **Price tiers** (retail, wholesale, contractor) and **quantity breaks**.
- **Credit customers** with credit limits, statements, aging, part payments.
- **Quotations / proformas** that convert to sales.
- **Order-slip flow:** attendant creates slip → customer pays at cashier → storekeeper releases goods.
- **Deliveries** with delivery notes and part deliveries.
- **Serial numbers and warranties** for tools and appliances.
- **Barcode label printing** for unlabelled stock.

---

## 2. Tech stack (fixed unless an ADR changes it)

| Concern | Choice |
|---|---|
| Monorepo | pnpm workspaces + Turborepo |
| Language | TypeScript, `strict: true`, no `any` (use `unknown` + narrowing); SQL for Supabase migrations and functions |
| Runtime | Node 22 LTS (branch server, Electron main); Deno (Supabase Edge Functions) |
| Backend | Supabase: Postgres, Auth, RLS, Storage, Edge Functions, pg_cron, Supabase Queues (pgmq) |
| Migrations | Supabase CLI (`supabase/migrations/*.sql`), plain SQL, one forward-only file per change |
| Sync | PowerSync Service (PowerSync Cloud in production; self-hosted Docker image for local dev/CI) with Sync Streams |
| Branch server | Node + Fastify + `@powersync/node` (better-sqlite3 driver) |
| Local query layer | PowerSync client schema + `@powersync/drizzle-driver` for typed queries |
| Desktop app | Electron + React 18 + Vite (renderer); branch server code can run in the main process (standalone mode) |
| Owner web | React 18 + Vite + TanStack Router + TanStack Query + `@supabase/supabase-js` |
| UI | Tailwind CSS + shadcn/ui in `packages/ui` |
| Validation / contracts | Zod (shared package), also imported by Edge Functions |
| Money | Integer **cents** (`bigint` in Postgres → `INTEGER` in SQLite); format only at the UI edge |
| Quantities | Integer **milli-units** (1 unit = 1000); never floats |
| IDs | UUID (v7 preferred) generated where the row is created; column named `id`, type `uuid` in Postgres, `text` in PowerSync |
| Generated types | `supabase gen types typescript` → `packages/contracts/src/database.types.ts` |
| Tests | Vitest, pgTAP (`supabase test db`) for RLS and SQL functions, Playwright (e2e) |
| Logging | Pino (branch server, Electron main); Sentry for errors; Supabase logs for Edge Functions |
| Packaging | electron-builder + electron-updater (Windows first, code-signed); branch server as a Windows service |

Why integer cents: Postgres `numeric` syncs to SQLite as text through PowerSync, which invites float parsing bugs; `bigint` syncs as an integer.
Why Electron, not Tauri: the PowerSync Tauri SDK is alpha; the Node.js SDK is stable and has an official Electron main-process example.

Changing anything in this table requires an ADR in `docs/adr/` approved by the human.

---

## 3. Repository layout

```
/
├─ AGENTS.md                    ← this file
├─ README.md
├─ docs/
│  ├─ adr/                      ← architecture decision records (0001-*.md)
│  ├─ roadmap.md                ← phase checklist (mirror of section 10)
│  ├─ glossary.md
│  └─ hardware.md               ← tested printers, scanners, label printers
├─ supabase/                    ← Supabase CLI project
│  ├─ config.toml
│  ├─ migrations/               ← SQL: tables, RLS, functions, triggers, publication
│  ├─ functions/                ← Edge Functions (Deno)
│  │  ├─ _shared/               ← auth, permission checks, Zod contracts, Daraja + eTIMS clients
│  │  ├─ powersync-upload/      ← applies branch CRUD batches
│  │  ├─ device-register/       ← issues device accounts
│  │  ├─ mpesa-stk-push/
│  │  ├─ mpesa-callback/        ← STK result (public)
│  │  ├─ mpesa-c2b/             ← C2B validation + confirmation (public)
│  │  ├─ etims-worker/          ← drains the eTIMS queue (pg_cron)
│  │  └─ reports/               ← heavy report queries for owner web
│  ├─ seed.sql
│  └─ tests/                    ← pgTAP tests (RLS, ledger triggers, apply_crud)
├─ powersync/
│  ├─ sync-config.yaml          ← Sync Streams definitions
│  └─ docker/                   ← self-hosted PowerSync service for local dev/CI
├─ apps/
│  ├─ branch-server/            ← Fastify LAN API + PowerSync client + print and M-Pesa relay
│  ├─ desktop/                  ← Electron: main (standalone branch server, printing, updates) + renderer (React, role-based routes)
│  └─ owner-web/                ← React SPA on supabase-js
├─ packages/
│  ├─ domain/                   ← pure business logic: pricing, tax, units, totals, stock rules. NO I/O.
│  ├─ contracts/                ← Zod schemas, generated Supabase types, LAN API types, upload op types
│  ├─ powersync-schema/         ← PowerSync client schema (tables, indexes, local-only tables) + Drizzle bindings
│  ├─ printing/                 ← ESC/POS receipt builder, ZPL/TSPL label builder
│  ├─ ui/                       ← shared React components, design tokens
│  ├─ config/                   ← eslint, tsconfig, tailwind presets
│  └─ test-utils/               ← factories, fake clock, FakeDaraja, FakeEtims, PowerSync test harness
├─ infra/
│  └─ docker-compose.yml        ← PowerSync service (+ its storage) pointed at local Supabase
└─ .github/workflows/           ← CI
```

Dependency direction (enforced by eslint `import/no-restricted-paths`):

```
apps/*  →  packages/powersync-schema, packages/printing, packages/ui
        →  packages/contracts  →  packages/domain
supabase/functions/_shared may import packages/domain and packages/contracts (bundled for Deno).
packages/domain imports nothing from the repo.
```

---

## 4. Commands

```bash
pnpm install
supabase start                    # local Postgres, Auth, Storage, Edge runtime
pnpm powersync:up                 # local PowerSync service (docker) against local Supabase
pnpm dev                          # branch-server + desktop (electron) + owner-web
supabase db reset                 # re-apply migrations + seed.sql
supabase migration new <name>     # new migration file
pnpm db:types                     # regenerate packages/contracts/src/database.types.ts
supabase functions serve          # run Edge Functions locally
pnpm lint                         # eslint + prettier check
pnpm typecheck
pnpm test                         # unit + integration (Vitest)
supabase test db                  # pgTAP: RLS, triggers, SQL functions
pnpm test:e2e                     # Playwright
pnpm test:sync                    # offline/reconnect chaos suite
pnpm --filter desktop package     # build Windows installer
```

If a command above does not exist yet, creating it is part of Phase 0.

---

## 5. Non-negotiable rules

### 5.1 Data and money
1. Money is integer cents (`bigint`). Quantities are integer milli-units (`bigint`). **Never use floating point or `numeric` for either**, including in tests. Rounding happens only in `packages/domain/money.ts`, half-up to the cent, at line level.
2. Prices are **VAT-inclusive** by default; tax is extracted per line using the line's tax rate snapshot.
3. Every sale line **snapshots** item name, SKU, unit, unit price, unit cost, tax rate and eTIMS tax code. Reports read snapshots, never the current catalogue.
4. Every table that PowerSync syncs has a primary key column named `id` of type `uuid`, generated by the creator (branch server, desktop or owner web). No serial/identity keys on synced tables.
5. Every synced table has: `id`, `branch_id` (where applicable), `created_at`, `updated_at`, `deleted_at`, `origin_device_id`. Do **not** add custom sync cursors or outbox tables: PowerSync handles download checkpoints and the upload queue.
6. Deletes are soft (`deleted_at`). Hard deletes are forbidden on business tables; the only hard deletes are PowerSync's own internals.
7. **Ledgers are append-only:** `stock_movements`, `payments`, `customer_ledger_entries`, `cash_movements`, `audit_logs`. Corrections are new reversing rows. Postgres triggers block UPDATE/DELETE on them (as in the restaurant schema). Balances (`stock_levels`, customer balance, shift expected cash) are derived.
8. Document numbers: `{BRANCH}-{DEVICE}-{TYPE}{seq}` e.g. `MAIN-T2-S004512` (S sale, Q quote, O order slip, R return, P purchase order, G GRN, D delivery). The sequence is per device and kept in a local-only PowerSync table, so offline devices never clash. A unique index in Postgres backs it.
9. Timestamps are stored in UTC (`timestamptz` → ISO text in SQLite); business date is computed in `Africa/Nairobi`.

### 5.2 Offline and sync (PowerSync)
10. The branch server must perform **every till operation with the internet down** except M-Pesa STK push, eTIMS signing and cross-branch live stock. Each has a defined offline fallback (6.4, 6.5).
11. **Reads:** apps read only from local SQLite via the branch server. Never call Supabase from a till for data the branch already syncs.
12. **Writes:** all branch writes go into local SQLite through the PowerSync client, inside `writeTransaction` when they touch more than one table (e.g. sale + lines + payments + stock movements). PowerSync records them in its upload queue.
13. **Upload connector:** `uploadData()` in `apps/branch-server/src/sync/connector.ts` takes one CRUD transaction at a time (`getNextCrudTransaction`) and POSTs it to the `powersync-upload` Edge Function. The function:
    - authenticates the device JWT and resolves its branch;
    - validates every op with Zod and the permission of the staff member recorded on the row;
    - applies the whole transaction atomically through the SQL function `apply_crud_transaction(jsonb)` (service role, `security definer`);
    - is idempotent: the transaction's client id is stored in `applied_upload_transactions`; a replay returns success without reapplying;
    - on a **permanent** validation failure, writes the payload and reason to `sync_rejections`, returns success so the queue is not blocked forever, and raises an alert to the manager and owner. On a **temporary** failure (network, 5xx), it returns an error so PowerSync retries.
14. **Conflict rules** live in `apply_crud_transaction` and `packages/domain/conflicts.ts`, nowhere else:
    - Ledger tables: insert-only; an UPDATE or DELETE op on them is a permanent rejection.
    - Documents (sales, quotes, order slips, purchases) belong to the branch that created them; only that branch may change them; once `completed` they are immutable except through reversing documents.
    - Master data (products, prices, customers, suppliers): last-writer-wins by `updated_at`; the losing row is copied to `sync_conflicts` for review.
    - After upload, server state wins: whatever Postgres holds syncs back down and replaces the local row.
15. **Sync Streams** (`powersync/sync-config.yaml`) decide what each branch downloads. They mirror RLS and are reviewed together with it:
    - global, auto-subscribed: catalogue, units, tax rates, price tiers, roles, permissions, settings;
    - per branch (resolved from `devices.auth_user_id = auth.user_id()`): staff of that branch, customers, suppliers, stock levels and movements, open documents, and closed documents from the last 90 days;
    - on demand: older documents (e.g. a return against a year-old sale) via a parameterised stream when online.
    Never sync data a branch is not allowed to see. Never sync whole-history tables to every device.
16. **Stock on hand locally** = `stock_levels` synced from Postgres + local `stock_movements` not yet reflected there, computed in one query in `packages/powersync-schema/queries/stock.ts`. Negative stock is allowed (two offline tills, or a till and another branch's transfer) but always raises a `stock_alerts` row.
17. PowerSync's client schema is not a migration system: adding a column means a Supabase migration **and** a `packages/powersync-schema` change **and** a Sync Streams change, in the same PR. Removing a column is two releases: stop using it, then drop it.
18. Never ship Supabase service-role keys, Daraja keys or eTIMS keys inside desktop apps or the branch server. The branch server holds only its own device credentials (OS credential store) and the public anon key.

### 5.3 Security
19. **RLS on every table** in `public`, enabled in the same migration that creates the table. Use helper functions (`current_profile_id()`, `is_owner()`, `has_permission(code)`, `has_branch_access(branch_id)`) as in the restaurant schema. Every policy has a pgTAP test, including a denied case.
20. **Identities:**
    - Owners and managers using the web sign in with Supabase Auth (email + password; 2FA for owners in Phase 8).
    - Each branch server/device has its own Supabase Auth user (a *device account*) created by `device-register`; its JWT is what PowerSync and Edge Functions see.
    - Staff at tills sign in locally to the branch server with a PIN; the staff member's `profile_id` is written on every row they create (`created_by`, `cashier_id`…) and checked again by `powersync-upload`.
21. Passwords are handled by Supabase Auth. PINs (4–6 digits): argon2id hashes synced to the branch, rate-limited, lock after 5 failures.
22. Manager override (voids, discounts above limit, price changes at till, returns without receipt, opening drawer with no sale) requires a manager PIN and writes an `audit_logs` row with old/new data and reason.
23. Public Edge Functions (`mpesa-callback`, `mpesa-c2b`) verify the source (IP allow-list and shared secret in the callback URL), validate the body, and are idempotent on `CheckoutRequestID` / `TransID`. All other functions require a valid JWT.
24. No secrets in git. Use `supabase/.env` and app `.env` files (gitignored) with `.env.example` dummies; production secrets via `supabase secrets set`.
25. Validate every input with Zod at each boundary (LAN API, Edge Functions). SQL only through parameterised queries, Drizzle, supabase-js or SQL functions; never string-built SQL.

### 5.4 Code
26. Business rules go in `packages/domain` as pure functions with unit tests, shared by the branch server, Edge Functions and the apps. Handlers only validate, authorise, call domain, persist.
27. Database-level invariants (ledger immutability, unique document numbers, cached balances) are enforced in Postgres too: the branch is not the only writer.
28. Shared request/response shapes live in `packages/contracts`. Apps never redefine them; `database.types.ts` is generated, never hand-edited.
29. No new runtime dependency without a one-line justification in the PR description.
30. Functions do one thing; files stay under ~300 lines; no dead or commented-out code.
31. Errors: typed domain errors (`InsufficientCreditError`, `PriceBelowCostError`…), mapped to HTTP codes in one place per app.
32. UI: every till screen is fully usable by keyboard and barcode scanner; target 1366×768; no action needs more than one confirmation dialog. Show sync status (online/offline, pending uploads, last sync, rejections) on every till.

---

## 6. Domain rules

### 6.1 Catalogue and units
- `products` → one or more `product_variants` (size/colour/gauge). SKU, barcode(s), cost and stock live on the variant.
- Each variant has a `base_unit_id` (the stock unit) and zero or more `variant_units` with `factor_to_base` (box of 100 = 100 pieces; roll = 100 m) and an optional own barcode and price.
- Selling 2 boxes of a 100-piece variant writes a stock movement of −200 pieces (−200 000 milli-units).
- `units.allow_decimal` controls fractional quantities (kg, metre: yes; piece: no).
- Product search: an FTS5 virtual table maintained by the branch server as a local-only table, rebuilt after catalogue sync batches (PowerSync views cannot carry FTS triggers).

### 6.2 Pricing
Price resolution order (implemented once in `packages/domain/pricing.ts`):
1. Manual price override at till (permission `sales.price_override`; below cost needs `sales.sell_below_cost`).
2. Customer-specific price.
3. Quantity-break price for the customer's tier and unit.
4. Tier price (retail / wholesale / contractor) for the unit.
5. Branch override of the retail price.
6. Variant retail price for the unit.

Discounts: line or bill, percent or fixed, capped per role (`settings.max_discount_pct.<role>`); above cap → manager override.

### 6.3 Sales documents and flows

| Document | States |
|---|---|
| Quotation | `draft → sent → accepted → converted` / `expired` / `cancelled` |
| Order slip | `open → paid → released` (full or partial) / `cancelled` |
| Sale (invoice/receipt) | `open → completed` / `voided` (void only same shift, with override) |
| Return / credit note | `draft → completed` (references original sale line; restock flag) |
| Delivery note | `pending → partially_delivered → delivered` |

- **Counter sale:** scan → pay → receipt → stock out.
- **Order slip:** attendant builds slip (no stock movement) → cashier loads slip by number/QR, takes payment → sale created → storekeeper releases → stock moves out. Works offline because all three use the same branch server.
- **Credit sale:** allowed only if `customer.balance + sale.total <= credit_limit` (balance as known locally) or manager override; writes a debit to `customer_ledger_entries`. Customer payments write credits, allocated oldest-invoice-first unless allocated manually. A customer buying at two branches offline can exceed the limit; the owner sees it in the overdue/over-limit report.
- **Deposit:** partial payment on an order slip or quote; balance due before release.
- **Serials:** variants with `track_serials` require a serial per unit at sale; serial + sale + warranty end date are stored.

### 6.4 Payments
- Methods: `cash`, `mpesa`, `credit`, `card` (manual reference), `bank_transfer`. Split tender allowed.
- **M-Pesa online:** branch server calls the `mpesa-stk-push` Edge Function (device JWT) → function calls Daraja and inserts a `mpesa_transactions` row (`pending`) → Daraja calls `mpesa-callback` → row updated to `success`/`failed` → PowerSync syncs the row to the branch within seconds → branch server records the payment. Timeout 90 s, then the function queries STK status.
- **M-Pesa offline:** cashier enters the M-Pesa confirmation code and amount; payment saved as `mpesa` with `verification_status = 'unverified'`; after upload, a database function matches it to a C2B confirmation and marks it `verified`, or flags it on the unmatched-payments screen.
- **C2B:** `mpesa-c2b` stores every confirmation; unmatched ones sync to the branch so a cashier can attach them to a sale.
- All Daraja calls go through `supabase/functions/_shared/daraja.ts` behind an interface; tests use `FakeDaraja`.

### 6.5 eTIMS
- Every completed sale and credit note enqueues a message on the `etims` Supabase Queue (trigger on insert). `etims-worker`, run by pg_cron every minute, signs pending invoices and writes the invoice number, CU serial and QR data back onto the `receipts` row, which syncs to the branch for reprints.
- Offline or unsigned: the receipt prints "eTIMS pending" and offers a reprint once signed. Confirm current KRA offline-invoicing rules before Phase 4 and record them in an ADR.
- The client sits behind an `EtimsClient` interface with `FakeEtims` for tests. Tax codes are data in `tax_rates.etims_code`.

### 6.6 Inventory
- `stock_movements.movement_type`: `opening, purchase_receipt, purchase_return, sale, sale_void, return, adjustment, transfer_out, transfer_in, stock_take, release`.
- A Postgres trigger maintains `stock_levels` (quantity + weighted average cost per variant per location) from the ledger, as in the restaurant schema.
- Cost method: weighted average, recalculated on `purchase_receipt` and `opening`.
- Stock takes freeze expected quantities at start; variances post as one `stock_take` movement per variant on approval.
- Transfers: `draft → in_transit → received`; `transfer_out` posts on dispatch at the sending branch, `transfer_in` on receipt at the receiving branch. Both branches see the transfer through their Sync Streams.

### 6.7 Till control
- One open shift per user per device. Opening float, pay-ins, pay-outs, cash drops, blind close (cashier counts before seeing expected), Z-report printed and stored.

---

## 7. Printing and hardware
- Receipts: ESC/POS over USB or network, 58 mm and 80 mm, built by `packages/printing/receipt.ts` from a `ReceiptModel` (pure data → bytes). Cash drawer kick via printer pulse.
- Labels: ZPL and TSPL builders for 40×30 mm and 50×25 mm labels with Code128/EAN-13.
- Scanners: HID keyboard wedge; the till detects fast keystroke bursts ending in Enter. No scanner drivers.
- Network printers are driven by the branch server; USB printers by the Electron main process. Keep `docs/hardware.md` current.

---

## 8. Testing requirements

- `packages/domain`: ≥ 95 % line coverage; property-based tests (fast-check) for pricing, tax extraction, unit conversion and rounding.
- **pgTAP** (`supabase test db`): every RLS policy (allowed and denied), ledger immutability triggers, `stock_levels` trigger, `apply_crud_transaction` (valid batch, replay, invalid op, ownership violation).
- Edge Functions: unit tests with Deno test for each function, using `FakeDaraja` / `FakeEtims`; contract tests that the branch's upload payloads match the function's Zod schema.
- Branch server: integration tests against a real local Supabase + local PowerSync service (Docker in CI); no mocked database.
- **Sync chaos suite** (`pnpm test:sync`), required from Phase 3: 2–3 branch servers with 2 tills each, random offline windows, killed processes mid-upload, duplicate uploads, catalogue edits while branches are offline. Assert Postgres and every branch agree on sales totals, stock per variant, customer balances and payment totals, and `sync_rejections` is empty for valid scenarios.
- e2e (Playwright, Electron + owner web): counter sale cash, counter sale M-Pesa (fake), order-slip flow, credit sale + payment, return, shift close, purchase → GRN → sale, owner sees the sale after sync.
- A bug fix starts with a failing test that reproduces it.

---

## 9. How to work (agent workflow)

1. **Pick one task** from the current phase in section 10 (or the one the human assigns). Do not start the next phase until the current phase's exit criteria pass.
2. **Plan first.** State in a short note: files to touch, migrations, RLS policies, Sync Streams and PowerSync schema changes, tests to add, open questions. If the task touches money, stock, sync or permissions, list the section-5 rules it must respect.
3. **Small changes.** One concern per branch/PR, ideally < 400 changed lines. Branch name `phase-N/short-task-name`.
4. **Schema changes** = new Supabase migration (tables + RLS + publication membership) + `pnpm db:types` + `packages/powersync-schema` + `powersync/sync-config.yaml` + seed, in one PR. Never edit an applied migration.
5. **Write tests with the code**, then run `pnpm lint && pnpm typecheck && pnpm test && supabase test db` (and `pnpm test:sync` from Phase 3). All must pass before you say a task is done.
6. **Update docs** touched by the change: this file (if a rule changed — needs human approval), `docs/roadmap.md` checkboxes, ADRs, `docs/hardware.md`.
7. **Commit messages:** Conventional Commits (`feat(sales): add quantity-break pricing`).
8. **When unsure, ask.** Never invent business rules, tax rates, KRA, Safaricom, Supabase or PowerSync behaviour. Check the official docs; leave a `// TODO(question): …` and list it in your summary.
9. **Never:** disable tests, lint rules or RLS to get green; use floats or `numeric` for money; hard-delete business rows; put the service-role key anywhere but Edge Function secrets; bypass permission checks "temporarily"; edit generated files by hand; write to Supabase directly from a till instead of through PowerSync.

### Definition of done (every task)
- [ ] Code follows sections 5–7
- [ ] Tests added and passing; coverage not reduced
- [ ] Works with the internet down (if it is a till feature) and syncs correctly afterwards
- [ ] RLS, Sync Streams and upload validation updated together and tested
- [ ] Audit log written for sensitive actions
- [ ] Migration, generated types, PowerSync schema and seed updated
- [ ] Docs and roadmap checkbox updated
- [ ] Summary lists what changed, how it was tested, open questions

---

## 10. Build plan (phases and tasks)

Estimated for one developer + agent: ~28–30 weeks. Keep `docs/roadmap.md` in sync with these checkboxes.

### Phase 0 — Foundations (weeks 1–2)
- [ ] Init pnpm + Turborepo monorepo with the layout in section 3
- [ ] Shared tsconfig, eslint (incl. import boundaries), prettier, commit hooks
- [ ] `supabase init`; local stack runs; separate Supabase projects for `dev`, `staging`, `prod`
- [ ] PowerSync: local Docker service pointed at local Supabase; PowerSync Cloud dev instance connected to the `dev` project
- [ ] Skeletons: branch-server (health route + PowerSync connected status), desktop (Electron hello, main + renderer), owner-web (Supabase login page)
- [ ] CI: install, lint, typecheck, unit tests, `supabase db reset` + `supabase test db`, build
- [ ] ADRs: `0001-supabase-powersync.md`, `0002-money-and-quantities.md`, `0003-branch-server-topology.md`, `0004-electron-desktop.md`; `docs/glossary.md`
- [ ] `packages/domain/money.ts` and `quantity.ts` with property tests
- **Exit:** `pnpm dev` runs all apps against local Supabase + PowerSync; CI green.

### Phase 1 — Data model, auth and sync skeleton (weeks 3–6)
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
- **Exit:** a product created in owner web appears on a branch server; a price edited on the branch reaches Postgres; RLS tests pass.

### Phase 2 — Offline checkout MVP (weeks 7–11)
- [ ] Branch server LAN API (Fastify) + WebSocket push to tills; local PIN login
- [ ] FTS5 local search table + barcode lookup; benchmark 30k SKUs < 100 ms
- [ ] Sales schema: sales, sale_lines (snapshots), payments, receipts, returns, return_lines (migrations + PowerSync schema + streams)
- [ ] Shifts: open/close, float, pay-in/out, cash drops, blind close, Z-report
- [ ] Desktop cashier UI: login, scan/search, cart, unit picker, tier pricing, discounts + override, hold/recall, cash tender + change, receipt print, drawer kick, returns, reprint
- [ ] `packages/printing` receipt builder (58/80 mm) with snapshot tests
- [ ] Stock movements on sale/return; local stock-on-hand query; negative-stock alerts
- [ ] Audit logging for voids, discounts, overrides, drawer opens
- [ ] Standalone mode: branch server inside Electron main process
- **Exit:** a full trading day with the internet unplugged; till and stock reconcile locally.

### Phase 3 — Sync hardening (weeks 10–13)
- [ ] Upload rules for documents and ledgers in `apply_crud_transaction` (ownership, immutability, LWW for master data, `sync_conflicts`)
- [ ] Sync Streams for documents (open + last 90 days) and on-demand history stream
- [ ] Sync status UI on every till (online, pending uploads, last sync, rejections)
- [ ] Rejections and conflicts review screen for managers; alerts to owner
- [ ] Nightly reconciliation job (pg_cron): per-branch totals in Postgres vs totals reported by each branch server
- [ ] New-device bootstrap and branch-server replacement procedure
- [ ] Sync chaos suite in CI
- **Exit (Gate 1 — offline MVP):** two branch servers with two tills each sell offline for 24 h, reconnect, and Postgres matches every branch to the shilling and the unit.

### Phase 4 — Payments and fiscal (weeks 14–16)
- [ ] `mpesa_transactions`; `mpesa-stk-push`, `mpesa-callback` (public), STK status query; results reach the branch via sync
- [ ] `mpesa-c2b` validation + confirmation; matching to sales; unmatched-payments screen
- [ ] Offline M-Pesa code entry + later verification
- [ ] Split tender; credit tender with limit check
- [ ] eTIMS: Supabase Queue, `etims-worker` on pg_cron, QR and invoice data on receipts, credit notes
- [ ] FakeDaraja / FakeEtims; sandbox end-to-end scripts
- **Exit:** sandbox M-Pesa and eTIMS pass end to end, including timeouts, duplicates and retries.

### Phase 5 — Inventory and purchasing (weeks 17–20)
- [ ] Purchase orders, GRN (partial receipts), supplier invoices, supplier payments, purchase returns
- [ ] Weighted average cost on receipt; cost history
- [ ] Stock transfers between locations and branches (both branches' streams)
- [ ] Stock takes (scanner-driven count screen, variance approval)
- [ ] Adjustments with reasons and approval
- [ ] Reorder levels + reorder suggestion report → draft PO
- [ ] Barcode label printing (ZPL/TSPL) from product list and GRN
- [ ] Expenses: categories, petty cash from till, receipt upload to Supabase Storage
- **Exit:** purchase → receive → sell → count cycle gives correct stock and cost on the branch and in Postgres.

### Phase 6 — Hardware-specific selling (weeks 21–23)
- [ ] Quotations / proformas (print/PDF, validity, convert to sale or order slip)
- [ ] Order slips: attendant UI, cashier load-by-number/QR, storekeeper release (full/partial)
- [ ] Deposits and balance-due enforcement
- [ ] Customer ledger, payments with allocation, statements (print/PDF), aging
- [ ] Delivery notes and part deliveries
- [ ] Serial number capture and warranty lookup
- **Exit:** contractor quoted → credit invoice → part delivery → instalments → correct statement.

### Phase 7 — Owner web and reports (weeks 24–26)
- [ ] Owner web: branch switcher, users/roles/permissions, catalogue, settings, devices (register, revoke)
- [ ] Sales, purchases, expenses, customers, suppliers across branches
- [ ] Reports as SQL views/functions (`security_invoker`) or the `reports` Edge Function: sales (by day/branch/cashier/category), profit, stock on hand & valuation, slow/fast movers, supplier, customer aging, cashier variance, voids & discounts, user logs, trends
- [ ] Manager report portal in desktop: branch-scoped, from local data for the last 90 days, from Supabase when online for older periods
- [ ] CSV and PDF export
- **Exit:** every report matches a hand-checked sample day.

### Phase 8 — Hardening and pilot (weeks 27–30)
- [ ] Code-signed Windows installers (electron-builder), auto-update channel, branch server as a Windows service
- [ ] Backups: Supabase PITR on prod; nightly local copy of the branch SQLite; restore a branch by re-syncing a new device (< 30 min)
- [ ] Data migration tooling (products, customers, opening stock, opening balances)
- [ ] Load test: 30k SKUs, 5 tills, 2,000 sales/day; sync on a poor connection; PowerSync plan limits checked
- [ ] Security review: RLS audit, Edge Function auth, rate limits, dependency audit, secrets scan; 2FA for owners
- [ ] User guides per role; admin runbook (`docs/runbook.md`)
- [ ] Pilot at one store; daily reconciliation checks; bug triage
- **Exit (Gate 2):** two weeks live at the pilot store with no data loss and an empty `sync_rejections` table.

---

## 11. Glossary

| Term | Meaning |
|---|---|
| Branch server | Node service on a store's LAN running the PowerSync client; holds that branch's SQLite and serves the tills |
| Device account | Supabase Auth user that represents one branch server or device; its JWT authorises sync and Edge Function calls |
| PowerSync Service | Replicates Supabase Postgres to client SQLite databases according to Sync Streams |
| Sync Streams | YAML-defined queries deciding which rows each client downloads |
| Upload queue | PowerSync's local record of writes waiting to be sent to Supabase |
| Upload connector | Branch-server code that sends queued writes to the `powersync-upload` Edge Function |
| Sync rejection | An uploaded write the backend refused permanently; stored for review |
| Tier | Price list for a customer class: retail, wholesale, contractor |
| Base unit | The unit a variant's stock is counted in |
| Order slip | Unpaid order created by an attendant, paid at the cashier, released by the storekeeper |
| GRN | Goods received note — records stock arriving from a supplier |
| Z-report | End-of-shift till summary |
| STK push | M-Pesa prompt sent to the customer's phone |
| C2B | Customer-initiated M-Pesa payment to the paybill/till |
| eTIMS | KRA electronic tax invoice management system |

---

## 12. Open questions (resolve with the human, then move into the rules above)

- Branch topology: one branch server per store (current design, tills share data offline) vs every till as its own PowerSync client (simpler, but tills cannot see each other's sales or order slips while offline).
- PowerSync Cloud plan vs self-hosting the PowerSync Service in production.
- Price tiers and who may change prices at the pilot store.
- Is the storekeeper release step used at the pilot store?
- How many days of closed documents each branch keeps locally (default 90).
- Existing data to import and its format.
- KRA eTIMS offline-invoicing limits (record in an ADR before Phase 4).