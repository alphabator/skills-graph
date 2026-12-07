import { playwright } from '@vitest/browser-playwright';
import { msw } from 'msw/vite';
import { defineConfig, mergeConfig } from 'vitest/config';
import viteConfig from './vite.config.ts';

export default mergeConfig(
  viteConfig,
  defineConfig({
    test: {
      projects: [
        {
          extends: true,
          test: {
            name: 'node',
            environment: 'node',
            include: ['server/**/*.test.ts', 'shared/**/*.test.ts'],
          },
        },
        {
          extends: true,
          // Serves /mockServiceWorker.js to the test browser (dev server only, never in builds).
          plugins: [msw({ mode: 'worker-only' })],
          test: {
            name: 'browser',
            include: ['src/**/*.test.{ts,tsx}'],
            browser: {
              enabled: true,
              // Headless by default; run `HEADED=1 npm test` to watch the browser.
              headless: !process.env.HEADED,
              provider: playwright(),
              instances: [{ browser: 'chromium' }],
            },
          },
        },
      ],
    },
  }),
);
