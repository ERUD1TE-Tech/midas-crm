# Social/Channel Connectors — Architecture

> Written 2026-08-29 during the first steward cycle on connector work. Sourced
> from two research passes (Meta WhatsApp Cloud API docs, SendGrid Inbound
> Parse/Mail Send docs, and omnichannel-CRM architecture patterns from
> Qiscus/Vonage) — citations are inline in the adapter source files themselves,
> not repeated here.

## The core architectural fact that shapes everything below

**This repo is currently a client-only Vite/React app with no backend.** A
WhatsApp/email "connector" fundamentally needs two things a browser cannot
safely provide:
1. **A place to hold a secret** (Meta access token, SendGrid API key) that
   isn't shipped to every visitor's browser bundle.
2. **A publicly reachable HTTP endpoint** for the provider to call (Meta's
   webhook verification handshake, SendGrid's Inbound Parse POST) — a static
   SPA has no server process to receive that call.

This is not a workaround-able detail; it's why "wire a real API key into the
React app" was never a viable design, regardless of effort spent. The
connector architecture below is built around that fact rather than against it.

## Layered design

```text
Provider (Meta / SendGrid)
   |  webhook POST (real) / simulateInbound() call (mock)
   v
Adapter.normalizeInbound(rawPayload) -> NormalizedMessage[]   <- pure, unit-tested
   v
(future) inbox store / MidasContext.jsx
   ^
Adapter.sendMessage({to, text}) -> SendResult                  <- I/O, mocked in tests
   |
UI action (e.g. "Send reply" button)
```

- `src/connectors/types.js` — the one cross-channel `NormalizedMessage` shape
  every adapter produces, matching the field set already implicit in
  `src/data/enquiries.js`'s `thread` entries.
- `src/connectors/base/ChannelAdapter.js` — the interface (`sendMessage`,
  `normalizeInbound`, `verifyWebhook`) every adapter implements, mock or real.
- `src/connectors/<channel>/normalize.js` — pure functions, real payload
  shapes in, `NormalizedMessage[]` out. No I/O, so these are the most directly
  testable and most valuable-per-line piece of this layer.
- `src/connectors/<channel>/mockAdapter.js` — **client-safe.** In-memory,
  zero network calls, zero credentials. This is what the current SPA can
  actually use today for a live, demoable send/receive cycle in the pitch demo.
- `src/connectors/<channel>/realAdapter.js` — **server-only, not currently
  imported by anything.** Implements the exact same interface against the real
  Meta/SendGrid APIs. Tested against a mocked `fetch` (see
  `src/connectors/__tests__/`) so the request/response contract is verified
  correct today, without needing a server to run it in yet.
- `src/connectors/registry.js` — **only ever imports mock adapters.** This is
  deliberate: it's the file that guarantees a real adapter (and its
  server-side-only `node:crypto` import) can never accidentally end up in the
  browser bundle just because someone imported the registry from UI code.

## What's real vs. what's a credential-drop-in away

| Piece | Status |
|---|---|
| Unified message schema | Real, implemented, tested |
| WhatsApp inbound normalization (real Meta payload shape) | Real, implemented, tested against Meta's own documented fixture |
| WhatsApp outbound request/response contract | Real, implemented, tested against a mocked Graph API call |
| WhatsApp webhook verification (GET handshake + HMAC signature) | Real, implemented, tested |
| Email (SendGrid) inbound normalization | Real, implemented, tested against SendGrid's documented fixture |
| Email outbound request/response contract | Real, implemented, tested against a mocked Mail Send call |
| Facebook Messenger inbound normalization | Real, implemented, tested against Meta's documented fixture |
| Facebook outbound request/response contract | Real, implemented, tested against a mocked Send API call |
| Instagram Messaging inbound normalization | Real, implemented, tested against Meta's documented fixture |
| Instagram outbound request/response contract | Real, implemented, tested against a mocked Send API call |
| Facebook/Instagram webhook signature verification | Implemented, tested — but *inferred* to share WhatsApp's mechanism rather than independently re-verified per product (see PROJECT_STATE.md) |
| Mock adapters usable in the current SPA today | Real, working, zero setup |
| A running backend to host the real adapters | **Built 2026-08-29** — `server/` (Express). See "The server" below. |
| Actual Meta Business / SendGrid accounts, API keys, verified domain/MX | **Cannot be created by an AI agent** — needs the user |

## Deferred decision: what hosts the real adapters?

Logged in `DEFERRED_DECISIONS.md` (D1). Provisional assumption acted on: a
small Node/Express server under `server/` (simplest, most portable option, no
vendor lock-in), rather than e.g. Vercel/Netlify serverless functions. Built
2026-08-29 — see "The server" below. Still not a confirmed choice; revisit if
the user has a hosting preference once the pitch moves toward real deployment
(the app itself is framework-thin enough that migrating to serverless
functions later would mean moving route handlers, not rewriting adapter logic).

## The server (`server/`)

A separate Node process from the Vite frontend (`node server/index.js`, not
part of `npm run dev`/`build`). Deliberately thin — its only job is to be the
place credentials and webhook endpoints can exist:

- `server/config.js` — the *only* place `process.env` is read for connector
  credentials, so what this server needs set is visible at a glance.
- `server/adapters.js` — lazily constructs real adapters from env config;
  a channel with missing config gets `null`, not a crashed process.
- `server/app.js` — exports the Express app (not a listening server, so tests
  can drive it directly via `supertest` with no real port bound):
  - `GET /healthz` — reports which adapters are actually configured.
  - `GET /webhooks/whatsapp` — Meta's verification handshake.
  - `POST /webhooks/whatsapp` — signature-verified inbound messages.
  - `POST /webhooks/email` — SendGrid Inbound Parse (multipart), optional
    shared-secret check (SendGrid has no built-in webhook signing).
  - `POST /api/send` — outbound dispatch; the frontend would call this
    instead of ever holding an adapter or credential itself. **Requires**
    `Authorization: Bearer <INTERNAL_API_KEY>` — see below.
  - `GET /api/messages` — in-memory received-message log; there's no
    database yet, this exists to prove the receive path works end-to-end.
    **Requires** the same bearer auth as `/api/send`.
  - Unlike the webhook endpoints (protected by each provider's own signature/
    secret check), `/api/send` and `/api/messages` had no protection of their
    own until this was caught mid-cycle and fixed: `INTERNAL_API_KEY` unset
    means those two endpoints return 501 (fails closed), never silently open.
- `server/ENV_TEMPLATE.md` — what to put in `server/.env` (gitignored) to go
  live. Named `.md` rather than `.env.example` because this project's own
  security hook blocks writing any `.env.*`-pattern file, credential-free or
  not — respected rather than routed around.
- `server/__tests__/app.test.js` — 10 tests via `supertest`, covering both
  the unconfigured (501, not a crash) and configured (real request/response
  contract, signature verification, rejection of a bad signature) states for
  every endpoint.

## Testing without real accounts

- **Adapter contract tests** (`src/connectors/__tests__/*.test.js`, run via
  `npm test`): normalize real documented payload fixtures, and exercise
  `sendMessage`/`verifyWebhook` against a mocked `fetch` — proves the request/
  response shape is correct without ever calling Meta or SendGrid.
- **Mock adapters' `simulateInbound()`** stands in for "the provider calls our
  webhook" for local development and for the pitch demo itself — e.g. a
  "simulate incoming WhatsApp message" demo action can call
  `getAdapter('whatsapp').simulateInbound({ from, text })` and feed the result
  straight into the existing inbox UI, no network involved.
- SendGrid's own "sandbox mode" flag and Meta's lack of an equivalent are
  noted for whoever eventually stands up the real backend and wants to
  integration-test against the live APIs without sending real messages.

## Next steps (see PROJECT_TASKS.md)

1. ~~Wire `registry.js`'s mock adapters into the Inbox UI~~ — done (T4).
2. ~~Stand up the `server/` Node backend~~ — done (T5, above).
3. Add Instagram/Facebook adapters following the same pattern (Meta's
   Messenger Platform and Instagram Messaging API share most of the WhatsApp
   Cloud API's webhook shape — likely fast to add now the pattern is proven).
   See PROJECT_TASKS.md T6.
4. Point the frontend's `replyEnquiry`/`simulateInboundMessage` at
   `POST /api/send` instead of the mock adapters directly, once there's a
   real reason to (e.g. a deployed server) — today they intentionally still
   use the client-safe mocks since there's no server running during the
   pitch demo itself.
