import { beforeEach, describe, expect, it, vi } from 'vitest';

import GroupPage from './page';

import { GroupNotFoundScreen } from '@game/screens/groupNotFoundScreen/groupNotFoundScreen';
import { GroupScreen } from '@game/screens/groupScreen/groupScreen';

const verifyPlayer = vi.fn();
const getHub = vi.fn();
const getGroupPage = vi.fn();
vi.mock('@game/server/session/verifyPlayer', () => ({ verifyPlayer: () => verifyPlayer() }));
vi.mock('@game/server/data/hub/getHub', () => ({ getHub: (p: unknown) => getHub(p) }));
vi.mock('@game/server/data/groups/getGroupPage', () => ({
  getGroupPage: (p: unknown, id: unknown) => getGroupPage(p, id),
}));
vi.mock('@game/lib/career/careerHub', () => ({ CareerHub: () => null }));
vi.mock('@game/screens/groupScreen/groupScreen', () => ({ GroupScreen: () => null }));
vi.mock('@game/screens/groupNotFoundScreen/groupNotFoundScreen', () => ({
  GroupNotFoundScreen: () => null,
}));

const ID = '2f8c1d7e-0000-4000-8000-000000000001';
const redirectTo = (path: string) =>
  expect.objectContaining({ digest: expect.stringContaining(`;${path};`) });
const career = { id: 'c', teamId: 't', seasonId: 's' };
const player = { authUserId: 'u', userId: 'u', teamId: 't', career, invited: true };
const props = (board?: string) => ({
  params: Promise.resolve({ groupId: ID }),
  searchParams: Promise.resolve(board === undefined ? {} : { board }),
});

describe('the group page', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    getGroupPage.mockResolvedValue({ group: { id: ID } });
  });

  it('sends a visitor without a session to sign in, back to this group after', async () => {
    verifyPlayer.mockResolvedValue(null);

    await expect(GroupPage(props())).rejects.toEqual(
      redirectTo(`/play/login?returnUrl=%2Fplay%2Fgroups%2F${ID}`)
    );
    expect(getGroupPage).not.toHaveBeenCalled();
  });

  it('reads the group for the player and gives the screen the board of the address', async () => {
    verifyPlayer.mockResolvedValue(player);
    getHub.mockResolvedValue({ team: 't' });

    const page = await GroupPage(props('season'));

    expect(getGroupPage).toHaveBeenCalledWith(expect.objectContaining({ userId: 'u' }), ID);
    const text = JSON.stringify(page);
    expect(text).toContain('"board":"season"');
    expect(text).toContain('"snapshot":{"team":"t"}');
  });

  it('shows the week board when the address names none', async () => {
    verifyPlayer.mockResolvedValue(player);

    expect(JSON.stringify(await GroupPage(props()))).toContain('"board":"week"');
  });

  it.each([
    ['was dismissed', { ...career, dismissed: true }],
    ['has a career an admin is fast-forwarding', { ...career, fastForwarding: true }],
    ['has no career', null],
  ])('publishes no hub for a coach who %s, and still shows the group', async (_name, held) => {
    verifyPlayer.mockResolvedValue({ ...player, career: held });

    const page = await GroupPage(props());

    expect(getHub).not.toHaveBeenCalled();
    expect(JSON.stringify(page)).toContain('"snapshot":null');
    expect(JSON.stringify(page)).toContain('"page":{"group"');
  });

  it('renders the not found screen with the career bar hub, not the ranking, for a null page', async () => {
    verifyPlayer.mockResolvedValue(player);
    getHub.mockResolvedValue({ team: 't' });
    getGroupPage.mockResolvedValue(null);

    const page = await GroupPage(props());
    const [hub, body] = page.props.children;

    expect(hub.props.snapshot).toEqual({ team: 't' });
    expect(body.type).toBe(GroupNotFoundScreen);
    expect(body.type).not.toBe(GroupScreen);
  });
});
