import { games, plays, teamGameStats } from '@endzone/database/schema/schema';
import { loadGameBoxScore } from '@endzone/league/services/gameBoxScore/loadGameBoxScore';
import { initTestDatabase } from '@endzone/league/testing/testDatabase';
import { asc } from 'drizzle-orm';
import { beforeAll, describe, expect, it } from 'vitest';

let db: Awaited<ReturnType<typeof initTestDatabase>>;
let finished: typeof games.$inferSelect;
let unplayed: typeof games.$inferSelect;

function punt(id: string, teamId: string) {
  return {
    id,
    gameId: finished.id,
    quarter: 1,
    time: '10:00',
    down: 4,
    distance: 8,
    yardLine: 30,
    playType: 'punt' as const,
    result: 'punt',
    yardsGained: 0,
    description: 'Punt',
    teamId,
  };
}

beforeAll(async () => {
  db = await initTestDatabase();
  [finished, unplayed] = (await db.select().from(games).orderBy(asc(games.id)).limit(2)) as [
    typeof games.$inferSelect,
    typeof games.$inferSelect,
  ];
  await db.insert(teamGameStats).values([
    {
      id: 'box-home',
      gameId: finished.id,
      teamId: finished.homeTeamId,
      totalYards: 362,
      passingYards: 241,
      rushingYards: 121,
      turnovers: 1,
      firstDowns: 21,
      fieldGoalsMade: 1,
      fieldGoalsAttempted: 2,
      possessions: 11,
    },
    {
      id: 'box-away',
      gameId: finished.id,
      teamId: finished.awayTeamId,
      totalYards: 254,
      passingYards: 180,
      rushingYards: 74,
      turnovers: 2,
      firstDowns: 15,
      fieldGoalsMade: 0,
      fieldGoalsAttempted: 0,
      possessions: 12,
    },
  ]);
  await db
    .insert(plays)
    .values([
      punt('punt-1', finished.homeTeamId),
      punt('punt-2', finished.homeTeamId),
      punt('punt-3', finished.awayTeamId),
      { ...punt('run-1', finished.awayTeamId), playType: 'run' as const, description: 'Run' },
    ]);
});

describe('loadGameBoxScore', () => {
  it('gives each team its stored numbers and the punts it kicked', async () => {
    expect(await loadGameBoxScore(db, finished)).toEqual({
      home: {
        totalYards: 362,
        passingYards: 241,
        rushingYards: 121,
        turnovers: 1,
        firstDowns: 21,
        fieldGoalsMade: 1,
        fieldGoalsAttempted: 2,
        possessions: 11,
        punts: 2,
      },
      away: {
        totalYards: 254,
        passingYards: 180,
        rushingYards: 74,
        turnovers: 2,
        firstDowns: 15,
        fieldGoalsMade: 0,
        fieldGoalsAttempted: 0,
        possessions: 12,
        punts: 1,
      },
    });
  });

  it('is null for a game with no box score', async () => {
    expect(await loadGameBoxScore(db, unplayed)).toBeNull();
  });
});
