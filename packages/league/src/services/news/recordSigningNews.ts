import type { Database } from '@endzone/database/types';

import { signingNews } from '../../domains/news/marketNews/signingNews/signingNews';
import type { ActiveRatings, SigningMove } from '../../domains/news/marketNews/types';
import { loadPlayerNames, loadTeamNames } from '../../repositories/news/loadNewsNames';
import { insertNews } from '../../repositories/news/newsRows';

export async function recordSigningNews(
  tx: Database,
  input: { seasonId: string; week: number; moves: SigningMove[]; activeBefore: ActiveRatings }
): Promise<void> {
  const active = input.moves.filter((move) => move.squad === 'active');
  if (active.length === 0) return;
  const [players, teams] = await Promise.all([
    loadPlayerNames(tx, [...new Set(active.map((move) => move.playerId))]),
    loadTeamNames(tx),
  ]);
  const news = signingNews({ ...input, moves: active, players, teams });
  await insertNews(tx, input.seasonId, input.week, news);
}
