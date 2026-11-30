import { fireEvent, render, screen, within } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import { GroupBoardTable } from './groupBoardTable';

import { GROUP_ID, GROUP_ROWS, makeGroupRow } from '@game/__tests__/mocks/groupPage';

vi.mock('next/navigation', () => import('@game/__tests__/mocks/nextNavigation'));
vi.mock('@game/server/actions/groups/removeGroupMember', () => ({
  removeGroupMember: vi.fn(),
}));

const OWNER_ROWS = GROUP_ROWS.map((row) => ({
  ...row,
  memberId: row.isMe ? null : `id-${row.username}`,
}));

describe('GroupBoardTable', () => {
  it('captions the table and names its columns', () => {
    render(<GroupBoardTable rows={GROUP_ROWS} groupId={GROUP_ID} owner={false} />);

    expect(screen.getByRole('table', { name: 'Membros do grupo' })).toBeInTheDocument();
    expect(screen.getAllByRole('columnheader').map((header) => header.textContent)).toEqual([
      'Pos',
      'Var.',
      'Técnico',
      'Pontos',
    ]);
  });

  it('shows each row with its position, change, member and points', () => {
    render(<GroupBoardTable rows={GROUP_ROWS} groupId={GROUP_ID} owner={false} />);

    const rows = screen.getAllByTestId('group-row');
    expect(rows).toHaveLength(5);
    expect(within(rows[0]!).getByText('1')).toBeInTheDocument();
    expect(within(rows[0]!).getByText('▲ 2')).toBeInTheDocument();
    expect(within(rows[0]!).getByText('maria_blitz')).toBeInTheDocument();
    expect(within(rows[0]!).getByText('Dono')).toBeInTheDocument();
    expect(within(rows[0]!).getByText('34')).toBeInTheDocument();
    expect(within(rows[2]!).getByText('▼ 1')).toBeInTheDocument();
    expect(within(rows[3]!).getByText('New')).toBeInTheDocument();
  });

  it('shows 0 and Sem carreira ainda for a member who has not played', () => {
    render(<GroupBoardTable rows={GROUP_ROWS} groupId={GROUP_ID} owner={false} />);

    const last = screen.getAllByTestId('group-row')[4]!;
    expect(within(last).getByText('0')).toBeInTheDocument();
    expect(within(last).getByText('Sem carreira ainda')).toBeInTheDocument();
  });

  it("marks only the viewer's row and highlights it", () => {
    render(<GroupBoardTable rows={GROUP_ROWS} groupId={GROUP_ID} owner={false} />);

    const rows = screen.getAllByTestId('group-row');
    const marked = rows.filter((row) => row.getAttribute('aria-current') === 'true');
    expect(marked).toHaveLength(1);
    expect(within(marked[0]!).getByText('lpansarini')).toBeInTheDocument();
    expect(marked[0]!.className).toContain('bg-primary/10');
    expect(rows[0]!.className).not.toContain('bg-primary/10');
  });

  it('gives a non-owner no Remover button', () => {
    render(
      <GroupBoardTable
        rows={[makeGroupRow({ username: 'dudu_sack', memberId: 'm1' })]}
        groupId={GROUP_ID}
        owner={false}
      />
    );

    expect(screen.queryByRole('button', { name: /Remover/ })).not.toBeInTheDocument();
  });

  it('gives the owner Remover on every row but their own, and an Ações column', () => {
    render(<GroupBoardTable rows={OWNER_ROWS} groupId={GROUP_ID} owner />);

    expect(screen.getAllByRole('columnheader').map((header) => header.textContent)).toContain(
      'Ações'
    );
    expect(screen.getAllByRole('button', { name: /^Remover / })).toHaveLength(4);
    const own = screen
      .getAllByTestId('group-row')
      .find((row) => row.getAttribute('aria-current') === 'true')!;
    expect(within(own).queryByRole('button')).not.toBeInTheDocument();
  });

  it('opens the confirmation for the row clicked, and closes it on Cancelar', () => {
    render(<GroupBoardTable rows={OWNER_ROWS} groupId={GROUP_ID} owner />);

    fireEvent.click(screen.getByRole('button', { name: 'Remover dudu_sack' }));
    expect(screen.getByRole('alertdialog')).toHaveTextContent('Remover dudu_sack do grupo?');

    fireEvent.click(screen.getByRole('button', { name: 'Cancelar' }));
    expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument();
  });

  it('gives the owner view room to read names, and a compact Remover that stays 44 px tall', () => {
    render(<GroupBoardTable rows={OWNER_ROWS} groupId={GROUP_ID} owner />);

    const row = screen.getAllByTestId('group-row')[0]!;
    const member = within(row).getByText('maria_blitz');
    expect(member.className).not.toContain('truncate');
    expect(member.closest('td')!.className).toContain('min-w-28');
    expect(member.closest('td')!.className).not.toContain('max-w-0');
    const remove = screen.getByRole('button', { name: 'Remover dudu_sack' });
    expect(remove.className).toMatch(/\bpx-1\b/);
    expect(remove.className).toContain('min-h-11');
  });

  it('keeps the member view cutting long names in a fixed column', () => {
    render(<GroupBoardTable rows={GROUP_ROWS} groupId={GROUP_ID} owner={false} />);

    const member = screen.getByText('maria_blitz');
    expect(member.className).toContain('truncate');
    expect(member.closest('td')!.className).toContain('max-w-0');
  });
});
