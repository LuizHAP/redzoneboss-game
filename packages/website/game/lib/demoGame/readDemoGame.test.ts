import { describe, expect, it, vi } from 'vitest';

import { beginDemoGame, recordDemoAnswer } from './demoGames';
import { readDemoGame } from './readDemoGame';

import { demoSituationFor } from '@game/__tests__/mocks/demoServer/demoServerAnswers';
import { demoFinish } from '@game/server/actions/demo/demoFinish';
import { demoKickoff } from '@game/server/actions/demo/demoKickoff';
import { demoSnap } from '@game/server/actions/demo/demoSnap';

vi.mock('@game/server/actions/demo/demoKickoff', () => ({ demoKickoff: vi.fn() }));
vi.mock('@game/server/actions/demo/demoSnap', () => ({ demoSnap: vi.fn() }));
vi.mock('@game/server/actions/demo/demoFinish', () => ({ demoFinish: vi.fn() }));

const teams = { homeTeamId: 'team-kc', awayTeamId: 'team-phi' };

describe('readDemoGame', () => {
  it('builds the saved game from what the browser was told, calling no action', () => {
    const end = beginDemoGame({ gameId: 'demo-1', situation: demoSituationFor(0) }, teams);
    recordDemoAnswer('demo-1', {
      situation: demoSituationFor(3),
      nextSnap: 3,
      gameState: {
        homeScore: 7,
        awayScore: 0,
        quarter: 1,
        timeRemaining: '10:12',
        possession: 'away',
        isCompleted: false,
      },
      nextDown: { down: 1, distance: 10, yardLine: 25, fieldPosition: 'Own 25' },
      plays: [
        {
          quarter: 1,
          time: '12:00',
          down: 1,
          distance: 10,
          yardLine: 25,
          playType: 'run',
          result: 'rush',
          yardsGained: 3,
          description: 'Runs',
          teamId: 'team-kc',
          isScoring: false,
        },
      ],
    });

    const saved = readDemoGame('demo-1');

    expect(saved).toMatchObject({
      gameState: { homeScore: 7, timeRemaining: '10:12', possession: 'away' },
      nextDown: { down: 1, distance: 10, yardLine: 25 },
      nextSnap: 3,
      week: [],
    });
    expect(saved?.plays).toHaveLength(1);
    expect(demoKickoff).not.toHaveBeenCalled();
    expect(demoSnap).not.toHaveBeenCalled();
    expect(demoFinish).not.toHaveBeenCalled();
    end();
  });

  it('answers null for a game that is not registered', () => {
    expect(readDemoGame('demo-unknown')).toBeNull();
  });
});
