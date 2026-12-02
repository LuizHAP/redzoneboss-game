// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { StrictMode } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { GroupInvitePage } from './groupInvitePage';

import { resetNavigation, router } from '@game/__tests__/mocks/nextNavigation';

const joinGroup = vi.fn();
const trackEvent = vi.fn();
vi.mock('next/navigation', () => import('@game/__tests__/mocks/nextNavigation'));
vi.mock('@game/server/actions/groups/joinGroup', () => ({
  joinGroup: (input: unknown) => joinGroup(input),
}));
vi.mock('@/lib/analytics/trackEvent', () => ({
  trackEvent: (...args: unknown[]) => trackEvent(...args),
}));

const GROUP_ID = '2f8c1d7e-0000-4000-8000-000000000001';
const READY = {
  kind: 'ready',
  code: 'K7M4QX9P',
  username: 'lpansarini',
  preview: { name: 'Os Cornetas', memberCount: 8 },
} as const;

afterEach(cleanup);

beforeEach(() => {
  joinGroup.mockReset();
  trackEvent.mockReset();
  resetNavigation();
});

describe('the invite for a visitor', () => {
  it('shows the heading and the two links, with the join address as the return address', () => {
    render(
      <GroupInvitePage view={{ kind: 'visitor', joinPath: '/play/groups/join?code=K7M4QX9P' }} />
    );

    expect(screen.getByRole('heading', { level: 1 }).textContent).toContain(
      'Você foi convidado para um grupo no Redzone Boss.'
    );
    expect(
      screen.getByText(/Depois você volta para entrar no grupo com este mesmo código/)
    ).toBeTruthy();
    const returnUrl = encodeURIComponent('/play/groups/join?code=K7M4QX9P');
    expect(screen.getByRole('link', { name: 'Entrar' }).getAttribute('href')).toBe(
      `/play/login?returnUrl=${returnUrl}`
    );
    expect(screen.getByRole('link', { name: 'Criar conta' }).getAttribute('href')).toBe(
      `/play/signup?returnUrl=${returnUrl}`
    );
  });
});

describe('the invite for a signed-in player', () => {
  it('shows the username line and joins through the link, then opens the group', async () => {
    joinGroup.mockResolvedValue({
      ok: true,
      data: { groupId: GROUP_ID, memberCount: 9, alreadyMember: false },
    });
    render(<GroupInvitePage view={READY} />);

    expect(screen.getByText('lpansarini')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Entrar no grupo' }));

    await waitFor(() => expect(router.push).toHaveBeenCalledWith(`/play/groups/${GROUP_ID}`));
    expect(joinGroup).toHaveBeenCalledTimes(1);
    expect(joinGroup).toHaveBeenCalledWith({ code: 'K7M4QX9P', via: 'link' });
  });

  it('shows the refusal text and stays', async () => {
    joinGroup.mockResolvedValue({
      ok: false,
      error: 'not_allowed',
      code: 'group_full',
      message: 'Este grupo está cheio (20 de 20).',
    });
    render(<GroupInvitePage view={READY} />);

    fireEvent.click(screen.getByRole('button', { name: 'Entrar no grupo' }));

    expect((await screen.findByRole('alert')).textContent).toContain(
      'Este grupo está cheio (20 de 20).'
    );
    expect(router.push).not.toHaveBeenCalled();
  });

  it('links "Agora não" to the groups', () => {
    render(<GroupInvitePage view={READY} />);

    expect(screen.getByRole('link', { name: 'Agora não' }).getAttribute('href')).toBe(
      '/play/groups'
    );
  });
});

describe('the invite notices', () => {
  it.each([
    [{ kind: 'wrong_code' }, 'Código não encontrado. Confira com quem te convidou.', null],
    [{ kind: 'locked', minutes: 12 }, 'Muitas tentativas. Tente de novo em 12 minutos.', null],
    [
      { kind: 'already_member', groupId: GROUP_ID },
      'Você já está neste grupo.',
      ['Abrir o grupo', `/play/groups/${GROUP_ID}`],
    ],
    [
      { kind: 'username_not_chosen', joinPath: '/play/groups/join?code=K7M4QX9P' },
      'Escolha seu nome de usuário antes de entrar em um grupo, ele aparece para os membros.',
      ['Escolher nome de usuário', null],
    ],
  ] as const)('shows %j with its text and action', (view, text, action) => {
    render(<GroupInvitePage view={view} />);

    expect(screen.getByRole('alert').textContent).toContain(text);
    if (action === null) expect(screen.queryByRole('link')).toBeNull();
    else {
      const link = screen.getByRole('link', { name: action[0] });
      if (action[1] !== null) expect(link.getAttribute('href')).toBe(action[1]);
      else expect(link.getAttribute('href')).toContain('/play/username?returnUrl=');
    }
  });
});

describe('the invite opened event', () => {
  it('is sent once per view with whether the viewer is signed in, not per render', () => {
    const view = { kind: 'visitor', joinPath: '/play/groups/join' } as const;
    const { rerender } = render(
      <StrictMode>
        <GroupInvitePage view={view} />
      </StrictMode>
    );
    rerender(
      <StrictMode>
        <GroupInvitePage view={view} />
      </StrictMode>
    );

    expect(trackEvent).toHaveBeenCalledTimes(1);
    expect(trackEvent).toHaveBeenCalledWith('group_invite_opened', { signed_in: false });
  });

  it('says signed in for a player', () => {
    render(<GroupInvitePage view={READY} />);

    expect(trackEvent).toHaveBeenCalledWith('group_invite_opened', { signed_in: true });
  });
});

describe('the invite of a league', () => {
  it("uses the league's copy and its join button", () => {
    render(
      <GroupInvitePage
        view={{
          kind: 'ready',
          code: 'K7M4QX9P',
          username: 'lpansarini',
          preview: { name: 'Os Amigos', memberCount: 2, league: true },
        }}
      />
    );

    expect(screen.getByText('Você foi convidado para a liga Os Amigos.')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Entrar na liga' })).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Entrar no grupo' })).toBeNull();
  });
});
