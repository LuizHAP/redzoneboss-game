import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { GroupNotFoundScreen } from './groupNotFoundScreen';

import { gamePaths } from '@game/navigation/gamePaths';

describe('the group not found screen', () => {
  it('says the group was not found and links back to the groups, with no group data', () => {
    const { container } = render(<GroupNotFoundScreen />);

    expect(screen.getByText('Grupo não encontrado.')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Voltar para Grupos' })).toHaveAttribute(
      'href',
      gamePaths.groups
    );
    expect(container.textContent).not.toMatch(/[A-Z2-9]{8}|membros/);
  });
});
