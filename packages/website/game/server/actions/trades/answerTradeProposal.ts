'use server';

import { answerTradeProposal as sendAnswer } from '@endzone/league/services/trade/answerTradeProposal';
import type { ProposalAnswerResult } from '@endzone/shared/types/trade';
import { z } from 'zod';

import { ActionRefusal } from '../actionRefusal';
import { playerAction } from '../playerAction';
import type { ActionResult } from '../types';

import { captureServerEvent } from '@game/server/analytics/captureServerEvent';
import { getDatabase } from '@game/server/db/database';

const answerTradeProposalInput = z.object({
  proposalId: z.string().uuid(),
  answer: z.enum(['accept', 'decline']),
});

const run = playerAction(
  answerTradeProposalInput,
  async (player, { proposalId, answer }) => {
    if (player.career === null) {
      throw new ActionRefusal('not_allowed', 'Choose a team first');
    }
    const result = await sendAnswer(
      getDatabase(),
      {
        careerId: player.career.id,
        teamId: player.career.teamId,
        seasonId: player.career.seasonId,
      },
      proposalId,
      answer
    );
    captureServerEvent({ ...player, teamId: player.career.teamId }, 'trade_proposal_answered', {
      answer: result.answer,
    });
    return result;
  },
  { name: 'answerTradeProposal', soloOnly: true }
);

export async function answerTradeProposal(
  input: z.input<typeof answerTradeProposalInput>
): Promise<ActionResult<ProposalAnswerResult>> {
  return run(input);
}
