import { defineConfig } from 'vitest/config';

// AGENTS.md section 8: packages/domain keeps >= 95 % line coverage.
export default defineConfig({
  test: {
    coverage: {
      provider: 'v8',
      include: ['src/**/*.ts'],
      exclude: ['src/**/*.test.ts'],
      thresholds: { lines: 95 },
    },
  },
});
