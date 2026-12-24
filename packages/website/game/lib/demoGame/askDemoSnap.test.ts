import { beforeEach, describe, expect, it, vi } from 'vitest';

import { askDemoSnap } from './askDemoSnap';
import { beginDemoGame, demoGameOf } from './demoGames';

import { demoSituationFor, playedAnswer } from '@game/__tests__/mocks/demoServer/demoServerAnswers';
import { demoSnap } from '@game/server/actions/demo/demoSnap';

vi.mock('@game/server/actions/demo/demoSnap', () => ({ demoSnap: vi.fn() }));

const teams = { homeTeamId: 'team-kc', awayTeamId: 'team-phi' };

describe('askDemoSnap', () => {
  let end: () => void;

  beforeEach(() => {
    vi.mocked(demoSnap).mockReset();
    end?.();
    end = beginDemoGame({ gameId: 'demo-1', situation: demoSituationFor(1) }, teams);
  });

  it("sends the registry's situation and the call, keeps the new situation, drops it from the answer", async () => {
    vi.mocked(demoSnap).mockResolvedValue({ ok: true, data: playedAnswer() });

    const answer = await askDemoSnap({
      gameId: 'demo-1',
      playType: 'punt',
      tacticalDecision: 'punt',
      snap: 1,
    });

    expect(demoSnap).toHaveBeenCalledWith({
      gameId: 'demo-1',
      situation: demoSituationFor(1),
      playType: 'punt',
      tacticalDecision: 'punt',
      snap: 1,
    });
    expect(answer.ok && answer.data).not.toHaveProperty('situation');
    expect(answer).toMatchObject({ ok: true, data: { nextSnap: 2, firstOfGame: false } });
    expect(demoGameOf('demo-1')).toMatchObject({ nextSnap: 2, situation: demoSituationFor(2) });
    expect(demoGameOf('demo-1')?.plays.length).toBeGreaterThan(0);
  });

  it('sends a call the demo does not offer as the server calling it', async () => {
    vi.mocked(demoSnap).mockResolvedValue({ ok: true, data: playedAnswer() });

    await askDemoSnap({ gameId: 'demo-1', playType: 'run', tacticalDecision: undefined, snap: 1 });

    expect(demoSnap).toHaveBeenCalledWith(expect.objectContaining({ playType: 'auto' }));
  });

  it('passes a failure through and keeps the registry as it was', async () => {
    const failure = { ok: false as const, error: 'not_allowed' as const, message: 'Limite' };
    vi.mocked(demoSnap).mockResolvedValue(failure);

    expect(
      await askDemoSnap({
        gameId: 'demo-1',
        playType: 'auto',
        tacticalDecision: undefined,
        snap: 1,
      })
    ).toEqual(failure);
    expect(demoGameOf('demo-1')).toMatchObject({ nextSnap: 1, plays: [] });
  });
});
