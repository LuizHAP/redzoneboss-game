import type { HubGame } from '@endzone/shared/types/hub';
import { describe, it, expect } from 'vitest';

import { buildWeekCard } from './buildWeekCard';
import type { BuildWeekCardInput } from './types';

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
    seed: null,
  });
  return {
    id: `game-${week}`,
    week,
    status,
    scheduledDate: '2026-10-18',
    kickoff: { date: '2026-10-18', time: '1:00 PM' },
    live: null,
    matchup: { division: null, stadium: null },
    home: side('team-gb'),
    away: side(`team-${week}`),
    playoffRound: null,
  };
}

const strength = { home: 74, away: 71 };
const REGULAR = { status: 'regular', totalWeeks: 17 } as const;
const PLAYOFFS = { status: 'playoffs', totalWeeks: 17 } as const;
const NO_PLAYOFF = { seed: null, finish: null };

function card(input: Partial<BuildWeekCardInput> & Pick<BuildWeekCardInput, 'currentWeek'>) {
  return buildWeekCard({
    teamId: 'team-gb',
    teamGames: [],
    strength: null,
    season: REGULAR,
    playoff: NO_PLAYOFF,
    ...input,
  });
}

describe('buildWeekCard', () => {
  it.each(['scheduled', 'postponed'] as const)('is game day when the game is %s', (status) => {
    const teamGames = [game(6, 'completed'), game(7, status), game(8, 'scheduled')];

    expect(card({ currentWeek: 7, teamGames, strength })).toEqual({
      state: 'gameDay',
      game: teamGames[1],
      nextGame: teamGames[2],
      strength,
      offWeek: null,
      advance: null,
    });
  });

  it('is in progress when the game is being played', () => {
    const teamGames = [game(7, 'in_progress'), game(8, 'scheduled')];

    expect(card({ currentWeek: 7, teamGames, strength })).toMatchObject({
      state: 'inProgress',
      game: teamGames[0],
      nextGame: teamGames[1],
      strength,
      advance: null,
    });
  });

  it('is week done when the game is completed, with the next game and the next week', () => {
    const teamGames = [game(7, 'completed'), game(9, 'scheduled'), game(8, 'scheduled')];

    expect(card({ currentWeek: 7, teamGames, strength })).toEqual({
      state: 'weekDone',
      game: teamGames[0],
      nextGame: teamGames[2],
      strength: null,
      offWeek: null,
      advance: { week: 7, label: 'Advance to week 8' },
    });
  });

  it('skips completed games when looking for the next game', () => {
    const teamGames = [game(7, 'completed'), game(8, 'completed'), game(9, 'scheduled')];

    expect(card({ currentWeek: 7, teamGames, strength }).nextGame).toBe(teamGames[2]);
  });

  it('is a bye with the advance when the team has no game in a regular-season week', () => {
    const teamGames = [game(6, 'completed'), game(8, 'scheduled')];

    expect(card({ currentWeek: 7, teamGames })).toEqual({
      state: 'weekDone',
      game: null,
      nextGame: teamGames[1],
      strength: null,
      offWeek: 'bye',
      advance: { week: 7, label: 'Advance to week 8' },
    });
  });

  it('starts the playoffs from the last regular-season week, with or without a team game', () => {
    const played = [game(16, 'completed'), game(17, 'completed')];
    expect(card({ currentWeek: 17, teamGames: played })).toMatchObject({
      state: 'weekDone',
      offWeek: null,
      advance: { week: 17, label: 'Start the playoffs' },
    });

    const emptyWeek = [game(15, 'completed'), game(16, 'completed')];
    expect(card({ currentWeek: 17, teamGames: emptyWeek })).toMatchObject({
      state: 'weekDone',
      game: null,
      offWeek: 'awaitingPlayoffs',
      advance: { week: 17, label: 'Start the playoffs' },
    });
  });

  it('is game day for a playoff game', () => {
    const teamGames = [game(16, 'completed'), game(18, 'scheduled')];

    expect(
      card({
        currentWeek: 18,
        teamGames,
        strength,
        season: PLAYOFFS,
        playoff: { seed: 2, finish: null },
      })
    ).toMatchObject({ state: 'gameDay', game: teamGames[1], strength, advance: null });
  });

  it('names the next round after a playoff week', () => {
    const labels = [18, 19, 20, 21].map(
      (week) =>
        card({ currentWeek: week, season: PLAYOFFS, playoff: { seed: 3, finish: 'wild_card' } })
          .advance?.label
    );

    expect(labels).toEqual([
      'Advance to the Divisional round',
      'Advance to the Conference Championships',
      'Advance to the Super Bowl',
      'Finish the season',
    ]);
  });

  it('tells a team out of the playoffs from an eliminated one and from the 1 seed at rest', () => {
    const offWeek = (seed: number | null, finish: 'wild_card' | null) =>
      card({ currentWeek: 18, season: PLAYOFFS, playoff: { seed, finish } }).offWeek;

    expect(offWeek(null, null)).toBe('missedPlayoffs');
    expect(offWeek(5, 'wild_card')).toBe('eliminated');
    expect(offWeek(1, null)).toBe('bye');
  });

  it('offers simulating or watching the rest on the card that shows a playoff loss', () => {
    const lost = { ...game(18, 'completed'), playoffRound: 'wild_card' as const };
    lost.away = { ...lost.away, score: 27 };

    expect(
      card({
        currentWeek: 18,
        teamGames: [lost],
        season: PLAYOFFS,
        playoff: { seed: 4, finish: null },
      }).playoffChoices
    ).toEqual({ simulateRest: true, watch: true });
  });

  it('offers only watching to the 1 seed at rest, and nothing in the regular season', () => {
    expect(
      card({ currentWeek: 18, season: PLAYOFFS, playoff: { seed: 1, finish: null } }).playoffChoices
    ).toEqual({ simulateRest: false, watch: true });
    expect(card({ currentWeek: 9 })).not.toHaveProperty('playoffChoices');
  });

  it('is season complete once the Super Bowl is over, with nothing to advance', () => {
    expect(
      card({
        currentWeek: 22,
        teamGames: [game(21, 'completed')],
        season: { status: 'completed', totalWeeks: 17 },
      })
    ).toMatchObject({ state: 'seasonComplete', game: null, offWeek: null, advance: null });
  });

  it('is no games before a season starts', () => {
    expect(card({ currentWeek: 1, season: { status: 'upcoming', totalWeeks: 17 } })).toMatchObject({
      state: 'noGames',
      advance: null,
    });
  });
});
