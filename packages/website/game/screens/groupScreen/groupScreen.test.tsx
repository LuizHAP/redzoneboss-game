import { fireEvent, render, screen, within } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import { GroupScreen } from './groupScreen';

import { GROUP_ID, GROUP_ROWS, makeGroupPage } from '@game/__tests__/mocks/groupPage';

vi.mock('next/navigation', () => import('@game/__tests__/mocks/nextNavigation'));
vi.mock('@game/server/actions/groups/removeGroupMember', () => ({ removeGroupMember: vi.fn() }));
vi.mock('@game/server/actions/groups/leaveGroup', () => ({ leaveGroup: vi.fn() }));
vi.mock('@game/server/actions/groups/rotateGroupCode', () => ({ rotateGroupCode: vi.fn() }));

const NOW = '2026-11-11T12:00:00.000Z';

describe('the group screen', () => {
  it('shows the group name and how many of the 20 places are taken, with the owner', () => {
    render(<GroupScreen page={makeGroupPage()} board="week" now={NOW} />);

    expect(screen.getByRole('heading', { level: 1, name: 'Os Cornetas' })).toBeInTheDocument();
    expect(screen.getByText('8 de 20 membros · dono: maria_blitz')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: '← Grupos' })).toHaveAttribute('href', '/play/groups');
  });

  it('says the viewer is the owner when they are', () => {
    render(
      <GroupScreen
        page={makeGroupPage(undefined, { isOwner: true, memberCount: 5 })}
        board="week"
        now={NOW}
      />
    );

    expect(screen.getByText('5 de 20 membros · você é o dono')).toBeInTheDocument();
  });

  it('shows the three tabs as links with the current one marked', () => {
    render(<GroupScreen page={makeGroupPage()} board="season" now={NOW} />);

    const tabs = within(screen.getByRole('navigation', { name: 'Ranking do grupo' }));
    expect(tabs.getByRole('link', { name: 'Melhor temporada' })).toHaveAttribute(
      'aria-current',
      'page'
    );
    expect(tabs.getByRole('link', { name: 'Semana' })).toHaveAttribute(
      'href',
      `/play/groups/${GROUP_ID}`
    );
  });

  it('shows the note of the board it is on', () => {
    const { rerender } = render(<GroupScreen page={makeGroupPage()} board="week" now={NOW} />);
    expect(
      screen.getByText(/^Pontos desta semana, de segunda 00:00 UTC até agora\./)
    ).toBeInTheDocument();

    rerender(<GroupScreen page={makeGroupPage()} board="career" now={NOW} />);
    expect(screen.getByText(/^Todos os jogos de cada membro/)).toBeInTheDocument();
  });

  it('shows a row per member of the board it is on, with the viewer marked', () => {
    render(<GroupScreen page={makeGroupPage()} board="week" now={NOW} />);

    const rows = screen.getAllByTestId('group-row');
    expect(rows.map((row) => within(row).getAllByRole('cell')[0]!.textContent)).toEqual([
      '1',
      '2',
      '3',
      '4',
      '5',
    ]);
    expect(
      screen.getAllByRole('row').filter((row) => row.getAttribute('aria-current') === 'true')
    ).toHaveLength(1);
  });

  it('shows the invite card with the code', () => {
    render(<GroupScreen page={makeGroupPage()} board="week" now={NOW} />);

    expect(screen.getByLabelText('Código')).toHaveValue('K7M4QX9P');
  });

  it('shows no owner control to a member', () => {
    render(<GroupScreen page={makeGroupPage()} board="week" now={NOW} />);

    expect(screen.queryByRole('button', { name: /Remover|Trocar código/ })).not.toBeInTheDocument();
  });

  it('shows the owner Remover on every row but their own, and Trocar código', () => {
    const rows = GROUP_ROWS.map((row) => ({
      ...row,
      memberId: row.isMe ? null : `id-${row.username}`,
    }));
    render(<GroupScreen page={makeGroupPage(rows, { isOwner: true })} board="week" now={NOW} />);

    expect(screen.getAllByRole('button', { name: /^Remover / })).toHaveLength(4);
    expect(screen.getByRole('button', { name: 'Trocar código' })).toBeInTheDocument();
  });

  it('offers every member Sair do grupo, and the last one the end of the group', () => {
    render(
      <GroupScreen page={makeGroupPage(undefined, { memberCount: 1 })} board="week" now={NOW} />
    );

    fireEvent.click(screen.getByRole('button', { name: 'Sair do grupo' }));

    expect(screen.getByRole('alertdialog')).toHaveTextContent('o grupo acaba');
  });

  it('keeps every link and button at least 44 px tall but the back link', () => {
    render(<GroupScreen page={makeGroupPage()} board="week" now={NOW} />);

    for (const control of [...screen.getAllByRole('link'), ...screen.getAllByRole('button')]) {
      if (control.textContent === '← Grupos') continue;
      expect(control.className).toMatch(/\bmin-h-11\b|\bh-11\b/);
    }
  });
});
