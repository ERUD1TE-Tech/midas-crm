// server/adapters.js — constructs real adapters from env config, lazily and
// safely: a channel with missing config simply has no adapter instance
// rather than crashing the whole server on boot. This is the one place that
// imports src/connectors/*/realAdapter.js — everything else in server/
// works through this module, never the adapter classes directly.

import { WhatsAppRealAdapter } from '../src/connectors/whatsapp/realAdapter.js';
import { EmailRealAdapter } from '../src/connectors/email/realAdapter.js';
import { whatsappConfigFromEnv, emailConfigFromEnv } from './config.js';

let whatsappAdapter;
let emailAdapter;
let warnedWhatsapp = false;
let warnedEmail = false;

export function getWhatsAppAdapter() {
  if (whatsappAdapter !== undefined) return whatsappAdapter;
  try {
    whatsappAdapter = new WhatsAppRealAdapter(whatsappConfigFromEnv());
  } catch (err) {
    if (!warnedWhatsapp) {
      console.warn(`[server] WhatsApp adapter not configured: ${err.message}`);
      warnedWhatsapp = true;
    }
    whatsappAdapter = null;
  }
  return whatsappAdapter;
}

export function getEmailAdapter() {
  if (emailAdapter !== undefined) return emailAdapter;
  try {
    emailAdapter = new EmailRealAdapter(emailConfigFromEnv());
  } catch (err) {
    if (!warnedEmail) {
      console.warn(`[server] Email adapter not configured: ${err.message}`);
      warnedEmail = true;
    }
    emailAdapter = null;
  }
  return emailAdapter;
}

/** Test-only: force adapters to be re-resolved from current env/config. */
export function _resetAdapters() {
  whatsappAdapter = undefined;
  emailAdapter = undefined;
  warnedWhatsapp = false;
  warnedEmail = false;
}
