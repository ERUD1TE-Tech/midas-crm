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

import { crmRoutes } from './routes/crm.js';
import express from 'express';
import { fileURLToPath } from 'node:url';
import { dirname, resolve } from 'node:path';
import { timingSafeEqual } from 'node:crypto';
import cors from 'cors';
import multer from 'multer';
import { getWhatsAppAdapter, getEmailAdapter, getFacebookAdapter, getInstagramAdapter, getSenderAdapter, getWebhookAdapters } from './adapters.js';
import { emailWebhookSecretFromEnv } from './config.js';
import { createTenantRouter } from './routes/tenant.js';
import { requireAuth } from './auth.js';
import { checkDatabaseReadiness } from './production.js';

import {
  persistInboundBatch, listInboxThreads, listTemplates,
  getLastContactMessageAt,
} from './db/messages.js';

function receiveKeyFor(channel, req) {
  const b = req.body || {};
  try {
    switch (channel) {
      case 'whatsapp': {
        const value = b?.entry?.[0]?.changes?.[0]?.value || {};
        return value?.metadata?.phone_number_id
          || value?.metadata?.display_phone_number
          || null;
      }
      case 'facebook':
      case 'instagram': {
        const event = b?.entry?.[0]?.messaging?.[0] || {};
        return event?.recipient?.id || null;
      }
      case 'email':
        return typeof b.to === 'string' ? (b.to.match(/<([^<>]+)>/)?.[1] || b.to).trim().toLowerCase() : null;
      default:
        return null;
    }
  } catch {
    return null;
  }
}

export function createApp() {
  const app = express();
  const upload=multer({limits:{fields:100,fieldSize:1048576,files:10,fileSize:5*1024*1024}});

  // The frontend (Vite dev server / a deployed static build) runs on a
  // different origin than this API, so the browser needs an explicit CORS
  // grant — without it, every fetch from the login screen is silently
  // blocked before it reaches any route below. Scoped to a specific origin
  // (not a wildcard) since /api/* carries bearer-token auth.
  const corsOrigin = process.env.CORS_ORIGIN || 'http://localhost:5174';
  app.use(cors({ origin: corsOrigin, credentials: true }));



  crmRoutes(app);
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
  app.get('/readyz', async (_req, res) => {
    try {
      await checkDatabaseReadiness();
      res.json({ status: 'ready' });
    } catch {
      res.status(503).json({ status: 'unavailable' });
    }
  });

  // --- WhatsApp / Facebook / Instagram ---------------------------------
  // All three share Meta's generic Graph API Webhooks mechanism: a GET
  // verification handshake and an X-Hub-Signature-256 HMAC on POST bodies
  // (see src/connectors/*/realAdapter.js for the per-channel caveats on this
  // being inferred-shared rather than independently re-verified per product).
  // One route-registration helper, three adapters — avoids three near-
  // identical copies of the same route logic.
  function registerMetaWebhook(path, getAdapterFn) {
    const channel = path.split('/').pop(); // '/webhooks/whatsapp' -> 'whatsapp'

    app.get(path, (req, res) => {
      const candidates = [getAdapterFn(), ...getWebhookAdapters(channel)].filter(Boolean);
      if (!candidates.length) return res.status(501).json({ error: `${path} adapter not configured` });
      const result = candidates.map(adapter => adapter.verifyWebhook({
          mode: req.query['hub.mode'],
          verifyToken: req.query['hub.verify_token'],
          challenge: req.query['hub.challenge'],
        })).find(value => value !== false && value != null) ?? false;
      if (result === false) return res.sendStatus(403);
      res.status(200).send(result);
    });

    app.post(path,
      express.json({ verify: (req, _res, buf) => { req.rawBody = buf.toString('utf8'); } }),
      async (req, res) => {
        // Verify the complete envelope first, then resolve each receiving account separately.
        const key=channel==='whatsapp'?'changes':'messaging';
        const events = [];
        for(const entry of req.body.entry||[]){
          for(const event of entry[key]||[]){
            if(event.message?.is_echo) continue;
            const body={...req.body,entry:[{...entry,[key]:[event]}]};
            const providerKey=receiveKeyFor(channel,{body});
            const adapter = providerKey ? getSenderAdapter(channel, providerKey) : getAdapterFn();
            if (!adapter) return res.sendStatus(503);
            if (!adapter.verifyWebhook({ signatureHeader: req.get('x-hub-signature-256'), rawBody: req.rawBody }))
              return res.sendStatus(403);
            events.push({ event, body, providerKey, adapter });
          }
        }
        if (!events.length) {
          const adapter = getAdapterFn();
          if (!adapter) return res.sendStatus(503);
          if (!adapter.verifyWebhook({ signatureHeader: req.get('x-hub-signature-256'), rawBody: req.rawBody })) return res.sendStatus(403);
        }
        for (const { event, body, providerKey, adapter } of events) {
            const normalized=adapter.normalizeInbound(body);
            for(const mid of event.delivery?.mids||[]) normalized.push({direction:'out',channel,providerMessageId:mid,status:'delivered'});
            if(event.read?.mid) normalized.push({direction:'out',channel,providerMessageId:event.read.mid,status:'read'});
            const results=await persistInboundBatch({channel,providerKey},normalized);
            if(results.some(r=>r?.status==='no-branch')) return res.sendStatus(503);
        }
        res.sendStatus(200);
      });
  }

  registerMetaWebhook('/webhooks/whatsapp', getWhatsAppAdapter);
  registerMetaWebhook('/webhooks/facebook', getFacebookAdapter);
  registerMetaWebhook('/webhooks/instagram', getInstagramAdapter);

  // --- Email (SendGrid Inbound Parse) ---------------------------------

  app.post('/webhooks/email', (req, res, next) => {
    const expected = emailWebhookSecretFromEnv();
    if (!expected) return res.sendStatus(503);
    const a = Buffer.from(expected), b = Buffer.from(String(req.query.secret || ''));
    if (a.length !== b.length || !timingSafeEqual(a, b)) return res.sendStatus(403);
    next();
  }, upload.any(), async (req, res) => {
    const adapter = getSenderAdapter('email', receiveKeyFor('email', req)) || getEmailAdapter();
    if (!adapter || adapter.provider === 'outlook') return res.status(501).json({ error: 'SendGrid adapter not configured' });

    const expectedSecret = emailWebhookSecretFromEnv();
    if (!expectedSecret) return res.sendStatus(503);
    {
      const verified = adapter.verifyWebhook({ sharedSecret: req.query.secret, expectedSecret });
      if (!verified) return res.sendStatus(403);
    }

    const normalized = adapter.normalizeInbound(req.body);
    if (normalized[0] && req.files?.length) {
      normalized[0].media = req.files.map(file => ({
        type: 'file', mime: file.mimetype, filename: file.originalname, bytes: file.buffer,
      }));
    }
    const results=await persistInboundBatch({ channel: 'email', providerKey: receiveKeyFor('email', req) }, normalized);
    if(results.some(r=>r?.status==='no-branch')) return res.sendStatus(503);
    res.sendStatus(200);
  });

  // --- Real inbox: RLS-scoped conversations + templates for logged-in users --

  app.get('/api/inbox', requireAuth, async (req, res) => {
    try {
      const isHqAdmin = req.user.role === 'hq_admin';
      const threads = await listInboxThreads({ actor:req.user.id, branchId: req.user.branchId, isHqAdmin });
      res.json(threads);
    } catch (err) {
      res.status(500).json({ error: `inbox load failed: ${err.message}` });
    }
  });

  app.get('/api/templates', requireAuth, async (req, res) => {
    try {
      const isHqAdmin = req.user.role === 'hq_admin';
      const templates = await listTemplates(req.user.branchId, isHqAdmin, req.user.id);
      res.json(templates);
    } catch (err) {
      res.status(500).json({ error: `template load failed: ${err.message}` });
    }
  });

  // 24h-window status for the composer: is this contact still inside it?
  app.get('/api/messages/window', requireAuth, async (req, res) => {
    try {
      const { contact } = req.query;
      const lastAt = await getLastContactMessageAt({ branchId: req.user.branchId, contactExternalId: contact });
      const withinWindow = !!lastAt && (Date.now() - new Date(lastAt).getTime()) < 24 * 60 * 60 * 1000;
      res.json({ lastCustomerMessageAt: lastAt, withinWindow });
    } catch (err) {
      res.status(500).json({ error: `window check failed: ${err.message}` });
    }
  });

  // --- Multi-tenant login + branch-scoped data (RLS-enforced) ----------
  app.use('/api', createTenantRouter());

  // Serve the built workspace from the same origin as the API in production.
  if (process.env.NODE_ENV === 'production') {
    const dist = resolve(dirname(fileURLToPath(import.meta.url)), '../dist');
    app.use(express.static(dist));
  }

  return app;
}
