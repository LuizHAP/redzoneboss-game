import 'server-only';

import { createHash, timingSafeEqual } from 'node:crypto';

import { addProspectRound } from './addProspectRound';

import { getDatabase } from '@game/server/db/database';

import { isPresent } from '@/lib/isPresent';

const MAX_BODY_BYTES = 256 * 1024;

function digest(value: string): Buffer {
  return createHash('sha256').update(value).digest();
}

// Hashing both sides gives buffers of one length, which timingSafeEqual needs.
function holdsToken(authorization: string | null, token: string): boolean {
  const presented = authorization?.match(/^Bearer (.+)$/)?.[1] ?? '';
  return timingSafeEqual(digest(presented), digest(token));
}

function answer(status: number, body: unknown): Response {
  return Response.json(body, { status });
}

/** The Grok bot's round, posted with the token kept in PROSPECTS_API_TOKEN. */
export async function receiveProspectRound(request: Request): Promise<Response> {
  const token = process.env.PROSPECTS_API_TOKEN;
  if (!isPresent(token)) return answer(503, { error: 'not_configured' });
  if (!holdsToken(request.headers.get('authorization'), token)) {
    return answer(401, { error: 'unauthorized' });
  }
  const body = await request.text();
  if (Buffer.byteLength(body) > MAX_BODY_BYTES) return answer(413, { error: 'too_large' });

  const outcome = await addProspectRound(getDatabase(), body, { source: 'bot', addedBy: null });
  if (!outcome.ok) return answer(400, { error: outcome.error });
  const { added, existing, invalid } = outcome;
  return answer(200, { added, existing, invalid });
}
