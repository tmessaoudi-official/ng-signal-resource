import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    environment: 'jsdom',
    globals: true,
    setupFiles: ['./vitest.setup.ts'],
    include: ['projects/**/*.spec.ts', 'projects/**/*.test.ts'],
    coverage: {
      provider: 'v8',
      reporter: ['text', 'html', 'lcov'],
      include: ['projects/ng-signal-resource/src/**'],
      exclude: ['**/*.spec.ts', '**/*.test.ts', '**/public-api.ts'],
    },
  },
});
