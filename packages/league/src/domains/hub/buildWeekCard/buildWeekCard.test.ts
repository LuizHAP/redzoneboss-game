import type { HubGame } from '@endzone/shared/types/hub';
import { describe, it, expect } from 'vitest';

import { buildWeekCard } from './buildWeekCard';

function game(week: number, status: HubGame['status']): HubGame {
  const side = (id: string) => ({
    team: {
      id,
      city: id,
      name: id,
      abbreviation: id,
      primaryColor: '#000',
      secondaryColor: '#fff',
      logoUrl: null,
    },
    record: { wins: 0, losses: 0, ties: 0 },
    score: 0,
  });
  return {
    id: `game-${week}`,
    week,
    status,
    scheduledDate: '2026-10-18',
    home: side('team-gb'),
    away: side(`team-${week}`),
  };
}

const strength = { home: 74, away: 71 };

describe('buildWeekCard', () => {
  it.each(['scheduled', 'postponed'] as const)('is game day when the game is %s', (status) => {
    const teamGames = [game(6, 'completed'), game(7, status), game(8, 'scheduled')];

    expect(buildWeekCard({ currentWeek: 7, teamGames, strength })).toEqual({
      state: 'gameDay',
      game: teamGames[1],
      nextGame: teamGames[2],
      strength,
    });
  });

  it('is in progress when the game is being played', () => {
    const teamGames = [game(7, 'in_progress'), game(8, 'scheduled')];

    expect(buildWeekCard({ currentWeek: 7, teamGames, strength })).toEqual({
      state: 'inProgress',
      game: teamGames[0],
      nextGame: teamGames[1],
      strength,
    });
  });

  it('is week done when the game is completed, with the next game', () => {
    const teamGames = [game(7, 'completed'), game(9, 'scheduled'), game(8, 'scheduled')];

    expect(buildWeekCard({ currentWeek: 7, teamGames, strength })).toEqual({
      state: 'weekDone',
      game: teamGames[0],
      nextGame: teamGames[2],
      strength: null,
    });
  });

  it('is week done when the game is completed and no game is left', () => {
    const teamGames = [game(15, 'completed'), game(16, 'completed')];

    expect(buildWeekCard({ currentWeek: 16, teamGames, strength })).toEqual({
      state: 'weekDone',
      game: teamGames[1],
      nextGame: null,
      strength: null,
    });
  });

  it('is week done with no game in a bye that has a next game', () => {
    const teamGames = [game(6, 'completed'), game(8, 'scheduled')];

    expect(buildWeekCard({ currentWeek: 7, teamGames, strength: null })).toEqual({
      state: 'weekDone',
      game: null,
      nextGame: teamGames[1],
      strength: null,
    });
  });

  it('is no games when the team has no game this week and none after', () => {
    const teamGames = [game(15, 'completed'), game(16, 'completed')];

    expect(buildWeekCard({ currentWeek: 17, teamGames, strength: null })).toEqual({
      state: 'noGames',
      game: null,
      nextGame: null,
      strength: null,
    });
  });

  it('skips completed games when looking for the next game', () => {
    const teamGames = [game(7, 'completed'), game(8, 'completed'), game(9, 'scheduled')];

    expect(buildWeekCard({ currentWeek: 7, teamGames, strength }).nextGame).toBe(teamGames[2]);
  });

  it('is game day for a week-18 playoff game', () => {
    const teamGames = [game(16, 'completed'), game(18, 'scheduled')];

    expect(buildWeekCard({ currentWeek: 18, teamGames, strength })).toMatchObject({
      state: 'gameDay',
      game: teamGames[1],
      nextGame: null,
      strength,
    });
  });
});
