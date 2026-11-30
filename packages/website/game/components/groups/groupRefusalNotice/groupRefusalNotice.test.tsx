import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { GroupRefusalNotice } from './groupRefusalNotice';

import { gamePaths } from '@game/navigation/gamePaths';

describe('GroupRefusalNotice', () => {
  it('shows the message as an alert', () => {
    render(<GroupRefusalNotice code="wrong_code" message="Código não encontrado." />);

    expect(screen.getByRole('alert')).toHaveTextContent('Código não encontrado.');
  });

  it.each([
    ['wrong_code', 'border-red-600'],
    ['group_full', 'border-red-600'],
    ['locked', 'border-amber-600'],
    ['group_limit', 'border-amber-600'],
    ['username_not_chosen', 'border-amber-600'],
    ['already_member', 'bg-muted'],
    ['not_found', 'bg-muted'],
  ] as const)('draws %s with a thick left border in its colour', (code, colour) => {
    render(<GroupRefusalNotice code={code} message="Texto" />);

    expect(screen.getByRole('alert').className).toContain('border-l-4');
    expect(screen.getByRole('alert').className).toContain(colour);
  });

  it.each([['wrong_code'], ['group_full'], ['locked'], ['not_owner']] as const)(
    'offers no action for %s',
    (code) => {
      render(<GroupRefusalNotice code={code} message="Texto" />);

      expect(screen.queryByRole('link')).not.toBeInTheDocument();
    }
  );

  it('offers Ver meus grupos for group_limit', () => {
    render(<GroupRefusalNotice code="group_limit" message="Texto" />);

    expect(screen.getByRole('link', { name: 'Ver meus grupos' })).toHaveAttribute(
      'href',
      gamePaths.groups
    );
  });

  it('offers the username screen, coming back to the same address, for username_not_chosen', () => {
    render(
      <GroupRefusalNotice
        code="username_not_chosen"
        message="Texto"
        returnUrl={gamePaths.groupsNew}
      />
    );

    expect(screen.getByRole('link', { name: 'Escolher nome de usuário' })).toHaveAttribute(
      'href',
      '/play/username?returnUrl=%2Fplay%2Fgroups%2Fnew'
    );
  });

  it('offers to open the group the person is already in', () => {
    render(<GroupRefusalNotice code="already_member" message="Texto" groupId="g-1" />);

    expect(screen.getByRole('link', { name: 'Abrir o grupo' })).toHaveAttribute(
      'href',
      gamePaths.group('g-1')
    );
  });

  it('offers to go back to the list for not_found', () => {
    render(<GroupRefusalNotice code="not_found" message="Grupo não encontrado." />);

    expect(screen.getByRole('link', { name: 'Voltar para Grupos' })).toHaveAttribute(
      'href',
      gamePaths.groups
    );
  });
});
