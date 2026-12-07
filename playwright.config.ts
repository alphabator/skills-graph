import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { defineConfig } from 'playwright/test';

// E2E runs its own API and Vite servers on spare ports, against a throwaway database,
// so it never touches data/skills-graph.db or a dev server you already have running.
const API_PORT = 3101;
const WEB_PORT = 5183;
const dbDir = join(tmpdir(), 'sg-e2e');

export default defineConfig({
  testDir: 'e2e',
  fullyParallel: false,
  workers: 1,
  reporter: 'list',
  use: { baseURL: `http://127.0.0.1:${WEB_PORT}`, trace: 'retain-on-failure' },
  projects: [{ name: 'chromium', use: { browserName: 'chromium' } }],
  webServer: [
    {
      // Start from an empty database on every run.
      command: `rm -rf "${dbDir}" && tsx server/index.ts`,
      url: `http://127.0.0.1:${API_PORT}/api/skills`,
      env: { API_PORT: String(API_PORT), DB_PATH: join(dbDir, 'skills-graph.db') },
      reuseExistingServer: false,
    },
    {
      command: `vite --port ${WEB_PORT} --strictPort --host 127.0.0.1`,
      url: `http://127.0.0.1:${WEB_PORT}`,
      env: { API_PORT: String(API_PORT) },
      reuseExistingServer: false,
    },
  ],
});
