import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { GroupMemberCell } from './groupMemberCell';

import { makeGroupRow } from '@game/__tests__/mocks/groupPage';

describe('GroupMemberCell', () => {
  it('shows the username, the team mark and the team name', () => {
    render(<GroupMemberCell row={makeGroupRow({ username: 'dudu_sack' })} />);

    expect(screen.getByText('dudu_sack')).toBeInTheDocument();
    expect(screen.getByText('Packers')).toBeInTheDocument();
    expect(screen.getByRole('img')).toBeInTheDocument();
  });

  it('says Sem carreira ainda, with no team mark, for a member with no team', () => {
    render(<GroupMemberCell row={makeGroupRow({ team: null })} />);

    expect(screen.getByText('Sem carreira ainda')).toBeInTheDocument();
    expect(screen.queryByRole('img')).not.toBeInTheDocument();
  });

  it('marks only the owner with the Dono pill', () => {
    const { rerender } = render(<GroupMemberCell row={makeGroupRow({ isOwner: true })} />);
    expect(screen.getByText('Dono')).toBeInTheDocument();

    rerender(<GroupMemberCell row={makeGroupRow({ isOwner: false })} />);
    expect(screen.queryByText('Dono')).not.toBeInTheDocument();
  });

  it('cuts a long username with an ellipsis by default and wraps it when asked', () => {
    const row = makeGroupRow({ username: 'bia_redzone_fan' });
    const { rerender } = render(<GroupMemberCell row={row} />);
    expect(screen.getByText('bia_redzone_fan').className).toContain('truncate');

    rerender(<GroupMemberCell row={row} wrap />);
    expect(screen.getByText('bia_redzone_fan').className).not.toContain('truncate');
    expect(screen.getByText('bia_redzone_fan').className).toContain('break-all');
    expect(screen.getByText('Packers').className).not.toContain('truncate');
  });
});
