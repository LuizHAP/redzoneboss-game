import 'server-only';

import { answer, readBotRequest } from './botRequest';
import { changeProspectStatus } from './changeProspectStatus';

import { readStatusRequest } from '@admin/lib/prospects/statusRequestSchema';
import { getDatabase } from '@game/server/db/database';

// A handle, a status and a 500-character note fit with room to spare.
const MAX_BODY_BYTES = 4 * 1024;

function parsed(body: string): unknown {
  try {
    return JSON.parse(body);
  } catch {
    return null;
  }
}

/** The Grok bot sets one prospect's status, as contracts/prospectStatusApi.md describes. */
export async function receiveStatusChange(request: Request): Promise<Response> {
  const read = await readBotRequest(request, MAX_BODY_BYTES);
  if (!read.ok) return read.refusal;

  const input = readStatusRequest(parsed(read.body));
  if (!input.ok) return answer(400, { error: 'invalid', field: input.field });

  const { handle, status, note } = input.request;
  const outcome = await changeProspectStatus(getDatabase(), {
    prospect: { handle },
    status,
    note,
    author: { source: 'bot' },
  });
  if (!outcome.ok) return answer(404, { error: 'not_found' });
  return answer(200, {
    changed: outcome.changed,
    handle: outcome.handle,
    status: outcome.status,
    statusAt: outcome.statusAt,
  });
}
