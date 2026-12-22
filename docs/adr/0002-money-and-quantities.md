# 0002 — Money and quantities as integers

- Status: Accepted (fixed stack, AGENTS.md section 2)
- Date: 2026-12-22

## Decision

- Money is integer **cents**: `bigint` in Postgres, `INTEGER` in SQLite, `bigint` in TypeScript domain code.
- Quantities are integer **milli-units** (1 unit = 1000): `bigint` everywhere.
- Never floating point or `numeric` for either, including tests.
- Rounding happens only in `packages/domain/money.ts`: half-up to the cent, at line level.

## Why

PowerSync syncs Postgres `numeric` to SQLite as text, which invites float parsing bugs;
`bigint` syncs as an integer. Integer arithmetic keeps totals exact across branches, Postgres and reports.

## Consequences

- Values are formatted only at the UI edge.
- Domain functions use `bigint`; conversions to and from SQLite integers happen at the persistence boundary.
