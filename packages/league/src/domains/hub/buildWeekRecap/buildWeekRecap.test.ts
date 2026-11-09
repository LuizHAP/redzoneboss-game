import type { HubGame } from '@endzone/shared/types/hub';
import type { HubNewsItem } from '@endzone/shared/types/news';
import type { PlayoffRound } from '@endzone/shared/types/season';
import { describe, expect, it } from 'vitest';

import { buildWeekRecap } from './buildWeekRecap';
import type { BuildWeekRecapInput } from './types';

function game(
  week: number,
  home: string,
  away: string,
  options: { status?: HubGame['status']; date?: string; round?: PlayoffRound } = {}
): HubGame {
  const side = (id: string, score: number) => ({
    team: {
      id,
      city: id,
      name: id,
      abbreviation: id.replace('team-', '').toUpperCase(),
      primaryColor: '#000',
      secondaryColor: '#fff',
      logoUrl: null,
    },
    record: { wins: 0, losses: 0, ties: 0 },
    score,
    seed: null,
  });
  const status = options.status ?? 'completed';
  return {
    id: `game-${week}-${home}`,
    week,
    status,
    scheduledDate: options.date ?? '2026-10-18',
    kickoff: { date: '2026-10-18', time: '1:00 PM' },
    live: null,
    matchup: { division: null, stadium: null },
    home: side(home, status === 'completed' ? 27 : 0),
    away: side(away, status === 'completed' ? 20 : 0),
    playoffRound: options.round ?? null,
  };
}

const TEAM = 'team-gb';
const REGULAR = { status: 'regular', totalWeeks: 17 } as const;
const PLAYOFFS = { status: 'playoffs', totalWeeks: 17 } as const;
const NO_PLAYOFF = { seed: null, finish: null };

function recap(input: Partial<BuildWeekRecapInput> & Pick<BuildWeekRecapInput, 'games'>) {
  return buildWeekRecap({
    week: 7,
    teamId: TEAM,
    season: { ...REGULAR, displayedWeek: 8 },
    playoff: NO_PLAYOFF,
    highlights: [],
    ...input,
  });
}

describe('buildWeekRecap', () => {
  it("recaps the week just closed with the team's game first and the others in week order", () => {
    const own = game(7, TEAM, 'team-chi');
    const late = game(7, 'team-sf', 'team-sea', { date: '2026-10-19' });
    const early = game(7, 'team-dal', 'team-nyg', { date: '2026-10-17' });
    const games = [
      game(6, TEAM, 'team-min'),
      late,
      own,
      early,
      game(8, 'team-det', TEAM, { status: 'scheduled' }),
    ];

    expect(recap({ games })).toEqual({
      week: 7,
      playoffRound: null,
      teamGame: own,
      offReason: null,
      games: [early, late],
      highlights: [],
    });
  });

  it("puts the week's highlights on the recap as they were given", () => {
    const highlight: HubNewsItem = {
      id: 'n1',
      week: 7,
      type: 'record',
      importance: 3,
      title: 'Pat Passer sets the season best with 431 passing yards',
      body: 'Body',
      teamIds: [TEAM],
      playerIds: ['p1'],
      yours: true,
      teams: [],
    };

    expect(
      recap({ games: [game(7, TEAM, 'team-chi')], highlights: [highlight] })?.highlights
    ).toEqual([highlight]);
  });

  it("names a regular week without the team's game a bye", () => {
    const games = [
      game(7, 'team-dal', 'team-nyg'),
      game(8, TEAM, 'team-det', { status: 'scheduled' }),
    ];

    expect(recap({ games })).toMatchObject({ teamGame: null, offReason: 'bye', games: [games[0]] });
  });

  it('keeps a game that is not final with its saved status', () => {
    const unfinished = game(7, 'team-dal', 'team-nyg', { status: 'in_progress' });
    const games = [game(7, TEAM, 'team-chi'), unfinished];

    expect(recap({ games })?.games).toEqual([unfinished]);
  });

  it.each([
    ['the week being played, whose own game is already final', 8, [game(8, TEAM, 'team-chi')]],
    ['an older week', 6, [game(6, TEAM, 'team-min'), game(7, TEAM, 'team-chi')]],
    ['a future week', 9, [game(9, TEAM, 'team-chi', { status: 'scheduled' })]],
    ['a week without games', 17, [game(16, TEAM, 'team-chi')]],
    [
      'a week none of whose games is final',
      7,
      [game(7, TEAM, 'team-chi', { status: 'scheduled' })],
    ],
  ])('refuses %s', (_, week, games) => {
    expect(recap({ week, games, season: { ...REGULAR, displayedWeek: 8 } })).toBeNull();
  });

  it('recaps the Super Bowl once it completed the season', () => {
    const superBowl = game(21, 'team-kc', TEAM, { round: 'super_bowl' });

    expect(
      recap({
        week: 21,
        games: [superBowl],
        season: { status: 'completed', totalWeeks: 17, displayedWeek: 21 },
        playoff: { seed: 2, finish: 'super_bowl' },
      })
    ).toEqual({
      week: 21,
      playoffRound: 'super_bowl',
      teamGame: superBowl,
      offReason: null,
      games: [],
      highlights: [],
    });
  });

  it.each([
    ['outOfPlayoffs', NO_PLAYOFF],
    ['firstRoundBye', { seed: 1, finish: null }],
    ['eliminated', { seed: 6, finish: 'wild_card' }],
  ] as const)('says %s for a playoff round without the team', (offReason, playoff) => {
    const games = [game(18, 'team-dal', 'team-nyg', { round: 'wild_card' })];

    expect(
      recap({ week: 18, games, season: { ...PLAYOFFS, displayedWeek: 19 }, playoff })
    ).toMatchObject({ playoffRound: 'wild_card', teamGame: null, offReason });
  });
});
