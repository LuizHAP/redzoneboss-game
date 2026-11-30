'use server';

import { castIdeaVote } from '@endzone/league/services/ideas/castIdeaVote';
import { withdrawIdeaVote } from '@endzone/league/services/ideas/withdrawIdeaVote';
import { z } from 'zod';

import { playerAction } from '../playerAction';
import type { ActionResult } from '../types';
import { ideaRefusal } from './ideaRefusal';
import type { IdeaVoteData } from './types';

import { captureServerEvent } from '@game/server/analytics/captureServerEvent';
import { getDatabase } from '@game/server/db/database';

import { ideaMessages } from '@/lib/ideas/ideaMessages';

const setIdeaVoteInput = z.object({ ideaId: z.uuid(), voted: z.boolean() });

// The input is the state the player wants, so a retry or a second tab does no harm.
const run = playerAction(
  setIdeaVoteInput,
  async (player, { ideaId, voted }): Promise<IdeaVoteData> => {
    const change = voted ? castIdeaVote : withdrawIdeaVote;
    const result = await change(getDatabase(), { ideaId, userId: player.userId });
    if (result.status === 'unavailable') {
      throw ideaRefusal('vote_unavailable', ideaMessages.voteRefused);
    }
    if (result.status === 'changed') {
      captureServerEvent(player, 'idea_voted', {
        idea_id: ideaId,
        voted: result.voted,
        status: result.ideaStatus,
      });
    }
    return { ideaId, voted: result.voted, votes: result.votes };
  },
  { name: 'setIdeaVote', allowDismissed: true, allowBusy: true, refreshes: false }
);

export async function setIdeaVote(
  input: z.input<typeof setIdeaVoteInput>
): Promise<ActionResult<IdeaVoteData>> {
  return run(input);
}
