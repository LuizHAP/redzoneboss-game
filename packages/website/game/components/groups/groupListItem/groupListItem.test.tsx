import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { GroupListItem } from './groupListItem';

const group = { id: 'g-1', name: 'Os Amigos', isOwner: false, memberCount: 3, weekPosition: null };

describe('a group in the list', () => {
  it('shows the Liga badge for a league group', () => {
    render(<GroupListItem group={{ ...group, league: true }} />);

    expect(screen.getByText('Liga')).toBeVisible();
  });

  it('shows no badge for a plain group', () => {
    render(<GroupListItem group={group} />);

    expect(screen.queryByText('Liga')).not.toBeInTheDocument();
    expect(screen.getByText('3 membros')).toBeVisible();
  });
});
