import 'server-only';

import { applyWelcomeEvent } from './applyWelcomeEvent';
import type { ResendEvent } from './types';
import { verifyResendSignature } from './verifyResendSignature';

import { getDatabase } from '@game/server/db/database';

/** The HTTP status Resend's webhook gets for one delivery. */
export async function receiveResendEvent(body: string, headers: Headers): Promise<number> {
  const secret = process.env.RESEND_WEBHOOK_SECRET;
  if (secret === undefined || secret === '') return 503;
  const signed = {
    id: headers.get('svix-id'),
    timestamp: headers.get('svix-timestamp'),
    signature: headers.get('svix-signature'),
    body,
  };
  if (!verifyResendSignature(secret, signed, new Date())) return 401;
  const outcome = await applyWelcomeEvent(getDatabase(), JSON.parse(body) as ResendEvent);
  return outcome === 'unknown_welcome' ? 409 : 200;
}
