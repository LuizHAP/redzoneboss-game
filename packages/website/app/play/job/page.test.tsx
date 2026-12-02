import { isValidElement, type ReactNode } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import JobPage from './page';

import { JobScreen } from '@game/screens/jobScreen/jobScreen';

const verifyPlayer = vi.fn();
const getHub = vi.fn();
const getJobPage = vi.fn();
vi.mock('@game/server/session/verifyPlayer', () => ({ verifyPlayer: () => verifyPlayer() }));
vi.mock('@game/server/data/hub/getHub', () => ({ getHub: (p: unknown) => getHub(p) }));
vi.mock('@game/server/data/job/getJobPage', () => ({ getJobPage: (p: unknown) => getJobPage(p) }));
vi.mock('@game/lib/career/careerHub', () => ({ CareerHub: () => null }));
vi.mock('@game/screens/jobScreen/jobScreen', () => ({ JobScreen: () => null }));

function jobScreenProps(node: ReactNode): Record<string, unknown> | null {
  if (!isValidElement<{ children?: ReactNode }>(node)) return null;
  if (node.type === JobScreen) return node.props as Record<string, unknown>;
  const children = Array.isArray(node.props.children) ? node.props.children : [node.props.children];
  for (const child of children as ReactNode[]) {
    const found = jobScreenProps(child);
    if (found !== null) return found;
  }
  return null;
}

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

  it("hands the job screen the Central's latest press question, or none without a Central", async () => {
    const player = { authUserId: 'u', userId: 'u', teamId: 't', career, invited: true };
    verifyPlayer.mockResolvedValue(player);
    getJobPage.mockResolvedValue({ standing: 'job' });

    getHub.mockResolvedValue({ team: 't', press: { id: 'press-1' } });
    expect(jobScreenProps(await JobPage())).toMatchObject({ press: { id: 'press-1' } });

    getHub.mockResolvedValue(null);
    expect(jobScreenProps(await JobPage())).toMatchObject({ press: null });
  });

  it('sends a league member to the Central before reading anything', async () => {
    verifyPlayer.mockResolvedValue({
      authUserId: 'u',
      userId: 'u',
      invited: true,
      teamId: 't',
      career: { ...career, league: { id: 'l', groupId: 'g', deadlineAt: null } },
    });

    await expect(JobPage()).rejects.toEqual(redirectTo('/play/dashboard'));
    expect(getJobPage).not.toHaveBeenCalled();
  });
});
