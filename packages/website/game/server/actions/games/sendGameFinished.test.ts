import type { Game } from '@endzone/database/schema/games';
import { describe, expect, it } from 'vitest';

import { sendGameFinished } from './sendGameFinished';

import type { VerifiedPlayer } from '@game/server/session/types';
import { serverEventsForTest } from '@game/server/testing/testAnalytics';

const player = { teamId: 'team-gb', authUserId: 'auth-1' } as VerifiedPlayer;
const game = { id: 'g1', week: 19, homeTeamId: 'team-gb', awayTeamId: 'team-sea' } as Game;

describe('sendGameFinished', () => {
  it('names the playoff round of a playoff game, and none for a regular-season one', () => {
    sendGameFinished(
      player,
      { ...game, playoffRound: 'divisional' },
      { homeScore: 24, awayScore: 20 },
      'snap'
    );
    sendGameFinished(
      player,
      { ...game, playoffRound: null },
      { homeScore: 10, awayScore: 20 },
      'snap'
    );

    expect(serverEventsForTest('game_finished').map((e) => e.properties)).toEqual([
      expect.objectContaining({ result: 'win', playoff_round: 'divisional' }),
      expect.objectContaining({ result: 'loss', playoff_round: null }),
    ]);
  });
});
