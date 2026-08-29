// src/connectors/instagram/normalize.js — thin channel-specific wrapper over
// the shared Meta Messaging normalizer. See ../meta/normalizeMessaging.js.
import { normalizeMetaMessagingInbound, buildMetaMessagingSendPayload } from '../meta/normalizeMessaging.js';

export function normalizeInstagramInbound(payload) {
  return normalizeMetaMessagingInbound(payload, 'instagram');
}

export const buildInstagramSendPayload = buildMetaMessagingSendPayload;
