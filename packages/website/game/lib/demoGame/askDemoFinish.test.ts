import { beforeEach, describe, expect, it, vi } from 'vitest';

import { askDemoFinish } from './askDemoFinish';
import { beginDemoGame, demoGameOf } from './demoGames';

import {
  demoSituationFor,
  finishedAnswer,
} from '@game/__tests__/mocks/demoServer/demoServerAnswers';
import { demoFinish } from '@game/server/actions/demo/demoFinish';

vi.mock('@game/server/actions/demo/demoFinish', () => ({ demoFinish: vi.fn() }));

const teams = { homeTeamId: 'team-kc', awayTeamId: 'team-phi' };

describe('askDemoFinish', () => {
  let end: () => void;

  beforeEach(() => {
    vi.mocked(demoFinish).mockReset();
    end?.();
    end = beginDemoGame({ gameId: 'demo-1', situation: demoSituationFor(1) }, teams);
  });

  it('sends the registry situation, keeps the final one and marks the game simulated', async () => {
    vi.mocked(demoFinish).mockResolvedValue({ ok: true, data: finishedAnswer() });

    const answer = await askDemoFinish('demo-1');

    expect(demoFinish).toHaveBeenCalledWith({
      gameId: 'demo-1',
      situation: demoSituationFor(1),
      snap: 1,
    });
    expect(answer).toMatchObject({ ok: true, data: { boxScore: null, finishedNow: true } });
    expect(answer.ok && answer.data).not.toHaveProperty('situation');
    expect(demoGameOf('demo-1')).toMatchObject({ how: 'simulated', nextSnap: 41 });
  });

  it('passes a failure through and leaves the game as played', async () => {
    const failure = { ok: false as const, error: 'failed' as const };
    vi.mocked(demoFinish).mockResolvedValue(failure);

    expect(await askDemoFinish('demo-1')).toEqual(failure);
    expect(demoGameOf('demo-1')?.how).toBe('played');
  });
});
