# 0004 — Electron for the desktop till

- Status: Accepted (fixed stack, AGENTS.md section 2)
- Date: 2026-12-22
- Supersedes: the Tauri desktop shell in the earlier scaffold (removed).

## Decision

The till is an Electron app (React 18 + Vite renderer, built with electron-vite, packaged with
electron-builder for Windows first).

## Why

- The PowerSync Tauri SDK is alpha; the Node.js SDK (`@powersync/node`) is stable and has an
  official Electron main-process example.
- Standalone mode needs the branch server (Node + `@powersync/node` + better-sqlite3) to run inside
  the desktop app; Electron's main process is Node, so it is the same code.

## Consequences

- Larger installer than Tauri.
- `better-sqlite3` must be rebuilt for Electron's Node ABI when standalone mode lands (Phase 2).
- The renderer is sandboxed (`contextIsolation`, `sandbox`, no Node integration) and talks to the
  branch server over HTTP; hardware access (USB printers) goes through the main process via the preload bridge.
