import 'server-only';

import { createHash, timingSafeEqual } from 'node:crypto';

import { isPresent } from '@/lib/isPresent';

function digest(value: string): Buffer {
  return createHash('sha256').update(value).digest();
}

// Hashing both sides gives buffers of one length, which timingSafeEqual needs.
function holdsToken(authorization: string | null, token: string): boolean {
  const presented = authorization?.match(/^Bearer (.+)$/)?.[1] ?? '';
  return timingSafeEqual(digest(presented), digest(token));
}

export function answer(status: number, body: unknown): Response {
  return Response.json(body, { status });
}

/**
 * The body of a request from the Grok bot, posted with the token kept in PROSPECTS_API_TOKEN, or
 * the answer that refuses it.
 */
export async function readBotRequest(
  request: Request,
  maxBytes: number
): Promise<{ ok: true; body: string } | { ok: false; refusal: Response }> {
  const token = process.env.PROSPECTS_API_TOKEN;
  if (!isPresent(token)) return { ok: false, refusal: answer(503, { error: 'not_configured' }) };
  if (!holdsToken(request.headers.get('authorization'), token)) {
    return { ok: false, refusal: answer(401, { error: 'unauthorized' }) };
  }
  const body = await request.text();
  if (Buffer.byteLength(body) > maxBytes) {
    return { ok: false, refusal: answer(413, { error: 'too_large' }) };
  }
  return { ok: true, body };
}
