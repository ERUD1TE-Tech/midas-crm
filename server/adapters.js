// server/adapters.js — constructs real adapters from env config, lazily and
// safely: a channel with missing config simply has no adapter instance
// rather than crashing the whole server on boot. This is the one place that
// imports src/connectors/*/realAdapter.js — everything else in server/
// works through this module, never the adapter classes directly.

import { WhatsAppRealAdapter } from '../src/connectors/whatsapp/realAdapter.js';
import { EmailRealAdapter } from '../src/connectors/email/realAdapter.js';
import { FacebookRealAdapter } from '../src/connectors/facebook/realAdapter.js';
import { InstagramRealAdapter } from '../src/connectors/instagram/realAdapter.js';
import {
  whatsappConfigFromEnv, emailConfigFromEnv, facebookConfigFromEnv, instagramConfigFromEnv,
} from './config.js';

let whatsappAdapter;
let emailAdapter;
let facebookAdapter;
let instagramAdapter;
let warnedWhatsapp = false;
let warnedEmail = false;
let warnedFacebook = false;
let warnedInstagram = false;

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

export function getFacebookAdapter() {
  if (facebookAdapter !== undefined) return facebookAdapter;
  try {
    facebookAdapter = new FacebookRealAdapter(facebookConfigFromEnv());
  } catch (err) {
    if (!warnedFacebook) {
      console.warn(`[server] Facebook adapter not configured: ${err.message}`);
      warnedFacebook = true;
    }
    facebookAdapter = null;
  }
  return facebookAdapter;
}

export function getInstagramAdapter() {
  if (instagramAdapter !== undefined) return instagramAdapter;
  try {
    instagramAdapter = new InstagramRealAdapter(instagramConfigFromEnv());
  } catch (err) {
    if (!warnedInstagram) {
      console.warn(`[server] Instagram adapter not configured: ${err.message}`);
      warnedInstagram = true;
    }
    instagramAdapter = null;
  }
  return instagramAdapter;
}

/** Test-only: force adapters to be re-resolved from current env/config. */
export function _resetAdapters() {
  whatsappAdapter = undefined;
  emailAdapter = undefined;
  facebookAdapter = undefined;
  instagramAdapter = undefined;
  warnedWhatsapp = false;
  warnedEmail = false;
  warnedFacebook = false;
  warnedInstagram = false;
}
