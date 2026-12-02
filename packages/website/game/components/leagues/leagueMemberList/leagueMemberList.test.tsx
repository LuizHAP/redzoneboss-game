import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { LeagueMemberList } from './leagueMemberList';

const clubs = [{ teamId: 'team-gb', name: 'Green Bay Packers', heldBy: 'ana_blitz' }];
const seat = { teamId: null, you: false, ready: null, outOfPlayoffs: false };

describe('the league member list', () => {
  it('shows a member with no club as "sem clube" and one with a club by its name', () => {
    render(
      <LeagueMemberList
        seats={[
          { ...seat, username: 'ana_blitz', teamId: 'team-gb', you: true },
          { ...seat, username: 'bia_punt' },
        ]}
        clubs={clubs}
        showReady={false}
      />
    );

    expect(screen.getByText('ana_blitz (você)')).toBeVisible();
    expect(screen.getByText('Green Bay Packers')).toBeVisible();
    expect(screen.getByText('sem clube')).toBeVisible();
  });

  it('shows ready or waiting when asked, and a username as text', () => {
    const { container } = render(
      <LeagueMemberList
        seats={[
          { ...seat, username: '<b>x</b>', teamId: 'team-gb', ready: true },
          { ...seat, username: 'bia', teamId: 'team-gb', ready: false },
        ]}
        clubs={clubs}
        showReady
      />
    );

    expect(container.querySelector('b')).toBeNull();
    expect(screen.getByText('pronto')).toBeVisible();
    expect(screen.getByText('aguardando')).toBeVisible();
  });
});
