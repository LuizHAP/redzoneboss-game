import type { HubGame } from '@endzone/shared/types/hub';
import { describe, expect, it } from 'vitest';

import { playoffChoicesOf } from './playoffChoices';
import type { PlayoffChoicesInput } from './types';

const BOTH = { simulateRest: true, watch: true };
const WATCH_ONLY = { simulateRest: false, watch: true };
const PLAYOFFS = { status: 'playoffs' } as const;

function playoffGame(status: HubGame['status'], own: number, other: number): HubGame {
  const side = (id: string, score: number) => ({
    team: {
      id,
      city: id,
      name: id,
      abbreviation: id,
      primaryColor: '#000',
      secondaryColor: '#fff',
      logoUrl: null,
    },
    record: { wins: 12, losses: 5, ties: 0 },
    score,
    seed: 3,
  });
  return {
    id: 'wild-card',
    week: 18,
    status,
    scheduledDate: '2027-01-09',
    kickoff: { date: '2026-10-18', time: '1:00 PM' },
    live: null,
    matchup: { division: null, stadium: null },
    home: side('team-gb', own),
    away: side('team-chi', other),
    playoffRound: 'wild_card',
  };
}

function choices(input: Partial<PlayoffChoicesInput>) {
  return playoffChoicesOf({
    season: PLAYOFFS,
    teamId: 'team-gb',
    game: null,
    playoff: { seed: 3, finish: null },
    ...input,
  });
}

describe('what a team may do with a playoff round', () => {
  it('offers nothing outside the playoffs', () => {
    expect(choices({ season: { status: 'regular' }, playoff: { seed: null, finish: null } })).toBe(
      null
    );
    expect(
      choices({ season: { status: 'completed' }, playoff: { seed: 3, finish: 'wild_card' } })
    ).toBe(null);
  });

  it.each(['scheduled', 'in_progress'] as const)(
    'offers nothing while its own game is %s',
    (status) => {
      expect(choices({ game: playoffGame(status, 0, 0) })).toBe(null);
    }
  );

  it('offers both to a team that missed the playoffs', () => {
    expect(choices({ playoff: { seed: null, finish: null } })).toEqual(BOTH);
  });

  it('offers both to a team whose elimination is recorded', () => {
    expect(choices({ playoff: { seed: 6, finish: 'wild_card' } })).toEqual(BOTH);
  });

  it('offers both on the card that shows its playoff loss, before the round closes', () => {
    expect(choices({ game: playoffGame('completed', 17, 24) })).toEqual(BOTH);
  });

  it('offers nothing after a playoff win', () => {
    expect(choices({ game: playoffGame('completed', 24, 17) })).toBe(null);
  });

  it('offers only watching to the 1 seed resting through the Wild Card', () => {
    expect(choices({ playoff: { seed: 1, finish: null } })).toEqual(WATCH_ONLY);
  });
});
