import { careerPlayers } from '@endzone/database/schema/careerPlayers';
import { leagueNews } from '@endzone/database/schema/leagueNews';
import { players } from '@endzone/database/schema/players';
import { playerStats } from '@endzone/database/schema/playerStats';
import { seasons } from '@endzone/database/schema/seasons';
import { createTestDatabase } from '@endzone/database/testing/testDatabase';
import type { Database } from '@endzone/database/types';
import { and, desc, eq } from 'drizzle-orm';
import { beforeAll, describe, expect, it, vi } from 'vitest';

import { loadPlayerPage } from './loadPlayerPage';
import { accountForTest } from '../../testing/accountForTest';
import { startCareer } from '../career/startCareer';
import type { ActiveCareer } from '../career/types';

let db: Database;
let career: ActiveCareer;
let back: string;
let benched: string;

async function topOf(position: 'RB', teamId: string, offset = 0) {
  const [row] = await db
    .select({ id: players.id })
    .from(players)
    .where(and(eq(players.position, position), eq(players.teamId, teamId)))
    .orderBy(desc(players.overallRating))
    .offset(offset)
    .limit(1);
  return row!.id;
}

const story = (week: number, playerId: string, title: string) => ({
  id: `news-${week}-${playerId}`,
  seasonId: career.seasonId,
  week,
  type: 'performance',
  importance: 2,
  title,
  body: 'Detroit Lions beat Cincinnati Bengals 41-35.',
  teamIds: ['team-det'],
  playerIds: [playerId],
  dedupeKey: `${career.seasonId}:${week}:performance:${playerId}`,
});

beforeAll(async () => {
  db = await createTestDatabase();
  vi.spyOn(console, 'log').mockImplementation(() => {});
  career = await startCareer(
    db,
    await accountForTest(db, '5c1a0000-0000-4000-8000-000000000104'),
    'team-det'
  );
  back = await topOf('RB', 'team-det');
  benched = await topOf('RB', 'team-det', 1);
  await db.update(seasons).set({ currentWeek: 4 }).where(eq(seasons.id, career.seasonId));
  await db
    .update(careerPlayers)
    .set({ teamId: 'team-sf' })
    .where(and(eq(careerPlayers.careerId, career.id), eq(careerPlayers.playerId, back)));
  await db.insert(playerStats).values({
    playerId: back,
    seasonId: career.seasonId,
    gamesPlayed: 3,
    carries: 60,
    rushingYards: 340,
    rushingTouchdowns: 3,
    receptions: 9,
    receivingYards: 70,
  });
  await db
    .insert(leagueNews)
    .values([
      story(1, back, 'He rushes for 152 yards'),
      story(3, back, 'He rushes for 182 yards'),
      story(4, back, 'Not played yet'),
      story(2, benched, 'Another back'),
    ]);
});

describe('loadPlayerPage', () => {
  it("reads the player on the career's roster, his season and this season's news", async () => {
    const page = await loadPlayerPage(db, back, career.seasonId);

    expect(page?.player).toMatchObject({ id: back, position: 'RB' });
    expect(page?.team?.id).toBe('team-sf');
    expect(page?.stats).toMatchObject({ gamesPlayed: 3, rushingYards: 340, receivingYards: 70 });
    expect(page?.news.map((news) => news.title)).toEqual([
      'He rushes for 182 yards',
      'He rushes for 152 yards',
    ]);
    expect(page?.news[0]?.teams.map((team) => team.id)).toEqual(['team-det']);
  });

  it('ranks him in the categories of his position where he has the stat', async () => {
    const page = await loadPlayerPage(db, back, career.seasonId);

    expect(page?.ranks.map((rank) => rank.category)).toEqual([
      'rushingYards',
      'rushingTouchdowns',
      'receivingYards',
    ]);
    expect(page?.ranks[0]).toMatchObject({ value: 340, rank: 1, ranked: 1 });
  });

  it('has no stats and no ranks for a player who has not played', async () => {
    const page = await loadPlayerPage(db, benched, career.seasonId);

    expect(page?.stats).toBeNull();
    expect(page?.ranks).toEqual([]);
  });

  it('has no page for a player off the roster', async () => {
    expect(await loadPlayerPage(db, 'no-such-player', career.seasonId)).toBeNull();
  });
});
