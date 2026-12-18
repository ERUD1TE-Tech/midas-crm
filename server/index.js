// server/index.js — entrypoint. `node server/index.js` to run standalone.
// Not started by `npm run dev`/`npm run build` — this is a separate process
// from the Vite frontend, per docs/CONNECTORS.md's architecture.
import { createApp } from './app.js';
import { startOutlookSync } from './outlook-sync.js';
import { closePool } from './db/pool.js';

const port = process.env.PORT || 8787;
const server = createApp().listen(port, () => {
  startOutlookSync();
  console.log(`MIDAS Connect server listening on port ${port}`);
});

server.requestTimeout = 30_000;
server.headersTimeout = 15_000;
server.keepAliveTimeout = 5_000;

let shuttingDown = false;
for (const signal of ['SIGTERM', 'SIGINT']) {
  process.on(signal, () => {
    if (shuttingDown) return;
    shuttingDown = true;
    const forceExit = setTimeout(() => process.exit(1), 15_000);
    forceExit.unref();
    server.close(async (error) => {
      clearTimeout(forceExit);
      await closePool();
      process.exit(error ? 1 : 0);
    });
  });
}
