import { defineConfig } from 'vitest/config';

// Tests run in plain Node with no network and no service keys.
export default defineConfig({
  test: {
    environment: 'node',
    include: ['tests/**/*.test.ts', 'tests/**/*.test.tsx'],
  },
});
