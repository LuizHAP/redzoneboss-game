import { beforeEach, describe, expect, it, vi } from 'vitest';

import JobPage from './page';

const verifyPlayer = vi.fn();
const getHub = vi.fn();
const getJobPage = vi.fn();
vi.mock('@game/server/session/verifyPlayer', () => ({ verifyPlayer: () => verifyPlayer() }));
vi.mock('@game/server/data/hub/getHub', () => ({ getHub: (p: unknown) => getHub(p) }));
vi.mock('@game/server/data/job/getJobPage', () => ({ getJobPage: (p: unknown) => getJobPage(p) }));
vi.mock('@game/lib/career/careerHub', () => ({ CareerHub: () => null }));
vi.mock('@game/screens/jobScreen/jobScreen', () => ({ JobScreen: () => null }));

const redirectTo = (path: string) =>
  expect.objectContaining({ digest: expect.stringContaining(`;${path};`) });
const career = { id: 'c', teamId: 't', seasonId: 's' };

describe('the job page', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('sends a visitor without a session to sign in, back to the job page after', async () => {
    verifyPlayer.mockResolvedValue(null);

    await expect(JobPage()).rejects.toEqual(redirectTo('/play/login?returnUrl=%2Fplay%2Fjob'));
    expect(getJobPage).not.toHaveBeenCalled();
  });

  it('sends a dismissed coach to the fired screen before reading anything', async () => {
    verifyPlayer.mockResolvedValue({
      authUserId: 'u',
      invited: true,
      teamId: 't',
      career: { ...career, dismissed: true },
    });

    await expect(JobPage()).rejects.toEqual(redirectTo('/play/fired'));
    expect(getJobPage).not.toHaveBeenCalled();
  });

  it("reads the player's job page and the Central on the server", async () => {
    const player = { authUserId: 'u', userId: 'u', teamId: 't', career, invited: true };
    verifyPlayer.mockResolvedValue(player);
    getHub.mockResolvedValue({ team: 't' });
    getJobPage.mockResolvedValue({ standing: 'job' });

    await JobPage();

    expect(getJobPage).toHaveBeenCalledWith(expect.objectContaining({ teamId: 't', career }));
    expect(getHub).toHaveBeenCalledWith(expect.objectContaining({ teamId: 't' }));
  });
});
