import type { GroupSummary } from '@endzone/shared/types/groups';
import { render, screen, within } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { GroupsScreen } from './groupsScreen';

import { gamePaths } from '@game/navigation/gamePaths';

const trackEvent = vi.fn();
vi.mock('@/lib/analytics/trackEvent', () => ({
  trackEvent: (...args: unknown[]) => trackEvent(...args),
}));

const cornetas: GroupSummary = {
  id: 'a1b2c3d4-0000-4000-8000-000000000001',
  name: 'Os Cornetas',
  isOwner: false,
  memberCount: 8,
  weekPosition: 4,
};
const firma: GroupSummary = {
  id: 'a1b2c3d4-0000-4000-8000-000000000002',
  name: 'Liga da Firma',
  isOwner: true,
  memberCount: 5,
  weekPosition: 1,
};

beforeEach(() => {
  trackEvent.mockClear();
});

describe('the groups list', () => {
  it('shows the heading, the line about friends and how many of the 3 groups are used', () => {
    render(<GroupsScreen groups={[cornetas, firma]} />);

    expect(screen.getByRole('heading', { level: 1, name: 'Grupos' })).toBeInTheDocument();
    expect(
      screen.getByText(/Compare seus pontos com amigos. Cada um joga na sua carreira./)
    ).toBeInTheDocument();
    expect(screen.getByText('2 de 3 grupos')).toBeInTheDocument();
  });

  it('lists a row per group with its name, meta line and a link to open it', () => {
    render(<GroupsScreen groups={[cornetas, firma]} />);

    const rows = within(screen.getByRole('region', { name: 'Seus grupos' })).getAllByRole(
      'listitem'
    );
    expect(rows).toHaveLength(2);
    expect(within(rows[0]!).getByText('Os Cornetas')).toBeInTheDocument();
    expect(within(rows[0]!).getByText('8 membros · você é o 4º da semana')).toBeInTheDocument();
    expect(within(rows[0]!).getByRole('link', { name: 'Abrir Os Cornetas' })).toHaveAttribute(
      'href',
      gamePaths.group(cornetas.id)
    );
    expect(within(rows[0]!).getByText(/Abrir →/)).toBeInTheDocument();
    expect(within(rows[1]!).getByText('5 membros · você é o 1º da semana')).toBeInTheDocument();
  });

  it('marks only the group the viewer owns with the Dono pill', () => {
    render(<GroupsScreen groups={[cornetas, firma]} />);

    const rows = screen.getAllByRole('listitem');
    expect(within(rows[0]!).queryByText('Dono')).not.toBeInTheDocument();
    expect(within(rows[1]!).getByText('Dono')).toBeInTheDocument();
  });

  it('shows the member count alone when the viewer has no place, and 1 member in the singular', () => {
    render(
      <GroupsScreen
        groups={[
          { ...cornetas, weekPosition: null, memberCount: 5 },
          { ...firma, weekPosition: null, memberCount: 1 },
        ]}
      />
    );

    expect(screen.getByText('5 membros')).toBeInTheDocument();
    expect(screen.getByText('1 membro')).toBeInTheDocument();
  });

  it('links Criar grupo and Entrar com código to the create and join screens', () => {
    render(<GroupsScreen groups={[cornetas]} />);

    expect(screen.getByRole('link', { name: 'Criar grupo' })).toHaveAttribute(
      'href',
      gamePaths.groupsNew
    );
    expect(screen.getByRole('link', { name: 'Entrar com código' })).toHaveAttribute(
      'href',
      gamePaths.groupsJoin()
    );
  });

  it('says so, with the two actions, for an account in no group', () => {
    render(<GroupsScreen groups={[]} />);

    const empty = within(screen.getByRole('region', { name: 'Sem grupos' }));
    expect(empty.getByText('Você ainda não está em nenhum grupo.')).toBeInTheDocument();
    expect(empty.getByRole('link', { name: 'Criar grupo' })).toHaveAttribute(
      'href',
      gamePaths.groupsNew
    );
    expect(empty.getByRole('link', { name: 'Entrar com código' })).toHaveAttribute(
      'href',
      gamePaths.groupsJoin()
    );
    expect(screen.getAllByRole('link', { name: 'Criar grupo' })).toHaveLength(1);
    expect(screen.queryByRole('region', { name: 'Seus grupos' })).not.toBeInTheDocument();
  });

  it('keeps every action and link at least 44 px tall', () => {
    render(<GroupsScreen groups={[cornetas]} />);

    for (const link of screen.getAllByRole('link')) {
      expect(link.className).toMatch(/\bh-11\b|\bmin-h-11\b/);
    }
  });

  it('counts the screen as used once', () => {
    render(<GroupsScreen groups={[]} />);

    expect(trackEvent).toHaveBeenCalledTimes(1);
    expect(trackEvent).toHaveBeenCalledWith('feature_used', { feature: 'groups' });
  });
});
