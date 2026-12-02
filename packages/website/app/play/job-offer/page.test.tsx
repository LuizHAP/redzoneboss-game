import { isValidElement, type ReactNode } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import JobOfferPage from './page';

import { makeEmployedOffer } from '@game/__tests__/mocks/employedOffer';
import { JobOfferScreen } from '@game/screens/jobOfferScreen/jobOfferScreen';

const verifyPlayer = vi.fn();
const getHub = vi.fn();
const getEmployedOffer = vi.fn();
vi.mock('@game/server/session/verifyPlayer', () => ({ verifyPlayer: () => verifyPlayer() }));
vi.mock('@game/server/data/hub/getHub', () => ({ getHub: (p: unknown) => getHub(p) }));
vi.mock('@game/server/data/job/getEmployedOffer', () => ({
  getEmployedOffer: (p: unknown) => getEmployedOffer(p),
}));
vi.mock('@game/lib/career/careerHub', () => ({ CareerHub: () => null }));
vi.mock('@game/screens/jobOfferScreen/jobOfferScreen', () => ({ JobOfferScreen: () => null }));

function screenProps(node: ReactNode): Record<string, unknown> | null {
  if (!isValidElement<{ children?: ReactNode }>(node)) return null;
  if (node.type === JobOfferScreen) return node.props as Record<string, unknown>;
  const children = Array.isArray(node.props.children) ? node.props.children : [node.props.children];
  for (const child of children as ReactNode[]) {
    const found = screenProps(child);
    if (found !== null) return found;
  }
  return null;
}

const redirectTo = (path: string) =>
  expect.objectContaining({ digest: expect.stringContaining(`;${path};`) });
const career = { id: 'c', teamId: 't', seasonId: 's' };
const player = { authUserId: 'u', userId: 'u', teamId: 't', career, invited: true };

describe('the job offer page', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('sends a visitor without a session to sign in', async () => {
    verifyPlayer.mockResolvedValue(null);

    await expect(JobOfferPage()).rejects.toEqual(
      redirectTo('/play/login?returnUrl=%2Fplay%2Fjob-offer')
    );
  });

  it('sends the player to the Central when there is no offer', async () => {
    verifyPlayer.mockResolvedValue(player);
    getHub.mockResolvedValue({ team: 't' });
    getEmployedOffer.mockResolvedValue(null);

    await expect(JobOfferPage()).rejects.toEqual(redirectTo('/play/dashboard'));
  });

  it('hands the screen the offer', async () => {
    const offer = makeEmployedOffer();
    verifyPlayer.mockResolvedValue(player);
    getHub.mockResolvedValue({ team: 't' });
    getEmployedOffer.mockResolvedValue(offer);

    expect(screenProps(await JobOfferPage())).toEqual({ offer });
  });

  it('sends a league member to the Central before reading anything', async () => {
    verifyPlayer.mockResolvedValue({
      authUserId: 'u',
      userId: 'u',
      invited: true,
      teamId: 't',
      career: { ...career, league: { id: 'l', groupId: 'g', deadlineAt: null } },
    });

    await expect(JobOfferPage()).rejects.toEqual(redirectTo('/play/dashboard'));
    expect(getEmployedOffer).not.toHaveBeenCalled();
  });
});
