'use server';

import { z } from 'zod';

import { adminAction } from './adminAction';
import { AdminRefusal } from './adminRefusal';
import type { AdminActionResult } from './types';

import type { RoundOutcome } from '@admin/lib/prospects/types';
import { addProspectRound } from '@admin/server/prospects/addProspectRound';
import { getDatabase } from '@game/server/db/database';

const REFUSALS = {
  not_json: 'Isto não é JSON, tabela nem CSV de prospectos. Cole o bloco do fim da rodada.',
  not_a_round: 'O JSON não tem a lista "prospects" da rodada.',
  too_many: 'Mais de 100 contas numa rodada.',
} as const;

const importProspectsInput = z.object({ text: z.string().max(256 * 1024) });

const run = adminAction(importProspectsInput, async (admin, { text }) => {
  const outcome = await addProspectRound(getDatabase(), text, {
    source: 'paste',
    addedBy: admin.userId,
  });
  if (!outcome.ok) throw new AdminRefusal('invalid_input', REFUSALS[outcome.error]);
  const { added, existing, invalid } = outcome;
  return { added, existing, invalid };
});

export async function importProspects(
  input: z.input<typeof importProspectsInput>
): Promise<AdminActionResult<RoundOutcome>> {
  return run(input);
}
