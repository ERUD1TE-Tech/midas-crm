// server/index.js — entrypoint. `node server/index.js` to run standalone.
// Not started by `npm run dev`/`npm run build` — this is a separate process
// from the Vite frontend, per docs/CONNECTORS.md's architecture.
import { createApp } from './app.js';
import { assertSafeRole } from './db/pool.js';

// An unreachable database is fine (connector-only use); an unsafe role is not.
try {
  await assertSafeRole();
} catch (err) {
  if (err.message.includes('Row-Level Security')) {
    console.error(err.message);
    process.exit(1);
  }
  console.warn(`Database not reachable, login and message saving will fail: ${err.message}`);
}

const port = process.env.PORT || 8787;
createApp().listen(port, () => {
  console.log(`MIDAS Connect connector server listening on http://localhost:${port}`);
  console.log('Set WHATSAPP_* / SENDGRID_* env vars to activate real adapters — see docs/CONNECTORS.md.');
});
