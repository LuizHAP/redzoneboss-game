import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { PGlite } from '@electric-sql/pglite';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import { SUPABASE_PLATFORM_STUBS } from '../testing/supabasePlatformStubs';

const MIGRATIONS_DIR = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  '../../../../supabase/migrations'
);
const MIGRATION = '20261025204059_full_season_cycle.sql';

function migrationsBefore(name: string): string[] {
  return fs
    .readdirSync(MIGRATIONS_DIR)
    .filter((file) => file.endsWith('.sql') && file < name)
    .sort()
    .map((file) => fs.readFileSync(path.join(MIGRATIONS_DIR, file), 'utf8'));
}

describe('the full season cycle migration on a database with careers', () => {
  let db: PGlite;

  beforeAll(async () => {
    db = new PGlite();
    await db.exec(SUPABASE_PLATFORM_STUBS);
    for (const migration of migrationsBefore(MIGRATION)) await db.exec(migration);

    // A career started before the migration, with its copy of three players.
    await db.exec(`
      set session_replication_role = replica;
      insert into users (id, email, username) values ('5c1a0000-0000-4000-8000-000000000c01', 'gm@example.test', 'old_career_gm');
      insert into careers (id, user_id, team_id)
        select 'career-old', '5c1a0000-0000-4000-8000-000000000c01', id from teams limit 1;
      insert into seasons (id, career_id, year, name, status, current_week, total_weeks)
        values ('season-old', 'career-old', 2026, '2026 NFL Season', 'regular', 9, 18);
      insert into career_players (career_id, player_id, team_id, status, salary, contract_years)
        select 'career-old', id, team_id, status, salary, contract_years
        from players order by id limit 3;
      set session_replication_role = origin;
    `);
    await db.exec(fs.readFileSync(path.join(MIGRATIONS_DIR, MIGRATION), 'utf8'));
  }, 120_000);

  afterAll(async () => {
    await db.close();
  });

  it("gives the existing career players the league's age, experience and rating", async () => {
    const { rows } = await db.query<{ same: boolean }>(`
      select cp.age = p.age and cp.experience = p.experience
        and cp.overall_rating = p.overall_rating as same
      from career_players cp join players p on p.id = cp.player_id
      where cp.career_id = 'career-old'
    `);
    expect(rows).toHaveLength(3);
    expect(rows.every((row) => row.same)).toBe(true);
  });

  // The site in production is one release behind when the migration lands.
  it("still takes the previous release's career start, which writes none of the new columns", async () => {
    await db.exec(`
      insert into career_players (career_id, player_id, team_id, status, salary, contract_years,
        is_starter, depth_chart_position)
      select 'career-old', id, team_id, status, salary, contract_years, is_starter,
        depth_chart_position
      from players
      where id not in (select player_id from career_players where career_id = 'career-old')
      order by id limit 2
    `);
    const { rows } = await db.query<{ n: number }>(
      `select count(*)::int as n from career_players where career_id = 'career-old' and age is null`
    );
    expect(rows[0]?.n).toBe(2);
  });

  it('ends the 2026 regular season at week 17, for the base season and its career copies', async () => {
    const { rows } = await db.query<{ total_weeks: number }>(
      `select total_weeks from seasons where year = 2026`
    );
    expect(rows.length).toBeGreaterThanOrEqual(2);
    expect(rows.every((row) => row.total_weeks === 17)).toBe(true);
  });

  it('accepts a retired player', async () => {
    await db.exec(`update career_players set status = 'retired', team_id = null
      where career_id = 'career-old' and player_id = (select min(player_id) from career_players)`);
    await db.exec(`update players set status = 'retired'
      where id = (select min(player_id) from career_players)`);
    const { rows } = await db.query<{ n: number }>(
      `select count(*)::int as n from career_players where status = 'retired'`
    );
    expect(rows[0]?.n).toBe(1);
  });
});
