import { createHmac, timingSafeEqual } from 'node:crypto';

import type { SignedRequest } from './types';

const TOLERANCE_SECONDS = 5 * 60;

/**
 * Resend signs its webhooks the Svix way: HMAC-SHA256 of `id.timestamp.body` with the secret after
 * `whsec_`, sent as space-separated `v1,<base64>` signatures. An old timestamp is refused so a
 * captured request cannot be replayed.
 */
export function verifyResendSignature(secret: string, request: SignedRequest, now: Date): boolean {
  const { id, timestamp, signature, body } = request;
  if (id === null || timestamp === null || signature === null) return false;
  const sentAt = Number(timestamp);
  if (!Number.isFinite(sentAt) || Math.abs(now.getTime() / 1000 - sentAt) > TOLERANCE_SECONDS) {
    return false;
  }
  const key = Buffer.from(secret.replace(/^whsec_/, ''), 'base64');
  const expected = createHmac('sha256', key).update(`${id}.${timestamp}.${body}`).digest();
  return signature.split(' ').some((entry) => {
    const [version, value] = entry.split(',');
    if (version !== 'v1' || value === undefined) return false;
    const given = Buffer.from(value, 'base64');
    return given.length === expected.length && timingSafeEqual(given, expected);
  });
}
