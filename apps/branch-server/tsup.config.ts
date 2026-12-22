import { defineConfig } from 'tsup';

// Bundle workspace packages (they ship TypeScript source); keep npm dependencies external,
// notably @powersync/node and better-sqlite3, which load native binaries at runtime.
export default defineConfig({
  entry: ['src/main.ts'],
  format: 'esm',
  platform: 'node',
  target: 'node22',
  clean: true,
  sourcemap: true,
  noExternal: [/^@bizna\//],
});
