import { serve } from '@hono/node-server';
import { createApp } from './app';
import { openDb } from './db/client';

const port = Number(process.env.API_PORT ?? 3001);
const app = createApp(openDb());

// Bind to localhost only: this is a single-user app with no auth.
serve({ fetch: app.fetch, port, hostname: '127.0.0.1' }, (info) => {
  console.log(`API listening on http://127.0.0.1:${info.port}`);
});
