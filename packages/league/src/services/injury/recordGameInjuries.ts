import { games } from '@endzone/database/schema/games';
import { seasons } from '@endzone/database/schema/seasons';
import type { Database } from '@endzone/database/types';
import type { GameInjury } from '@endzone/shared/types/injury';
import { eq } from 'drizzle-orm';

import { insertInjuries } from '../../repositories/injury/injuryRows';

// A game of the base season has no career, so it keeps no injury.
export async function recordGameInjuries(
  tx: Database,
  gameId: string,
  injuries: GameInjury[]
): Promise<{ written: number }> {
  if (injuries.length === 0) return { written: 0 };
  const [game] = await tx
    .select({ seasonId: games.seasonId, week: games.week, careerId: seasons.careerId })
    .from(games)
    .innerJoin(seasons, eq(seasons.id, games.seasonId))
    .where(eq(games.id, gameId))
    .limit(1);
  if (game?.careerId == null) return { written: 0 };
  const written = await insertInjuries(
    tx,
    { id: gameId, seasonId: game.seasonId, week: game.week },
    game.careerId,
    injuries
  );
  return { written };
}
