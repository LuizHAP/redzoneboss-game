import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { RankingHeader } from './rankingHeader';

describe('the header of the public ranking', () => {
  it('links to the site home and to the game', () => {
    render(<RankingHeader />);

    expect(screen.getByRole('link', { name: 'Redzone Boss home' })).toHaveAttribute('href', '/');
    expect(screen.getByRole('link', { name: 'Play' })).toHaveAttribute('href', '/play');
  });
});
