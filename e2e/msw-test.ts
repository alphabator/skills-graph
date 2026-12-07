import { defineNetworkFixture, type NetworkFixture } from '@msw/playwright';
import type { AnyHandler } from 'msw';
import { test as base } from 'playwright/test';
import { createSkillApi } from '../src/test/skill-api';

interface Fixtures {
  skillApi: ReturnType<typeof createSkillApi>;
  network: NetworkFixture;
}

/**
 * `test` with the Skills API replaced by MSW handlers for every test.
 * @msw/playwright routes the browser's requests through the handlers using
 * Playwright's own interception, so the app needs no MSW code or worker file.
 * - `skillApi`: a fresh in-memory Skills API (handlers + stored `skills`).
 * - `network`: use `network.use(...)` to override a handler for one test.
 */
export const test = base.extend<Fixtures>({
  skillApi: async ({}, use) => {
    await use(createSkillApi());
  },
  network: [
    async ({ context, skillApi }, use) => {
      const network = defineNetworkFixture({
        context,
        handlers: skillApi.handlers as AnyHandler[],
      });
      await network.enable();
      await use(network);
      await network.disable();
    },
    { auto: true },
  ],
});

export { expect } from 'playwright/test';
