import { games } from '@endzone/database/schema/games';
import { leagueNews, type NewLeagueNews } from '@endzone/database/schema/leagueNews';
import { players } from '@endzone/database/schema/players';
import { seasons } from '@endzone/database/schema/seasons';
import { createTestDatabase } from '@endzone/database/testing/testDatabase';
import type { Database } from '@endzone/database/types';
import { and, eq, lte } from 'drizzle-orm';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { listLeagueNews } from './listLeagueNews';
import { loadNewsPage, NEWS_PAGE_SIZE } from './loadNewsPage';
import { careerSeasonForTest } from '../../testing/careerSeasonForTest';
import { loadHubSnapshot } from '../hub/hubSnapshotService';
import { loadPlayerPage } from '../playerPage/loadPlayerPage';

let db: Database;
let seasonId: string;

async function addNews(items: Array<Partial<NewLeagueNews> & { id: string }>) {
  await db.insert(leagueNews).values(
    items.map((item) => ({
      seasonId,
      week: 1,
      type: 'result',
      importance: 1,
      title: `Title ${item.id}`,
      body: 'Body',
      teamIds: ['team-gb'],
      dedupeKey: `${seasonId}:${item.id}`,
      ...item,
    }))
  );
}

beforeEach(async () => {
  db = await createTestDatabase();
  vi.spyOn(console, 'log').mockImplementation(() => {});
  seasonId = (await careerSeasonForTest(db)).seasonId;
});

describe('listLeagueNews', () => {
  beforeEach(async () => {
    await addNews([
      { id: 'a', week: 1, importance: 3 },
      { id: 'b', week: 2, importance: 1 },
      { id: 'c', week: 2, importance: 3, type: 'record' },
      { id: 'd', week: 3, importance: 2 },
    ]);
  });

  it('lists the newest week first, then importance, then id', async () => {
    const { items } = await listLeagueNews(db, { seasonId, throughWeek: 3, page: 1, pageSize: 10 });

    expect(items.map((item) => item.id)).toEqual(['d', 'c', 'b', 'a']);
  });

  it('never returns a week past the one asked for', async () => {
    const { items } = await listLeagueNews(db, { seasonId, throughWeek: 2, page: 1, pageSize: 10 });

    expect(items.map((item) => item.id)).toEqual(['c', 'b', 'a']);
  });

  it('filters by type', async () => {
    const { items } = await listLeagueNews(db, {
      seasonId,
      throughWeek: 3,
      type: 'record',
      page: 1,
      pageSize: 10,
    });

    expect(items.map((item) => item.id)).toEqual(['c']);
  });

  it('lists only the coaching items of the season through the current week', async () => {
    await addNews([
      { id: 'fire', week: 3, type: 'coaching', importance: 2 },
      { id: 'late', week: 4, type: 'coaching', importance: 2 },
    ]);

    const { items } = await listLeagueNews(db, {
      seasonId,
      throughWeek: 3,
      type: 'coaching',
      page: 1,
      pageSize: 10,
    });

    expect(items.map((item) => item.id)).toEqual(['fire']);
  });

  it('pages and says whether there is more', async () => {
    const first = await listLeagueNews(db, { seasonId, throughWeek: 3, page: 1, pageSize: 3 });
    const second = await listLeagueNews(db, { seasonId, throughWeek: 3, page: 2, pageSize: 3 });

    expect([first.items.length, first.hasMore]).toEqual([3, true]);
    expect([second.items.map((item) => item.id), second.hasMore]).toEqual([['a'], false]);
  });
});

describe('loadNewsPage', () => {
  it('shows only the weeks the career has played, marks its own team and carries the teams', async () => {
    await db.update(seasons).set({ currentWeek: 3 }).where(eq(seasons.id, seasonId));
    await addNews([
      { id: 'a', week: 2, teamIds: ['team-gb', 'team-chi'] },
      { id: 'b', week: 2, teamIds: ['team-dal', 'team-sf'] },
      { id: 'future', week: 3, importance: 3 },
    ]);

    const page = await loadNewsPage(db, 'team-gb', { type: null, page: 1 }, seasonId);

    expect(page).toMatchObject({ page: 1, hasMore: false, type: null });
    expect(page!.items.map((item) => [item.id, item.yours])).toEqual([
      ['a', true],
      ['b', false],
    ]);
    expect(page!.items[0]!.teams.map((team) => team.id)).toEqual(['team-gb', 'team-chi']);
    expect(page!.items[0]!.teams[0]).toHaveProperty('primaryColor');
  });

  it('holds 20 items to a page', async () => {
    await db.update(seasons).set({ currentWeek: 2 }).where(eq(seasons.id, seasonId));
    await addNews(Array.from({ length: NEWS_PAGE_SIZE + 1 }, (_, i) => ({ id: `n${i}` })));

    const page = await loadNewsPage(db, 'team-gb', { type: null, page: 1 }, seasonId);
    const next = await loadNewsPage(db, 'team-gb', { type: null, page: 2 }, seasonId);

    expect([page!.items.length, page!.hasMore]).toEqual([NEWS_PAGE_SIZE, true]);
    expect([next!.items.length, next!.hasMore]).toEqual([1, false]);
  });

  it('is null when there is no season', async () => {
    expect(await loadNewsPage(db, 'team-gb', { type: null, page: 1 }, 'missing')).toBeNull();
  });

  it('names the players a story is about, so the page can link them', async () => {
    const [passer] = await db
      .select({ id: players.id, firstName: players.firstName, lastName: players.lastName })
      .from(players)
      .where(eq(players.teamId, 'team-gb'))
      .limit(1);
    await db.update(seasons).set({ currentWeek: 2 }).where(eq(seasons.id, seasonId));
    await addNews([
      { id: 'perf', type: 'performance', playerIds: [passer!.id] },
      { id: 'result', type: 'result' },
    ]);

    const page = await loadNewsPage(db, 'team-gb', { type: null, page: 1 }, seasonId);

    expect(page!.items.find((item) => item.id === 'perf')?.players).toEqual([
      { id: passer!.id, name: `${passer!.firstName} ${passer!.lastName}` },
    ]);
    expect(page!.items.find((item) => item.id === 'result')?.players).toEqual([]);
  });
});

describe('the Central news', () => {
  it('holds the five best of the played weeks, most important first, then newest', async () => {
    await db.update(seasons).set({ currentWeek: 4 }).where(eq(seasons.id, seasonId));
    await addNews([
      { id: 'a', week: 1, importance: 3 },
      { id: 'b', week: 2, importance: 3 },
      { id: 'c', week: 3, importance: 1 },
      { id: 'd', week: 3, importance: 2 },
      { id: 'e', week: 2, importance: 2 },
      { id: 'f', week: 1, importance: 1 },
      { id: 'future', week: 4, importance: 3 },
    ]);

    const hub = await loadHubSnapshot(db, 'team-gb', seasonId);

    expect(hub!.news.map((item) => item.id)).toEqual(['b', 'a', 'd', 'e', 'c']);
    expect(hub!.news[0]!.yours).toBe(true);
  });

  it("carries the career team's coaching item of importance 3 among the top items", async () => {
    await db.update(seasons).set({ currentWeek: 4 }).where(eq(seasons.id, seasonId));
    await addNews([
      { id: 'a', week: 3, importance: 2 },
      { id: 'own', week: 1, importance: 3, type: 'coaching', teamIds: ['team-gb'] },
    ]);

    const hub = await loadHubSnapshot(db, 'team-gb', seasonId);

    expect(hub!.news[0]).toMatchObject({ id: 'own', type: 'coaching', yours: true });
  });

  it('is empty before any week was played', async () => {
    expect((await loadHubSnapshot(db, 'team-gb', seasonId))!.news).toEqual([]);
  });

  it("puts the recapped week's importance 3 news on the recap", async () => {
    await db.update(seasons).set({ currentWeek: 3 }).where(eq(seasons.id, seasonId));
    await db
      .update(games)
      .set({ status: 'completed', homeScore: 20, awayScore: 17, quarter: 4 })
      .where(and(eq(games.seasonId, seasonId), lte(games.week, 2)));
    await addNews([
      { id: 'a', week: 1, importance: 3 },
      { id: 'b', week: 2, importance: 3 },
      { id: 'c', week: 2, importance: 2 },
    ]);

    const hub = await loadHubSnapshot(db, 'team-gb', seasonId, 2);

    expect(hub!.recap?.highlights.map((item) => item.id)).toEqual(['b']);
  });
});

describe('market news on the pages', () => {
  it('lists only market rows for the market type, newest first', async () => {
    await addNews([
      { id: 'a', week: 1, type: 'market' },
      { id: 'b', week: 2, type: 'market' },
      { id: 'c', week: 2, type: 'result' },
    ]);

    const { items } = await listLeagueNews(db, {
      seasonId,
      throughWeek: 3,
      type: 'market',
      page: 1,
      pageSize: 10,
    });

    expect(items.map((item) => item.id)).toEqual(['b', 'a']);
  });

  it('lists a week 0 market row at stored week 1 and none of the stored week', async () => {
    await db.update(seasons).set({ currentWeek: 1 }).where(eq(seasons.id, seasonId));
    await addNews([
      { id: 'offseason', week: 0, type: 'market' },
      { id: 'open', week: 1, type: 'market' },
    ]);

    const page = await loadNewsPage(db, 'team-gb', { type: 'market', page: 1 }, seasonId);

    expect(page!.items.map((item) => [item.id, item.week])).toEqual([['offseason', 0]]);
  });

  it('shows on the page of the player it names, with its week 0', async () => {
    const [player] = await db
      .select({ id: players.id })
      .from(players)
      .where(eq(players.teamId, 'team-gb'))
      .limit(1);
    await db.update(seasons).set({ currentWeek: 1 }).where(eq(seasons.id, seasonId));
    await addNews([{ id: 'signing', week: 0, type: 'market', playerIds: [player!.id] }]);

    const page = await loadPlayerPage(db, player!.id, seasonId);

    expect(page!.news.map((item) => [item.id, item.type, item.week])).toEqual([
      ['signing', 'market', 0],
    ]);
  });
});
