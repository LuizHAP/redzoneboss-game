import { beforeEach, describe, expect, it, vi } from 'vitest';

import GroupsPage from './page';

const verifyPlayer = vi.fn();
const getHub = vi.fn();
const getGroupsPage = vi.fn();
vi.mock('@game/server/session/verifyPlayer', () => ({ verifyPlayer: () => verifyPlayer() }));
vi.mock('@game/server/data/hub/getHub', () => ({ getHub: (p: unknown) => getHub(p) }));
vi.mock('@game/server/data/groups/getGroupsPage', () => ({
  getGroupsPage: (p: unknown) => getGroupsPage(p),
}));
vi.mock('@game/lib/career/careerHub', () => ({ CareerHub: () => null }));
vi.mock('@game/screens/groupsScreen/groupsScreen', () => ({ GroupsScreen: () => null }));

const redirectTo = (path: string) =>
  expect.objectContaining({ digest: expect.stringContaining(`;${path};`) });
const career = { id: 'c', teamId: 't', seasonId: 's' };
const summaries = [{ id: 'g-1', name: 'Os Cornetas' }];

describe('the groups page', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    getGroupsPage.mockResolvedValue(summaries);
  });

  it('sends a visitor without a session to sign in, back to the groups after', async () => {
    verifyPlayer.mockResolvedValue(null);

    await expect(GroupsPage()).rejects.toEqual(
      redirectTo('/play/login?returnUrl=%2Fplay%2Fgroups')
    );
    expect(getGroupsPage).not.toHaveBeenCalled();
  });

  it('renders the groups with the Central published for a coach with a career', async () => {
    const player = { authUserId: 'u', userId: 'u', teamId: 't', career, invited: true };
    verifyPlayer.mockResolvedValue(player);
    getHub.mockResolvedValue({ team: 't' });

    const page = await GroupsPage();

    expect(getGroupsPage).toHaveBeenCalledWith(expect.objectContaining({ userId: 'u' }));
    expect(getHub).toHaveBeenCalledWith(expect.objectContaining({ teamId: 't' }));
    const text = JSON.stringify(page);
    expect(text).toContain('"snapshot":{"team":"t"}');
    expect(text).toContain('"groups":[{"id":"g-1","name":"Os Cornetas"}]');
  });

  it.each([
    ['has no career', null],
    ['was dismissed', { ...career, dismissed: true }],
    ['has a career an admin is fast-forwarding', { ...career, fastForwarding: true }],
  ])('publishes no hub and still shows the groups for a coach who %s', async (_name, held) => {
    verifyPlayer.mockResolvedValue({
      authUserId: 'u',
      userId: 'u',
      teamId: 't',
      career: held,
      invited: true,
    });

    const page = await GroupsPage();

    expect(getHub).not.toHaveBeenCalled();
    expect(JSON.stringify(page)).toContain('"snapshot":null');
    expect(JSON.stringify(page)).toContain('"groups":[');
  });
});
