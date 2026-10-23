import { beforeEach, describe, expect, it, vi } from 'vitest';

import { advanceSeasonWeek } from './advanceSeasonWeek';

const advanceWeek = vi.fn();
vi.mock('@game/server/actions/season/advanceWeek', () => ({
  advanceWeek: (input: unknown) => advanceWeek(input),
}));
const trackGameEvent = vi.fn();
vi.mock('@game/lib/analytics/gameAnalytics', () => ({
  trackGameEvent: (...args: unknown[]) => trackGameEvent(...args),
}));

beforeEach(() => {
  vi.clearAllMocks();
  vi.spyOn(console, 'error').mockImplementation(() => {});
});

describe('closing the week', () => {
  it('counts the week the season moved to', async () => {
    advanceWeek.mockResolvedValue({ ok: true, data: { currentWeek: 8 } });

    await advanceSeasonWeek({ week: 7, setMessage: vi.fn() });

    expect(trackGameEvent).toHaveBeenCalledWith('week_advanced', { week: 8 });
  });

  it('counts nothing when the season did not move', async () => {
    advanceWeek.mockResolvedValue({ ok: false, error: 'failed' });

    await advanceSeasonWeek({ week: 7, setMessage: vi.fn() });

    expect(trackGameEvent).not.toHaveBeenCalled();
  });
});
