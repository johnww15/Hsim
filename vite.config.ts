import react from '@vitejs/plugin-react';
import pkg from './package.json' with { type: 'json' };
import { defineConfig } from 'vitest/config';

export default defineConfig({
  plugins: [react()],
  // Shown under Options, so a tester can say which build they played.
  define: { __APP_VERSION__: JSON.stringify(pkg.version) },
  // The @/ alias is written once, in tsconfig.json.
  resolve: { tsconfigPaths: true },
  test: {
    // Simulation tests run without a browser. UI tests opt in to jsdom per file.
    environment: 'node',
    // Browser tests in e2e/ are run by Playwright instead.
    include: ['src/**/*.test.{ts,tsx}'],
    setupFiles: './vitest.setup.ts',
  },
});
