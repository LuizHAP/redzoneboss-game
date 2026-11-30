import { renderToStaticMarkup } from 'react-dom/server';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import GroupInviteRoute, { metadata } from './page';

import type { InviteView } from '@game/server/data/groups/types';

const CODE = 'K7M4QX9P';
let session: object | null = null;
let signedInView: InviteView | null = null;

vi.mock('next/navigation', async (original) => ({
  ...(await original<typeof import('next/navigation')>()),
  useRouter: () => ({ push: vi.fn() }),
}));
vi.mock('@game/server/session/verifyPlayer', () => ({ verifyPlayer: async () => session }));
vi.mock('@game/server/actions/groups/joinGroup', () => ({ joinGroup: vi.fn() }));
vi.mock('@/lib/analytics/trackEvent', () => ({ trackEvent: vi.fn() }));
vi.mock('@game/server/data/groups/getInviteLanding', async (original) => {
  const actual = await original<typeof import('@game/server/data/groups/getInviteLanding')>();
  return {
    getInviteLanding: (player: unknown, code: string) =>
      signedInView ?? actual.getInviteLanding(player as null, code),
  };
});

async function html(code: string) {
  return renderToStaticMarkup(await GroupInviteRoute({ params: Promise.resolve({ code }) }));
}

beforeEach(() => {
  session = null;
  signedInView = null;
});

describe('the group invite page', () => {
  it('tells a visitor to sign in or sign up, and shows no group data', async () => {
    const page = await html(CODE);

    expect(page).toContain('Você foi convidado para um grupo no Redzone Boss.');
    expect(page).toContain('>Entrar<');
    expect(page).toContain('>Criar conta<');
    expect(page).not.toMatch(/membros|Os Cornetas/);
  });

  it('sends a visitor to sign in or sign up and back to the join page with the code', async () => {
    const page = await html('k7m4-qx9p');
    const join = encodeURIComponent('/play/groups/join?code=K7M4QX9P');

    expect(page).toContain(`href="/play/login?returnUrl=${join}"`);
    expect(page).toContain(`href="/play/signup?returnUrl=${join}"`);
  });

  it('uses the join address with no code for a malformed code, and echoes nothing', async () => {
    const page = await html('<b>x</b>');
    const join = encodeURIComponent('/play/groups/join');

    expect(page).toContain(`href="/play/login?returnUrl=${join}"`);
    expect(page).toContain(`href="/play/signup?returnUrl=${join}"`);
    expect(page).not.toContain('&lt;b&gt;');
    expect(page.replace(join, '')).not.toContain('&lt;');
  });

  it('shows a signed-in player the group, its places and the way in', async () => {
    session = { userId: 'u' };
    signedInView = {
      kind: 'ready',
      code: CODE,
      username: 'lpansarini',
      preview: { name: 'Os Cornetas', memberCount: 8 },
    };

    const page = await html(CODE);

    expect(page).toContain('Os Cornetas');
    expect(page).toContain('8 de 20 membros');
    expect(page).toContain('Entrar no grupo');
    expect(page).toContain('lpansarini');
    expect(page).toContain('Agora não');
  });

  it('sends a player the closed game is shut to to the maintenance page', async () => {
    session = { userId: 'u' };
    signedInView = { kind: 'closed' };

    await expect(html(CODE)).rejects.toEqual(
      expect.objectContaining({ digest: expect.stringContaining(';/maintenance;') })
    );
  });

  it('is fixed, noindex and has no canonical address', () => {
    expect(metadata.title).toBe('Convite para um grupo · Redzone Boss');
    expect(metadata.robots).toEqual({ index: false, follow: false });
    expect(metadata.alternates).toBeUndefined();
  });
});
