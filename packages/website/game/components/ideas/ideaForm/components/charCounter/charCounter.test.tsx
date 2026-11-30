import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { CharCounter } from './charCounter';

describe('CharCounter', () => {
  it('counts down to the limit and then the characters over', () => {
    const { rerender } = render(<CharCounter length={47} max={80} />);
    expect(screen.getByText('33 restantes')).toBeInTheDocument();

    rerender(<CharCounter length={523} max={500} />);
    expect(screen.getByText('23 a mais')).toBeInTheDocument();
  });
});
