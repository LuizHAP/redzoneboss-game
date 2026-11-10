import { games } from '@endzone/database/schema/games';
import type { Database } from '@endzone/database/types';
import { and, eq, or } from 'drizzle-orm';

import { openPressQuestion } from './openPressQuestion';
import { loadTeamNames } from '../../repositories/news/loadNewsNames';

// A new career starts with a question about the first game of its team, if the schedule has one.
export async function openFirstGameQuestion(
  db: Database,
  career: { careerId: string; seasonId: string; teamId: string }
): Promise<void> {
  const [game] = await db
    .select()
    .from(games)
    .where(
      and(
        eq(games.seasonId, career.seasonId),
        or(eq(games.homeTeamId, career.teamId), eq(games.awayTeamId, career.teamId))
      )
    )
    .orderBy(games.week)
    .limit(1);
  if (!game) return;
  const home = game.homeTeamId === career.teamId;
  const opponentId = home ? game.awayTeamId : game.homeTeamId;
  const opponent = (await loadTeamNames(db)).get(opponentId)?.abbreviation ?? '';
  await openPressQuestion(db, {
    ...career,
    kind: 'first_game',
    week: 0,
    facts: { opponent, pointsFor: 0, pointsAgainst: 0, home, streak: 0 },
  });
}
