import { beforeEach, describe, expect, it, vi } from 'vitest';

import FlagsPage from './flags/page';
import IdeasPage from './ideas/page';
import NewInvitePage from './invites/new/page';
import InvitesPage from './invites/page';
import * as WelcomeEmailRoute from './invites/welcome-email/route';
import AdminPage from './page';

import { AdminFrame } from '@admin/components/adminFrame/adminFrame';

const verifyAdmin = vi.fn();
const listInvites = vi.fn();
const readKnownInvites = vi.fn();
const listFeatureFlags = vi.fn();
const listIdeas = vi.fn();
vi.mock('@admin/server/session/verifyAdmin', () => ({ verifyAdmin: () => verifyAdmin() }));
vi.mock('@admin/server/data/listInvites', () => ({ listInvites: () => listInvites() }));
vi.mock('@admin/server/data/readKnownInvites', () => ({
  readKnownInvites: () => readKnownInvites(),
}));
vi.mock('@admin/server/data/listFeatureFlags', () => ({
  listFeatureFlags: () => listFeatureFlags(),
}));
vi.mock('@admin/server/data/countActiveInvites', () => ({ countActiveInvites: async () => 8 }));
vi.mock('@admin/server/data/countPendingIdeas', () => ({ countPendingIdeas: async () => 3 }));
vi.mock('@admin/server/data/listIdeas', () => ({
  listIdeas: (_db: unknown, filter: unknown) => listIdeas(filter),
}));
vi.mock('@admin/screens/ideasScreen/ideasScreen', () => ({ IdeasScreen: () => null }));
vi.mock('@game/server/db/database', () => ({ getDatabase: () => ({}) }));
vi.mock('@/lib/gameAvailability', () => ({ isGameOpen: async () => false }));
const readConnectedProviders = vi.fn(async (_options: unknown) => ['google']);
vi.mock('@game/server/auth/readConnectedProviders', () => ({
  readConnectedProviders: (options: unknown) => readConnectedProviders(options),
}));
vi.mock('@admin/screens/invitesScreen/invitesScreen', () => ({ InvitesScreen: () => null }));
vi.mock('@admin/screens/flagsScreen/flagsScreen', () => ({ FlagsScreen: () => null }));
vi.mock('@admin/screens/inviteScreen/inviteScreen', () => ({ InviteScreen: () => null }));
vi.mock('@admin/components/adminSidebar/adminSidebar', () => ({ AdminSidebar: () => null }));

const NOT_FOUND = expect.objectContaining({ digest: 'NEXT_HTTP_ERROR_FALLBACK;404' });
const ADMIN = { userId: 'a', email: 'owner@example.com', name: null };

describe('the /admin pages', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('answer not found to anyone who is not an admin, reading nothing', async () => {
    verifyAdmin.mockResolvedValue(null);

    await expect(AdminFrame({ children: null })).rejects.toEqual(NOT_FOUND);
    await expect(AdminPage()).rejects.toEqual(NOT_FOUND);
    await expect(InvitesPage()).rejects.toEqual(NOT_FOUND);
    await expect(NewInvitePage()).rejects.toEqual(NOT_FOUND);
    await expect(FlagsPage()).rejects.toEqual(NOT_FOUND);
    await expect(IdeasPage({ searchParams: Promise.resolve({}) })).rejects.toEqual(NOT_FOUND);
    expect((await WelcomeEmailRoute.GET()).status).toBe(404);
    expect(listInvites).not.toHaveBeenCalled();
    expect(readKnownInvites).not.toHaveBeenCalled();
    expect(listFeatureFlags).not.toHaveBeenCalled();
    expect(listIdeas).not.toHaveBeenCalled();
  });

  it('give an admin the sidebar, the panel and the welcome email', async () => {
    verifyAdmin.mockResolvedValue(ADMIN);
    listInvites.mockResolvedValue([]);

    const frame = await AdminFrame({ children: null });
    const panel = await InvitesPage();
    const email = await WelcomeEmailRoute.GET();

    expect(JSON.stringify(frame)).toContain('"inviteCount":8');
    expect(JSON.stringify(frame)).toContain('"ideaCount":3');
    expect(panel.props).toMatchObject({ rows: [], gameOpen: false, totals: { invited: 0 } });
    expect(email.headers.get('content-type')).toContain('text/html');
    expect(await email.text()).toContain('Criar minha conta');
  });

  it('give an admin the feature flags, saying which sign-in providers are connected', async () => {
    verifyAdmin.mockResolvedValue(ADMIN);
    const at = '2026-10-24T17:02:11Z';
    listFeatureFlags.mockResolvedValue([
      { key: 'auth_apple', enabled: true, updatedAt: at },
      { key: 'auth_google', enabled: false, updatedAt: at },
      { key: 'game', enabled: true, updatedAt: at },
    ]);

    expect((await FlagsPage()).props).toEqual({
      flags: [
        { key: 'auth_apple', enabled: true, updatedAt: at, connected: false },
        { key: 'auth_google', enabled: false, updatedAt: at, connected: true },
        { key: 'game', enabled: true, updatedAt: at },
      ],
    });
    expect(readConnectedProviders).toHaveBeenCalledWith({ fresh: true });
  });

  it('give an admin the ideas of the filter in the query, pending by default', async () => {
    verifyAdmin.mockResolvedValue(ADMIN);
    const result = { ideas: [], counts: { pending: 0, approved: 0, declined: 0 } };
    listIdeas.mockResolvedValue(result);

    const declined = await IdeasPage({ searchParams: Promise.resolve({ filter: 'declined' }) });
    const fallback = await IdeasPage({ searchParams: Promise.resolve({ filter: 'x' }) });

    expect(declined.props).toEqual({ filter: 'declined', ...result });
    expect(fallback.props).toEqual({ filter: 'pending', ...result });
    expect(listIdeas).toHaveBeenNthCalledWith(1, 'declined');
  });

  it('send /admin to the invites panel', async () => {
    verifyAdmin.mockResolvedValue(ADMIN);

    await expect(AdminPage()).rejects.toEqual(
      expect.objectContaining({ digest: expect.stringContaining(';/admin/invites;') })
    );
  });
});
