import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';

import { runAdvanceWeekFlow } from './advanceWeekFlow';

const simulateGame = vi.fn();
const advanceWeek = vi.fn();
vi.mock('@game/server/actions/games/simulateGame', () => ({
  simulateGame: (input: unknown) => simulateGame(input),
}));
vi.mock('@game/server/actions/season/advanceWeek', () => ({
  advanceWeek: (input: unknown) => advanceWeek(input),
}));

const WEEK_SEVEN_GAMES = [
  { id: 'a', status: 'scheduled', playoffRound: null },
  { id: 'b', status: 'completed', playoffRound: null },
  { id: 'c', status: 'scheduled', playoffRound: null },
  { id: 'd', status: 'in_progress', playoffRound: null },
];

describe('runAdvanceWeekFlow', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.spyOn(console, 'log').mockImplementation(() => {});
    vi.spyOn(console, 'error').mockImplementation(() => {});
    simulateGame.mockResolvedValue({ ok: true, data: { homeScore: 21, awayScore: 17 } });
    advanceWeek.mockResolvedValue({ ok: true, data: { currentWeek: 8 } });
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("plays the rest of HQ's week through the actions and closes that week", async () => {
    const setMessage = vi.fn();

    const result = await runAdvanceWeekFlow({
      start: { week: 7, games: WEEK_SEVEN_GAMES },
      setMessage,
    });

    expect(simulateGame.mock.calls).toEqual([[{ gameId: 'a' }], [{ gameId: 'c' }]]);
    expect(advanceWeek).toHaveBeenCalledWith({ week: 7 });
    expect(setMessage.mock.calls.map((call) => call[0])).toEqual([
      'Simulating remaining games (1/2)...',
      'Simulating remaining games (2/2)...',
      'Advancing to next week...',
      'Advanced to Week 8!',
    ]);
    expect(result).toEqual({ ok: true, week: 8 });
  });

  // The live game's kickoff decided the week's other games, so its page closes the week with none
  // to play.
  it('closes a week with no games left to play', async () => {
    const result = await runAdvanceWeekFlow({ start: { week: 7, games: [] }, setMessage: vi.fn() });

    expect(simulateGame).not.toHaveBeenCalled();
    expect(advanceWeek).toHaveBeenCalledWith({ week: 7 });
    expect(result).toEqual({ ok: true, week: 8 });
  });

  // The advance decides a playoff round with the seeded week player, so every path gives the same.
  it('leaves a playoff round to the advance, simulating none of its games', async () => {
    const result = await runAdvanceWeekFlow({
      start: {
        week: 18,
        games: [
          { id: 'w1', status: 'scheduled', playoffRound: 'wild_card' },
          { id: 'w2', status: 'scheduled', playoffRound: 'wild_card' },
        ],
      },
      setMessage: vi.fn(),
    });

    expect(simulateGame).not.toHaveBeenCalled();
    expect(advanceWeek).toHaveBeenCalledWith({ week: 18 });
    expect(result).toEqual({ ok: true, week: 8 });
  });

  it("reports the server's reason when the advance is refused", async () => {
    advanceWeek.mockResolvedValue({
      ok: false,
      error: 'not_allowed',
      message: 'Cannot advance past week 7: 1 game(s) of that week are not completed.',
    });
    const setMessage = vi.fn();

    const result = await runAdvanceWeekFlow({
      start: { week: 7, games: WEEK_SEVEN_GAMES },
      setMessage,
    });

    expect(result).toEqual({
      ok: false,
      message: 'Cannot advance past week 7: 1 game(s) of that week are not completed.',
    });
    expect(setMessage).toHaveBeenLastCalledWith('Error advancing week');
  });

  it('goes on to the advance when one game fails to simulate', async () => {
    simulateGame.mockResolvedValueOnce({ ok: false, error: 'failed' });

    const result = await runAdvanceWeekFlow({
      start: { week: 7, games: WEEK_SEVEN_GAMES },
      setMessage: vi.fn(),
    });

    expect(simulateGame).toHaveBeenCalledTimes(2);
    expect(result).toEqual({ ok: true, week: 8 });
  });
});
