// server/app.js — Express app hosting the real WhatsApp/email adapters.
//
// This is the backend docs/CONNECTORS.md identified as missing: a place to
// hold provider credentials and receive webhook calls, neither of which a
// client-only Vite SPA can do safely. Exports the app (not a listening
// server) so tests can exercise it directly via supertest without binding a
// real port — see server/__tests__/app.test.js.
//
// Provisional per DEFERRED_DECISIONS.md D1 (Node/Express, not yet confirmed
// as the final hosting choice) — kept deliberately small and framework-thin
// so swapping hosting later isn't a rewrite.

import express from 'express';
import multer from 'multer';
import { getWhatsAppAdapter, getEmailAdapter, getFacebookAdapter, getInstagramAdapter } from './adapters.js';
import { emailWebhookSecretFromEnv } from './config.js';

const upload = multer(); // parses multipart/form-data into req.body, no disk storage

export function createApp() {
  const app = express();

  // In-memory inbox for received messages — this server has no database yet;
  // it exists to prove the webhook -> normalize -> "somewhere the frontend
  // can read it" path works end-to-end, not as a real persistence layer.
  const receivedMessages = [];

  app.get('/healthz', (req, res) => {
    res.json({
      status: 'ok',
      adapters: {
        whatsapp: Boolean(getWhatsAppAdapter()),
        email: Boolean(getEmailAdapter()),
        facebook: Boolean(getFacebookAdapter()),
        instagram: Boolean(getInstagramAdapter()),
      },
    });
  });

  // --- WhatsApp / Facebook / Instagram ---------------------------------
  // All three share Meta's generic Graph API Webhooks mechanism: a GET
  // verification handshake and an X-Hub-Signature-256 HMAC on POST bodies
  // (see src/connectors/*/realAdapter.js for the per-channel caveats on this
  // being inferred-shared rather than independently re-verified per product).
  // One route-registration helper, three adapters — avoids three near-
  // identical copies of the same route logic.
  function registerMetaWebhook(path, getAdapterFn) {
    app.get(path, (req, res) => {
      const adapter = getAdapterFn();
      if (!adapter) return res.status(501).json({ error: `${path} adapter not configured` });

      const result = adapter.verifyWebhook({
        mode: req.query['hub.mode'],
        verifyToken: req.query['hub.verify_token'],
        challenge: req.query['hub.challenge'],
      });
      if (result === false) return res.sendStatus(403);
      res.status(200).send(result);
    });

    app.post(path,
      express.json({ verify: (req, _res, buf) => { req.rawBody = buf.toString('utf8'); } }),
      (req, res) => {
        const adapter = getAdapterFn();
        if (!adapter) return res.status(501).json({ error: `${path} adapter not configured` });

        const verified = adapter.verifyWebhook({
          signatureHeader: req.get('x-hub-signature-256'),
          rawBody: req.rawBody,
        });
        if (!verified) return res.sendStatus(403);

        const normalized = adapter.normalizeInbound(req.body);
        receivedMessages.push(...normalized);
        res.sendStatus(200);
      });
  }

  registerMetaWebhook('/webhooks/whatsapp', getWhatsAppAdapter);
  registerMetaWebhook('/webhooks/facebook', getFacebookAdapter);
  registerMetaWebhook('/webhooks/instagram', getInstagramAdapter);

  // --- Email (SendGrid Inbound Parse) ---------------------------------

  app.post('/webhooks/email', upload.none(), (req, res) => {
    const adapter = getEmailAdapter();
    if (!adapter) return res.status(501).json({ error: 'email adapter not configured' });

    const expectedSecret = emailWebhookSecretFromEnv();
    if (expectedSecret) {
      const verified = adapter.verifyWebhook({ sharedSecret: req.query.secret, expectedSecret });
      if (!verified) return res.sendStatus(403);
    }

    const normalized = adapter.normalizeInbound(req.body);
    receivedMessages.push(...normalized);
    res.sendStatus(200);
  });

  // --- Outbound send (frontend calls this instead of holding adapters) --

  app.post('/api/send', express.json(), async (req, res) => {
    const { channel, ...msg } = req.body || {};
    const adapterGetters = {
      whatsapp: getWhatsAppAdapter, email: getEmailAdapter,
      facebook: getFacebookAdapter, instagram: getInstagramAdapter,
    };
    const adapter = adapterGetters[channel]?.();
    if (!adapter) return res.status(501).json({ error: `"${channel}" adapter not configured or unknown` });

    const result = await adapter.sendMessage(msg);
    res.status(result.status === 'sent' ? 200 : 502).json(result);
  });

  // --- Demo/debug surface for received messages ------------------------

  app.get('/api/messages', (req, res) => res.json(receivedMessages));

  return app;
}
