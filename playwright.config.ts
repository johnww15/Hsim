import { defineConfig, devices } from '@playwright/test';

const url = 'http://localhost:4173';

export default defineConfig({
  testDir: 'e2e',
  use: { baseURL: url, trace: 'retain-on-failure' },
  projects: [{ name: 'chromium', use: devices['Desktop Chrome'] }],
  // Serves what `vite build` produced, which is what players get.
  webServer: {
    command: 'pnpm preview --port 4173 --strictPort',
    url,
    reuseExistingServer: false,
  },
});
