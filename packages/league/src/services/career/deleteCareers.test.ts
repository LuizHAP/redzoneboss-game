import { careers } from '@endzone/database/schema/careers';
import { createTestDatabase } from '@endzone/database/testing/testDatabase';
import type { Database } from '@endzone/database/types';
import { eq, sql } from 'drizzle-orm';
import { beforeEach, describe, expect, it } from 'vitest';

import { deleteCareers } from './deleteCareers';
import { CareerBusyError } from '../../errors/careerBusyError';
import { accountForTest } from '../../testing/accountForTest';
import { careerWithEverythingForTest } from '../../testing/careerWithEverythingForTest';
import { countRowsForTest } from '../../testing/countRowsForTest';
import { rowsForTest } from '../../testing/rowsForTest';
import { FAST_FORWARD_LAPSE_MS } from '../fastForward/types';

const USER = '5c1a0000-0000-4000-8000-0000000000a1';
const OTHER = '5c1a0000-0000-4000-8000-0000000000b2';
const NO_CAREER = '5c1a0000-0000-4000-8000-0000000000c3';

const CAREER_TABLES = [
  'career_dismissals',
  'career_employed_offers',
  'career_game_points',
  'career_job_offers',
  'career_job_standings',
  'career_players',
  'career_press_questions',
  'career_season_goals',
  'career_trade_players',
  'career_trades',
  'careers',
  'coach_firings',
  'decided_plays',
  'draft_picks',
  'draft_prospects',
  'drafts',
  'games',
  'injuries',
  'league_news',
  'live_games',
  'offseason_player_changes',
  'player_attributes',
  'player_stats',
  'players',
  'plays',
  'season_cards',
  'seasons',
  'team_game_stats',
  'team_stats',
];

let db: Database;

async function otherPlayersRows() {
  const [row] = await rowsForTest(
    db,
    sql`
    select
      (select jsonb_agg(c order by c.id) from careers c where c.user_id = ${OTHER}) as careers,
      (select jsonb_agg(s order by s.id) from seasons s
        join careers c on c.id = s.career_id where c.user_id = ${OTHER}) as seasons,
      (select jsonb_agg(p order by p.career_id, p.player_id) from career_players p
        join careers c on c.id = p.career_id where c.user_id = ${OTHER}) as roster,
      (select jsonb_agg(g order by g.id) from career_game_points g where g.user_id = ${OTHER}) as points,
      (select jsonb_agg(g order by g.id) from games g where g.season_id = 'season-2026') as base_games,
      (select jsonb_agg(p order by p.id) from players p where p.career_id is null) as league_players`
  );
  return row;
}

beforeEach(async () => {
  db = await createTestDatabase();
  await accountForTest(db, USER);
  await accountForTest(db, OTHER);
  await accountForTest(db, NO_CAREER);
});

describe('deleteCareers', () => {
  it('leaves no row of the admin and changes nothing else, by count and by row', async () => {
    await careerWithEverythingForTest(db, OTHER, 'team-buf');
    const baseline = await countRowsForTest(db);
    const otherBefore = await otherPlayersRows();
    const built = await careerWithEverythingForTest(db, USER);
    const loaded = await countRowsForTest(db);
    for (const table of CAREER_TABLES) {
      expect(loaded[table], `the fixture writes a row in ${table}`).toBeGreaterThan(
        baseline[table]!
      );
    }

    await deleteCareers(db, USER);

    expect(await countRowsForTest(db)).toEqual(baseline);
    expect(await db.select().from(careers).where(eq(careers.userId, USER))).toEqual([]);
    expect(await otherPlayersRows()).toEqual(otherBefore);
    expect(built.ended.id).not.toBe(built.active.id);
  });

  it('answers how many careers it deleted and where the active one was', async () => {
    const { active } = await careerWithEverythingForTest(db, USER, 'team-gb');

    expect(await deleteCareers(db, USER)).toEqual({
      careersDeleted: 2,
      active: { careerId: active.id, teamId: 'team-gb', year: 2026, week: 1 },
    });
  });

  it('does nothing for a user with no career', async () => {
    await careerWithEverythingForTest(db, OTHER, 'team-buf');
    const before = await countRowsForTest(db);

    expect(await deleteCareers(db, NO_CAREER)).toEqual({ careersDeleted: 0, active: null });
    expect(await countRowsForTest(db)).toEqual(before);
  });

  it('rolls every row back when the delete fails midway', async () => {
    const { active } = await careerWithEverythingForTest(db, USER);
    const [season] = await rowsForTest<{ id: string }>(
      db,
      sql`select id from seasons where career_id = ${active.id}`
    );
    await db.execute(
      sql`insert into game_settings (id, current_season_id) values ('default', ${season!.id})
          on conflict (id) do update set current_season_id = excluded.current_season_id`
    );
    const before = await countRowsForTest(db);

    await expect(deleteCareers(db, USER)).rejects.toThrow();

    expect(await countRowsForTest(db)).toEqual(before);
  });

  it('knows every table that points at what a career owns', async () => {
    const children = await rowsForTest<{ child: string }>(
      db,
      sql`
      select distinct c.conrelid::regclass::text as child
      from pg_constraint c
      where c.contype = 'f'
        and c.confrelid::regclass::text in (
          'careers', 'seasons', 'games', 'players', 'drafts', 'career_dismissals', 'career_trades'
        )
      order by 1`
    );

    const handled = new Set([...CAREER_TABLES, 'game_settings']);
    expect(children.map((row) => row.child).filter((name) => !handled.has(name))).toEqual([]);
  });

  describe('while an admin fast-forwards one of the careers', () => {
    async function hold(careerId: string, touchedAt: Date) {
      const mark = {
        adminUserId: OTHER,
        target: { kind: 'superBowl' },
        fromYear: 2026,
        fromWeek: 1,
        startedAt: touchedAt.toISOString(),
        touchedAt: touchedAt.toISOString(),
      };
      await db.execute(
        sql`update careers set fast_forward = ${JSON.stringify(mark)}::jsonb where id = ${careerId}`
      );
    }

    it('refuses with a busy error and deletes nothing', async () => {
      const { active } = await careerWithEverythingForTest(db, USER);
      await hold(active.id, new Date());
      const before = await countRowsForTest(db);

      await expect(deleteCareers(db, USER)).rejects.toBeInstanceOf(CareerBusyError);

      expect(await countRowsForTest(db)).toEqual(before);
    });

    it('deletes once the mark has lapsed', async () => {
      const { active } = await careerWithEverythingForTest(db, USER);
      await hold(active.id, new Date(Date.now() - FAST_FORWARD_LAPSE_MS - 1000));

      expect((await deleteCareers(db, USER)).careersDeleted).toBe(2);
    });
  });
});
