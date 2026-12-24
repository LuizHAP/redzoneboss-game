import { demoRostersSchema } from '@endzone/league/services/demoGame/demoRostersSchema';
import { initTestDatabase } from '@endzone/league/testing/testDatabase';
import { beforeAll, describe, expect, it } from 'vitest';

import { buildDemoMatch } from './buildDemoMatch';
import { findRealMarks } from '../demoLeague/findRealMarks';
import { readRealMarks } from '../demoLeague/readRealMarks';

let built: Awaited<ReturnType<typeof buildDemoMatch>>;

beforeAll(async () => {
  built = await buildDemoMatch(await initTestDatabase());
});

describe('buildDemoMatch', () => {
  it('plays Kansas City at home against Philadelphia, each named by its city', () => {
    const { homeTeam, awayTeam } = built.teams;

    expect([homeTeam.id, awayTeam.id]).toEqual(['team-kc', 'team-phi']);
    expect([homeTeam.name, awayTeam.name]).toEqual([homeTeam.city, awayTeam.city]);
    expect([homeTeam.abbreviation, awayTeam.abbreviation]).toEqual(['KCY', 'PHL']);
    expect(homeTeam).not.toHaveProperty('logoUrl');
    expect(awayTeam).not.toHaveProperty('logoUrl');
    expect(homeTeam.primaryColor).toMatch(/^#/);
  });

  it('plays in a made-up stadium', () => {
    expect(built.teams.stadium).toEqual({
      id: 'stadium-kc',
      name: 'Heartland Field',
      city: 'Kansas City',
    });
  });

  it('carries no real nickname, abbreviation or stadium name', () => {
    const { homeTeam, awayTeam, stadium } = built.teams;
    const checked = [homeTeam, awayTeam].map((team) => ({
      city: team.city,
      name: team.name,
      abbreviation: team.abbreviation,
      stadiumName: stadium.name,
    }));
    const squads = [built.rosters.sharedHomeRoster!, built.rosters.sharedAwayRoster!];
    const squadMarks = squads.map((squad) => ({
      city: squad.teamCity,
      name: squad.teamName,
      abbreviation: squad.teamAbbreviation,
      stadiumName: stadium.name,
    }));

    expect(
      findRealMarks(
        { teams: [...checked, ...squadMarks], playerNames: [] },
        readRealMarks()
      ).filter((mark) => mark.kind !== 'duplicate')
    ).toEqual([]);
    expect([built.rosters.homeTeamAbbreviation, built.rosters.awayTeamAbbreviation]).toEqual([
      'KCY',
      'PHL',
    ]);
  });

  it('gives each squad a quarterback among its starters', () => {
    for (const squad of [built.rosters.sharedHomeRoster!, built.rosters.sharedAwayRoster!]) {
      expect(squad.starters.offense.qb).toBeTruthy();
    }
  });

  it('writes rosters the strict schema accepts', () => {
    expect(demoRostersSchema.safeParse(JSON.parse(JSON.stringify(built.rosters))).success).toBe(
      true
    );
  });
});
