// server/app.js — Express app hosting the real WhatsApp/email adapters.
//
// This is the backend docs/CONNECTORS.md identified as missing: a place to
// hold provider credentials and receive webhook calls, neither of which a
// client-only Vite SPA can do safely. Exports the app (not a listening
// server) so tests can exercise it directly via supertest without binding a
// real port — see server/__tests__/app.test.js.
//
// Hosting choice is not final, so this is kept small and framework-thin.

import express from 'express';
import cors from 'cors';
import multer from 'multer';
import { getWhatsAppAdapter, getEmailAdapter, getFacebookAdapter, getInstagramAdapter } from './adapters.js';
import { emailWebhookSecretFromEnv, internalApiKeyFromEnv } from './config.js';
import { createTenantRouter } from './routes/tenant.js';
import { saveInbound } from './db/inbound.js';

/**
 * Protects /api/* (send + read-messages) — the only routes here with no
 * provider-side signature/secret check of their own. Unlike the per-channel
 * adapters (missing config -> 501 for that channel only), a missing
 * INTERNAL_API_KEY disables *all* of /api/* — there is no safe "open"
 * default for an endpoint that can send real messages or read the message
 * log, so this fails closed rather than fails open.
 */
function requireApiKey(req, res, next) {
  const expected = internalApiKeyFromEnv();
  if (!expected) return res.status(501).json({ error: 'INTERNAL_API_KEY not configured — /api/* is disabled' });

  const header = req.get('authorization') || '';
  const provided = header.startsWith('Bearer ') ? header.slice(7) : null;
  if (provided !== expected) return res.sendStatus(401);
  next();
}

const upload = multer(); // parses multipart/form-data into req.body, no disk storage

export function createApp() {
  const app = express();

  // The frontend (Vite dev server / a deployed static build) runs on a
  // different origin than this API, so the browser needs an explicit CORS
  // grant — without it, every fetch from the login screen is silently
  // blocked before it reaches any route below. Scoped to a specific origin
  // (not a wildcard) since /api/* carries bearer-token auth.
  const corsOrigin = process.env.CORS_ORIGIN || 'http://localhost:5174';
  app.use(cors({ origin: corsOrigin }));

  // Inbound messages are saved to Postgres when DATABASE_URL is set. The
  // in-memory list still backs GET /api/messages (debug only).
  const receivedMessages = [];
  async function receive(messages) {
    // A failed save must reject (-> 500) so the provider retries delivery.
    if (process.env.DATABASE_URL) await saveInbound(messages);
    receivedMessages.push(...messages);
  }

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
      async (req, res) => {
        const adapter = getAdapterFn();
        if (!adapter) return res.status(501).json({ error: `${path} adapter not configured` });

        const verified = adapter.verifyWebhook({
          signatureHeader: req.get('x-hub-signature-256'),
          rawBody: req.rawBody,
        });
        if (!verified) return res.sendStatus(403);

        await receive(adapter.normalizeInbound(req.body));
        res.sendStatus(200);
      });
  }

  registerMetaWebhook('/webhooks/whatsapp', getWhatsAppAdapter);
  registerMetaWebhook('/webhooks/facebook', getFacebookAdapter);
  registerMetaWebhook('/webhooks/instagram', getInstagramAdapter);

  // --- Email (SendGrid Inbound Parse) ---------------------------------

  app.post('/webhooks/email', upload.none(), async (req, res) => {
    const adapter = getEmailAdapter();
    if (!adapter) return res.status(501).json({ error: 'email adapter not configured' });

    const expectedSecret = emailWebhookSecretFromEnv();
    // Without a secret anyone could write into the database.
    if (!expectedSecret && process.env.DATABASE_URL) {
      return res.status(501).json({ error: 'SENDGRID_INBOUND_SHARED_SECRET not configured' });
    }
    if (expectedSecret) {
      const verified = adapter.verifyWebhook({ sharedSecret: req.query.secret, expectedSecret });
      if (!verified) return res.sendStatus(403);
    }

    await receive(adapter.normalizeInbound(req.body));
    res.sendStatus(200);
  });

  // --- Outbound send (frontend calls this instead of holding adapters) --

  app.post('/api/send', requireApiKey, express.json(), async (req, res) => {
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

  app.get('/api/messages', requireApiKey, (req, res) => res.json(receivedMessages));

  // --- Multi-tenant login + branch-scoped data (RLS-enforced) ----------
  // Distinct namespace/auth model from the routes above: those use a
  // single shared INTERNAL_API_KEY (one bot/integration credential);
  // these use per-user JWT sessions (one login per human, one branch each).
  app.use('/api', createTenantRouter());

  return app;
}
