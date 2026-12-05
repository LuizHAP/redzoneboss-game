import { beforeEach, describe, expect, it, vi } from 'vitest';

import { askDemoKickoff } from './askDemoKickoff';
import { beginDemoGame, demoGameOf } from './demoGames';

import {
  demoSituationFor,
  kickedOffAnswer,
} from '@game/__tests__/mocks/demoServer/demoServerAnswers';
import { demoKickoff } from '@game/server/actions/demo/demoKickoff';

vi.mock('@game/server/actions/demo/demoKickoff', () => ({ demoKickoff: vi.fn() }));

const teams = { homeTeamId: 'team-kc', awayTeamId: 'team-phi' };

describe('askDemoKickoff', () => {
  let end: () => void;

  beforeEach(() => {
    vi.mocked(demoKickoff).mockReset();
    end?.();
    end = beginDemoGame({ gameId: 'demo-1', situation: demoSituationFor(0) }, teams);
  });

  it("sends the registry's situation, keeps the new one, and answers with no situation", async () => {
    vi.mocked(demoKickoff).mockResolvedValue({ ok: true, data: kickedOffAnswer() });

    const answer = await askDemoKickoff('demo-1', 'home', 0);

    expect(demoKickoff).toHaveBeenCalledWith({
      gameId: 'demo-1',
      situation: demoSituationFor(0),
      receivingTeam: 'home',
      snap: 0,
    });
    expect(answer).toMatchObject({ ok: true, data: { nextSnap: 1 } });
    expect(answer.ok && answer.data).not.toHaveProperty('situation');
    expect(demoGameOf('demo-1')).toMatchObject({
      nextSnap: 1,
      situation: demoSituationFor(1),
    });
    expect(demoGameOf('demo-1')?.plays).toHaveLength(1);
  });

  it('sends no snap when the engine names none', async () => {
    vi.mocked(demoKickoff).mockResolvedValue({ ok: true, data: kickedOffAnswer() });

    await askDemoKickoff('demo-1', 'away', null);

    expect(demoKickoff).toHaveBeenCalledWith(
      expect.not.objectContaining({ snap: expect.anything() })
    );
  });

  it('passes a failure through and keeps the registry as it was', async () => {
    const failure = { ok: false as const, error: 'not_allowed' as const, message: 'No' };
    vi.mocked(demoKickoff).mockResolvedValue(failure);

    expect(await askDemoKickoff('demo-1', 'home', 0)).toEqual(failure);
    expect(demoGameOf('demo-1')).toMatchObject({ nextSnap: 0, plays: [] });
  });
});
