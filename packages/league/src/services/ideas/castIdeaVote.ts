import type { Database } from '@endzone/database/types';

import type { IdeaVoteInput, IdeaVoteResult } from './types';
import { insertVoteIfOpen, readIdeaVoteState } from '../../repositories/ideas/ideaVoteRows';

export async function castIdeaVote(
  db: Database,
  { ideaId, userId }: IdeaVoteInput
): Promise<IdeaVoteResult> {
  const inserted = await insertVoteIfOpen(db, ideaId, userId);
  const state = await readIdeaVoteState(db, ideaId, userId);
  if (state === null) {
    return { status: 'unavailable' };
  }
  if (!inserted && (state.moderation !== 'approved' || state.status === 'done')) {
    return { status: 'unavailable' };
  }
  return {
    status: inserted ? 'changed' : 'unchanged',
    voted: state.voted,
    votes: state.votes,
    ideaStatus: state.status,
  };
}
