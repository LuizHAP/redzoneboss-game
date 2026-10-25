import { beforeEach, describe, expect, it, vi } from 'vitest';

import { advanceSeasonWeek } from './advanceSeasonWeek';

const advanceWeek = vi.fn();
vi.mock('@game/server/actions/season/advanceWeek', () => ({
  advanceWeek: (input: unknown) => advanceWeek(input),
}));

beforeEach(() => {
  vi.clearAllMocks();
  vi.spyOn(console, 'error').mockImplementation(() => {});
});

describe('closing the week', () => {
  it('closes the week by its number and answers the week the season moved to', async () => {
    advanceWeek.mockResolvedValue({ ok: true, data: { currentWeek: 8 } });

    expect(await advanceSeasonWeek({ week: 7, setMessage: vi.fn() })).toEqual({
      ok: true,
      week: 8,
    });
    expect(advanceWeek).toHaveBeenCalledWith({ week: 7 });
  });

  it('says so when the season did not move', async () => {
    advanceWeek.mockResolvedValue({ ok: false, error: 'failed' });

    expect(await advanceSeasonWeek({ week: 7, setMessage: vi.fn() })).toEqual({
      ok: false,
      message: 'Error advancing week',
    });
  });
});
