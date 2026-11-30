import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import { AuthorChoice } from './authorChoice';

describe('AuthorChoice', () => {
  it('reports the choice the player makes', async () => {
    const onChange = vi.fn();
    render(
      <AuthorChoice showUsername={false} onChange={onChange} username="lpansarini" usernameChosen />
    );

    await userEvent.click(screen.getByRole('radio', { name: /lpansarini/ }));

    expect(onChange).toHaveBeenCalledWith(true);
    expect(screen.queryByRole('link')).toBeNull();
  });
});
