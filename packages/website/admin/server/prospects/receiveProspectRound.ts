import 'server-only';

import { addProspectRound } from './addProspectRound';
import { answer, readBotRequest } from './botRequest';

import { getDatabase } from '@game/server/db/database';

const MAX_BODY_BYTES = 256 * 1024;

/** The Grok bot's round, posted with the token kept in PROSPECTS_API_TOKEN. */
export async function receiveProspectRound(request: Request): Promise<Response> {
  const read = await readBotRequest(request, MAX_BODY_BYTES);
  if (!read.ok) return read.refusal;

  const outcome = await addProspectRound(getDatabase(), read.body, {
    source: 'bot',
    addedBy: null,
  });
  if (!outcome.ok) return answer(400, { error: outcome.error });
  const { added, existing, invalid } = outcome;
  return answer(200, { added, existing, invalid });
}
