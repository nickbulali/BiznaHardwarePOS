# Shared Edge Function code

Deno modules shared by the Edge Functions: device-JWT auth, permission checks, the Zod
contracts from `packages/contracts`, and the Daraja and eTIMS clients behind interfaces
(`FakeDaraja` / `FakeEtims` in tests). The first function, `powersync-upload`, arrives in Phase 1.
