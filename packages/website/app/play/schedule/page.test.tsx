import { beforeEach, describe, expect, it, vi } from 'vitest';

import SchedulePage from './page';

const verifyPlayer = vi.fn();
const getHub = vi.fn();
const getCurrentSeason = vi.fn();
vi.mock('@game/server/session/verifyPlayer', () => ({ verifyPlayer: () => verifyPlayer() }));
vi.mock('@game/server/data/hub/getHub', () => ({ getHub: (p: unknown) => getHub(p) }));
vi.mock('@game/server/data/season/getCurrentSeason', () => ({
  getCurrentSeason: (id: unknown) => getCurrentSeason(id),
}));
vi.mock('@game/lib/career/careerHub', () => ({ CareerHub: () => null }));
vi.mock('@game/screens/scheduleScreen/scheduleScreen', () => ({ ScheduleScreen: () => null }));

const career = { id: 'c', teamId: 't', seasonId: 's' };
const player = { authUserId: 'u', userId: 'u', teamId: 't', career, invited: true };

describe('the schedule page', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    verifyPlayer.mockResolvedValue(player);
    getCurrentSeason.mockResolvedValue(null);
  });

  it("hands the schedule screen the Central's upcoming games and results", async () => {
    getHub.mockResolvedValue({ team: 't', upcoming: [{ id: 'u1' }], results: [{ id: 'r1' }] });

    const result = await SchedulePage({ searchParams: Promise.resolve({}) });

    expect(JSON.stringify(result)).toContain(
      '"calendar":{"upcoming":[{"id":"u1"}],"results":[{"id":"r1"}]}'
    );
  });

  it('hands over no calendar without a Central', async () => {
    getHub.mockResolvedValue(null);

    const result = await SchedulePage({ searchParams: Promise.resolve({}) });

    expect(JSON.stringify(result)).toContain('"calendar":null');
  });
});
