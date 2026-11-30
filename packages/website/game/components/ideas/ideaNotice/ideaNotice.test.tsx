import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { IdeaNotice } from './ideaNotice';

describe('IdeaNotice', () => {
  it('says voting guarantees nothing, with no way to close it', () => {
    render(<IdeaNotice />);

    expect(screen.getByRole('note')).toHaveTextContent('Votar não garante que a ideia será feita.');
    expect(screen.queryByRole('button')).toBeNull();
  });
});
