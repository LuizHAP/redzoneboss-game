import { describe, expect, it } from 'vitest';

import { generateDemoPlayerNames } from './demoPlayerNames';
import { demoTeams } from './demoTeams';
import { findRealMarks } from './findRealMarks';
import { readRealMarks } from './readRealMarks';
import type { CheckedLeague } from './types';

import { generateAllPlayers } from '@/db/seeds/data/players';
import { teamsData } from '@/db/seeds/data/teams';

describe('the demo league', () => {
  it('has no real mark', () => {
    const realMarks = readRealMarks();
    const playerIds = generateAllPlayers().map((player) => player.id);
    const league: CheckedLeague = {
      teams: demoTeams.map((team) => ({ ...team, name: team.city })),
      playerNames: generateDemoPlayerNames(playerIds, realMarks.athleteNames).map(
        (player) => `${player.firstName} ${player.lastName}`
      ),
    };

    expect(findRealMarks(league, realMarks)).toEqual([]);
  });

  it('covers every real team once, with three-letter abbreviations', () => {
    expect(demoTeams.map((team) => team.id).sort()).toEqual(
      teamsData.map((team) => team.id).sort()
    );
    expect(demoTeams.every((team) => /^[A-Z]{3}$/.test(team.abbreviation))).toBe(true);
  });

  it('gives every team its own stadium name', () => {
    expect(new Set(demoTeams.map((team) => team.stadiumName)).size).toBe(32);
  });
});
