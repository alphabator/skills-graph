import { setupWorker } from "msw/browser";
import { test as base } from "vitest";
import { createSkillApi } from "./skill-api";

// One worker for the whole test file. Vitest browser mode runs in a real
// browser, so this is MSW's browser integration (a Service Worker).
const worker = setupWorker();

// MSW throws if start() is called twice, so every test shares one start.
let started: Promise<unknown> | undefined;
const startWorker = () =>
  (started ??= worker.start({ onUnhandledFrame: "error", quiet: true }));

/**
 * `test` with MSW switched on for every test:
 * - `skillApi`: a fresh in-memory Skills API (handlers + stored `skills`).
 * - `worker`: use `worker.use(...)` to override a handler for one test.
 */
export const test = base.extend<{
  skillApi: ReturnType<typeof createSkillApi>;
  worker: typeof worker;
}>({
  skillApi: async ({}, use) => {
    await use(createSkillApi());
  },
  worker: [
    async ({ skillApi }, use) => {
      await startWorker();
      worker.use(...skillApi.handlers);
      await use(worker);
      // Drop this test's handlers and any overrides it added.
      worker.resetHandlers();
    },
    { auto: true },
  ],
});
