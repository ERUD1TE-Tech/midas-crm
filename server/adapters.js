// server/adapters.js — constructs real adapters from env config, lazily and
// safely: a channel with missing config simply has no adapter instance
// rather than crashing the whole server on boot. This is the one place that
// imports src/connectors/*/realAdapter.js — everything else in server/
// works through this module, never the adapter classes directly.

import { WhatsAppRealAdapter } from '../src/connectors/whatsapp/realAdapter.js';
import { EmailRealAdapter } from '../src/connectors/email/realAdapter.js';
import { FacebookRealAdapter } from '../src/connectors/facebook/realAdapter.js';
import { InstagramRealAdapter } from '../src/connectors/instagram/realAdapter.js';
import { OutlookAdapter } from '../src/connectors/outlook/realAdapter.js';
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

// Select credentials by the receiving account bound to the branch.
export function getSenderAdapter(channel, providerKey) {
  const types = {
    whatsapp: [WhatsAppRealAdapter, whatsappConfigFromEnv, 'phoneNumberId'],
    email: [EmailRealAdapter, emailConfigFromEnv, 'fromAddress'],
    facebook: [FacebookRealAdapter, facebookConfigFromEnv, 'pageId'],
    instagram: [InstagramRealAdapter, instagramConfigFromEnv, 'igUserId'],
  };
  const entry = types[channel];
  if (!entry || !providerKey) return null;
  try {
    const configured = JSON.parse(process.env.MIDAS_CHANNEL_SENDERS || '{}');
    const [Adapter, defaults, identity] = entry;
    const config = configured[channel]?.[providerKey] || defaults();
    const outlook = channel === 'email' && config.provider === 'outlook';
    const actual = String(config[outlook ? 'mailbox' : identity] || '');
    if (!actual || (channel === 'email' ? actual.toLowerCase() : actual) !== providerKey) return null;
    return new (outlook ? OutlookAdapter : Adapter)({ ...config, fetchImpl: (url, options) => fetch(url, { ...options, signal: AbortSignal.timeout(20000) }) });
  } catch {
    return null;
  }
}

export function getOutlookSenders() {
  try {
    const configured = JSON.parse(process.env.MIDAS_CHANNEL_SENDERS || '{}');
    return Object.entries(configured.email || {}).filter(([, value]) => value.provider === 'outlook')
      .map(([key]) => key);
  } catch {
    return [];
  }
}

export function getWebhookAdapters(channel) {
  try {
    const configured = JSON.parse(process.env.MIDAS_CHANNEL_SENDERS || '{}');
    return Object.keys(configured[channel] || {}).map(key => getSenderAdapter(channel, key)).filter(Boolean);
  } catch {
    return [];
  }
}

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
