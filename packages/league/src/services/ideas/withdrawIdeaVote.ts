import type { Database } from '@endzone/database/types';

import type { IdeaVoteInput, IdeaVoteResult } from './types';
import { deleteVoteIfOpen, readIdeaVoteState } from '../../repositories/ideas/ideaVoteRows';

export async function withdrawIdeaVote(
  db: Database,
  { ideaId, userId }: IdeaVoteInput
): Promise<IdeaVoteResult> {
  const deleted = await deleteVoteIfOpen(db, ideaId, userId);
  const state = await readIdeaVoteState(db, ideaId, userId);
  if (state === null) {
    return { status: 'unavailable' };
  }
  if (!deleted && (state.moderation !== 'approved' || state.status === 'done')) {
    return { status: 'unavailable' };
  }
  return {
    status: deleted ? 'changed' : 'unchanged',
    voted: state.voted,
    votes: state.votes,
    ideaStatus: state.status,
  };
}
