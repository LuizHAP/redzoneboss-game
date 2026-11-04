import { leagueRules, players } from '@endzone/database/schema/schema';
import { eq } from 'drizzle-orm';
import { beforeAll, describe, expect, it } from 'vitest';

import type { Database } from '@/db/connection';
import { findAthlete, indexAthletes } from '@/db/demoLeague/athleteIndex';
import { readNameList } from '@/db/demoLeague/readNameList';
import { STARTING_SLOTS } from '@/db/realRosters/fillStartingSlots';
import { generatedRatings } from '@/db/realRosters/generatedRatings';
import { findStar, STAR_LIST } from '@/db/realRosters/importReport';
import type { ImportedPlayer } from '@/db/realRosters/types';
import { initTestDatabase } from '@/tests/testDatabase';

let db: Database;
let roster: ImportedPlayer[];

beforeAll(async () => {
  db = await initTestDatabase();
  roster = (await db.select().from(players)) as ImportedPlayer[];
});

const byTeam = () => {
  const teams = new Map<string, ImportedPlayer[]>();
  for (const player of roster)
    teams.set(player.teamId, [...(teams.get(player.teamId) ?? []), player]);
  return teams;
};

describe('the real rosters migration', () => {
  it('replaces every generated player with the real ones', () => {
    expect(roster.filter((player) => player.id.startsWith('player-'))).toEqual([]);
    expect(byTeam().size).toBe(32);
    expect(new Set(roster.map((player) => player.id)).size).toBe(roster.length);
  });

  it('gives every team an active player for every starting slot', () => {
    const short = [...byTeam()].flatMap(([teamId, team]) =>
      STARTING_SLOTS.filter(
        (slot) =>
          team.filter((p) => p.status === 'active' && slot.positions.includes(p.position)).length <
          slot.count
      ).map((slot) => `${teamId} ${slot.positions.join('/')}`)
    );

    expect(short).toEqual([]);
  });

  it('keeps every rating between 45 and the best rating the generated roster had there', () => {
    const generated = generatedRatings();
    // Following the depth chart swaps ratings inside a slot group, such as DT and NT.
    const best = (position: ImportedPlayer['position']) =>
      Math.max(
        ...(
          STARTING_SLOTS.find((slot) => slot.positions.includes(position))?.positions ?? [position]
        ).map((p) => generated.get(p)?.[0] ?? 0)
      );

    const outside = roster.filter(
      (p) => p.overallRating < 45 || p.overallRating > best(p.position)
    );

    expect(outside).toEqual([]);
  });

  it('rates every star on the list 85 or higher', () => {
    const stars = STAR_LIST.map((star) => [star, findStar(roster, star)?.overallRating]);

    expect(stars.filter(([, rating]) => rating === undefined || (rating as number) < 85)).toEqual(
      []
    );
  });

  it('starts the quarterback each team’s depth chart starts', () => {
    const starter = (teamId: string) =>
      roster.find((p) => p.teamId === teamId && p.position === 'QB' && p.isStarter);

    expect(
      ['team-kc', 'team-buf', 'team-cin'].map((teamId) => {
        const qb = starter(teamId);
        return qb && `${qb.firstName} ${qb.lastName}`;
      })
    ).toEqual(['Patrick Mahomes', 'Josh Allen', 'Joe Burrow']);
  });

  it('keeps payrolls near the 2026 cap and rosters within the 2026 limits', async () => {
    const [rules] = await db.select().from(leagueRules).where(eq(leagueRules.id, 'default'));
    const teams = [...byTeam().values()];
    const shares = teams
      .map((team) => team.reduce((sum, p) => sum + p.salary, 0) / rules!.salaryCap)
      .sort((a, b) => a - b);

    expect(rules).toMatchObject({
      salaryCap: 301_100_000,
      activeRosterLimit: 55,
      practiceSquadLimit: 17,
    });
    expect(shares.at(-1)).toBeLessThanOrEqual(1.1);
    expect(shares[16]).toBeGreaterThan(0.8);
    expect(shares[16]).toBeLessThan(1);
    for (const team of teams) {
      expect(team.filter((p) => p.status === 'active').length).toBeLessThanOrEqual(55);
      expect(team.filter((p) => p.status === 'practice_squad').length).toBeLessThanOrEqual(17);
    }
  });

  it('puts every active player on the athlete list the demo league avoids', () => {
    const athletes = indexAthletes([
      ...readNameList('athleteNames.txt'),
      ...readNameList('formerAthleteNames.txt'),
    ]);

    const missing = roster
      .filter((p) => p.status === 'active')
      .map((p) => `${p.firstName} ${p.lastName}`)
      .filter((name) => findAthlete(athletes, name) === undefined);

    expect(missing).toEqual([]);
  });
});
