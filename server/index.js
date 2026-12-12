// server/index.js — entrypoint. `node server/index.js` to run standalone.
// Not started by `npm run dev`/`npm run build` — this is a separate process
// from the Vite frontend, per docs/CONNECTORS.md's architecture.
import { createApp } from './app.js';

const port = process.env.PORT || 8787;
createApp().listen(port, () => {
  console.log(`MIDAS Connect connector server listening on http://localhost:${port}`);
  console.log('Set WHATSAPP_* / SENDGRID_* env vars to activate real adapters — see docs/CONNECTORS.md.');
});
