import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { GroupActions } from './groupActions';

import { gamePaths } from '@game/navigation/gamePaths';

describe('the group actions', () => {
  it('offers to create a group, join with a code and create a league with friends', () => {
    render(<GroupActions />);

    expect(screen.getByRole('link', { name: 'Criar grupo' })).toHaveAttribute(
      'href',
      gamePaths.groupsNew
    );
    expect(screen.getByRole('link', { name: 'Entrar com código' })).toBeVisible();
    expect(screen.getByRole('link', { name: 'Criar liga com amigos' })).toHaveAttribute(
      'href',
      gamePaths.leagueNew
    );
  });
});
