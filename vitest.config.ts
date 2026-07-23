import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  test: {
    environment:   'jsdom',
    globals:       true,
    setupFiles:    [],
    include:       ['tests/unit/frontend/**/*.test.ts', 'tests/unit/frontend/**/*.spec.ts'],
    coverage: {
      provider:  'v8',
      reporter:  ['text', 'lcov', 'html'],
      include:   ['src/**/*.{ts,tsx}'],
      exclude:   ['src/**/*.d.ts', 'src/main.tsx'],
    },
    reporters: ['verbose'],
  },
});
