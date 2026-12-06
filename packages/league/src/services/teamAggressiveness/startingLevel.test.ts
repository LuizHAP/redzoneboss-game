import { seasons, teams } from '@endzone/database/schema/schema';
import { eq } from 'drizzle-orm';
import { describe, expect, it } from 'vitest';

import { rosterFixture } from './rosterFixture';
import { startingLevel } from './startingLevel';
import { rosterScopeOfSeason } from '../../repositories/roster/rosterScopeOfSeason';
import { initTestDatabase } from '../../testing/testDatabase';
import { prepareTeamRoster } from '../instantGame/prepareTeamRoster';

const BALANCED = 1;
const AGGRESSIVE = 2;
const CONSERVATIVE = 0;

describe('startingLevel', () => {
  it('a neutral roster is balanced', () => {
    expect(startingLevel(rosterFixture())).toBe(BALANCED);
  });

  it('a pass-strong roster is aggressive', () => {
    expect(startingLevel(rosterFixture({ qb: 90, wr: 88, rb: 60, line: 60 }))).toBe(AGGRESSIVE);
  });

  it('a run-strong roster is conservative', () => {
    expect(startingLevel(rosterFixture({ qb: 60, wr: 60, rb: 90, line: 88 }))).toBe(CONSERVATIVE);
  });

  it('a higher overall nudges toward aggressive and a lower one toward conservative', () => {
    const tilted = { qb: 83, wr: 83, rb: 82, line: 82 };
    expect(startingLevel(rosterFixture({ ...tilted, defense: 82 }))).toBe(BALANCED);
    expect(startingLevel(rosterFixture({ ...tilted, defense: 100 }))).toBe(AGGRESSIVE);
    const reversed = { qb: 82, wr: 82, rb: 83, line: 83 };
    expect(startingLevel(rosterFixture({ ...reversed, defense: 82 }))).toBe(BALANCED);
    expect(startingLevel(rosterFixture({ ...reversed, defense: 55 }))).toBe(CONSERVATIVE);
  });

  it('is balanced and never throws without a roster', () => {
    expect(startingLevel(undefined)).toBe(BALANCED);
  });

  it('is balanced when a starter is missing', () => {
    const roster = rosterFixture({ qb: 99, wr: 99, rb: 40, line: 40 });
    roster.players = roster.players.filter((p) => p.id !== 'qb');
    expect(startingLevel(roster)).toBe(BALANCED);
  });

  it('is balanced when the starters are empty', () => {
    const roster = rosterFixture();
    roster.starters = {
      offense: {} as typeof roster.starters.offense,
      defense: {} as typeof roster.starters.defense,
      specialTeams: { k: '', p: '' },
    };
    expect(startingLevel(roster)).toBe(BALANCED);
  });
});

describe('startingLevel over the 32 real rosters', () => {
  it('puts between 15 % and 35 % of the teams on each extreme', async () => {
    const db = await initTestDatabase();
    const [season] = await db.select().from(seasons).where(eq(seasons.status, 'regular')).limit(1);
    const scope = await rosterScopeOfSeason(db, season!.id);
    const clubs = await db.select({ id: teams.id }).from(teams);
    const levels: number[] = [];
    for (const club of clubs) {
      levels.push(startingLevel(await prepareTeamRoster(db, club.id, scope, new Set())));
    }

    const share = (level: number) =>
      levels.filter((value) => value === level).length / levels.length;
    expect(levels).toHaveLength(32);
    expect(share(AGGRESSIVE)).toBeGreaterThanOrEqual(0.15);
    expect(share(AGGRESSIVE)).toBeLessThanOrEqual(0.35);
    expect(share(CONSERVATIVE)).toBeGreaterThanOrEqual(0.15);
    expect(share(CONSERVATIVE)).toBeLessThanOrEqual(0.35);
  });
});
