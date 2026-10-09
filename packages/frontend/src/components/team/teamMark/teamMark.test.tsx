import { render, screen } from '@testing-library/react';
import { describe, it, expect } from 'vitest';

import { TeamMark } from './teamMark';

const packers = {
  city: 'Green Bay',
  name: 'Packers',
  abbreviation: 'GB',
  primaryColor: '#203731',
  secondaryColor: '#FFB612',
};

describe('TeamMark', () => {
  it("shows the team's logo when it has one", () => {
    render(<TeamMark team={{ ...packers, logoUrl: '/logos/gb.png' }} />);

    expect(screen.getByRole('img', { name: 'Green Bay Packers' })).toHaveAttribute(
      'src',
      '/logos/gb.png'
    );
  });

  it('falls back to the abbreviation in the team colors without a logo', () => {
    render(<TeamMark team={{ ...packers, logoUrl: null }} size="lg" />);

    const mark = screen.getByRole('img', { name: 'Green Bay Packers' });
    expect(mark.tagName).toBe('DIV');
    expect(mark).toHaveTextContent('GB');
    expect(mark).toHaveStyle({ backgroundColor: '#203731', color: '#FFB612' });
  });
});
