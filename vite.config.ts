import react from '@vitejs/plugin-react';
import { defineConfig } from 'vitest/config';

export default defineConfig({
  plugins: [react()],
  test: {
    // Simulation tests run without a browser. UI tests opt in to jsdom per file.
    environment: 'node',
    setupFiles: './vitest.setup.ts',
  },
});
