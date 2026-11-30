import 'server-only';

import { loadIdeasBoard } from '@endzone/league/services/ideas/loadIdeasBoard';
import type { BoardIdea } from '@endzone/shared/types/ideas';

import { getDatabase } from '@game/server/db/database';
import type { VerifiedPlayer } from '@game/server/session/types';

export async function getIdeasBoard(
  player: VerifiedPlayer
): Promise<{ ideas: BoardIdea[]; votedCount: number }> {
  const ideas = await loadIdeasBoard(getDatabase(), player.userId);
  return { ideas, votedCount: ideas.filter((idea) => idea.voted).length };
}
