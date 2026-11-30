import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import GroupsError from './error';
import GroupsLoading from './loading';

describe('the groups page boundaries', () => {
  it('says the groups could not load and tries again on request', () => {
    const reset = vi.fn();
    render(<GroupsError error={new Error('boom')} reset={reset} />);

    expect(screen.getByRole('alert')).toHaveTextContent('Não foi possível carregar os grupos.');
    fireEvent.click(screen.getByRole('button', { name: 'Tentar de novo' }));
    expect(reset).toHaveBeenCalledOnce();
  });

  it('says the groups are loading', () => {
    render(<GroupsLoading />);

    expect(screen.getByRole('status')).toHaveTextContent('Carregando grupos...');
  });
});
