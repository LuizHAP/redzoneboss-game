import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import IdeasError from './error';

describe('the ideas error state', () => {
  it('says the load failed and retries on request', async () => {
    const reset = vi.fn();
    render(<IdeasError error={new Error('boom')} reset={reset} />);

    expect(screen.getByRole('alert')).toHaveTextContent('Não foi possível carregar as ideias.');

    await userEvent.click(screen.getByRole('button', { name: 'Tentar de novo' }));

    expect(reset).toHaveBeenCalledTimes(1);
  });
});
