import { games } from '@endzone/database/schema/games';
import { teamStats } from '@endzone/database/schema/seasons';
import type { Database } from '@endzone/database/types';
import { and, eq, isNull } from 'drizzle-orm';

import type { OrderTeam } from '../../domains/draft/draftOrder/types';

function winPercentage(row: { wins: number; losses: number; ties: number }): number {
  const played = row.wins + row.losses + row.ties;
  return played === 0 ? 0 : (row.wins + row.ties / 2) / played;
}

export async function readDraftOrderInputs(tx: Database, seasonId: string): Promise<OrderTeam[]> {
  const [stats, played] = await Promise.all([
    tx.select().from(teamStats).where(eq(teamStats.seasonId, seasonId)),
    tx
      .select({ home: games.homeTeamId, away: games.awayTeamId })
      .from(games)
      .where(
        and(eq(games.seasonId, seasonId), eq(games.status, 'completed'), isNull(games.playoffRound))
      ),
  ]);
  const percentage = new Map(stats.map((row) => [row.teamId, winPercentage(row)]));
  const opponents = new Map<string, number[]>();
  const meet = (team: string, opponent: string) => {
    const list = opponents.get(team) ?? [];
    list.push(percentage.get(opponent) ?? 0);
    opponents.set(team, list);
  };
  for (const game of played) {
    meet(game.home, game.away);
    meet(game.away, game.home);
  }
  return stats.map((row) => {
    const list = opponents.get(row.teamId) ?? [];
    return {
      teamId: row.teamId,
      winPercentage: percentage.get(row.teamId) ?? 0,
      strengthOfSchedule: list.length === 0 ? 0 : list.reduce((a, b) => a + b, 0) / list.length,
      finish: row.playoffFinish,
    };
  });
}
