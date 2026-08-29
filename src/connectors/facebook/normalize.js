// src/connectors/facebook/normalize.js — thin channel-specific wrapper over
// the shared Meta Messaging normalizer. See ../meta/normalizeMessaging.js.
import { normalizeMetaMessagingInbound, buildMetaMessagingSendPayload } from '../meta/normalizeMessaging.js';

export function normalizeFacebookInbound(payload) {
  return normalizeMetaMessagingInbound(payload, 'facebook');
}

export const buildFacebookSendPayload = buildMetaMessagingSendPayload;
