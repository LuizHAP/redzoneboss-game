import type { Database } from '@endzone/database/types';

import { renewalNews } from '../../domains/news/marketNews/renewalNews/renewalNews';
import type { RenewalMove } from '../../domains/news/marketNews/types';
import type { PlayerChange } from '../../domains/offseason/planOffseason/types';
import { loadPlayerNames, loadTeamNames } from '../../repositories/news/loadNewsNames';
import { insertNews } from '../../repositories/news/newsRows';

function toMove(change: PlayerChange): RenewalMove | null {
  const { player } = change;
  if (player.teamId === null || player.status === 'free_agent') return null;
  return {
    playerId: player.playerId,
    teamId: player.teamId,
    position: player.position,
    ratingAfter: change.ratingAfter,
    years: change.contractYears,
    isStarter: player.isStarter,
    retires: change.retires,
    contractYears: player.contractYears,
  };
}

export async function recordRenewalNews(
  tx: Database,
  input: { seasonId: string; changes: PlayerChange[]; freed: string[] }
): Promise<void> {
  const moves = input.changes
    .map(toMove)
    .filter(
      (move): move is RenewalMove => move !== null && move.isStarter && move.contractYears === 1
    );
  if (moves.length === 0) return;
  const [players, teams] = await Promise.all([
    loadPlayerNames(
      tx,
      moves.map((move) => move.playerId)
    ),
    loadTeamNames(tx),
  ]);
  const news = renewalNews({
    seasonId: input.seasonId,
    moves,
    freed: new Set(input.freed),
    players,
    teams,
  });
  await insertNews(tx, input.seasonId, 0, news);
}
