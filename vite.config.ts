import react from '@vitejs/plugin-react';
import { defineConfig } from 'vitest/config';

export default defineConfig({
  plugins: [react()],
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
