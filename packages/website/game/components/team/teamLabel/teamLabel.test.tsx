import { render, screen, fireEvent } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { TeamLabel } from './teamLabel';

const team = {
  city: 'Philadelphia',
  name: 'Eagles',
  abbreviation: 'PHL',
  primaryColor: '#004c54',
  secondaryColor: '#a5acaf',
};

describe('TeamLabel', () => {
  it('shows the logo next to the abbreviation', () => {
    render(<TeamLabel team={{ ...team, logoUrl: '/logos/phl.png' }} />);

    expect(screen.getByRole('img', { name: 'Philadelphia Eagles' })).toHaveAttribute('src');
    expect(screen.getByText('PHL')).toBeInTheDocument();
  });

  it('falls back to the team box in its colors when the team has no logo', () => {
    render(<TeamLabel team={{ ...team, logoUrl: null }} />);

    const box = screen.getByRole('img', { name: 'Philadelphia Eagles' });
    expect(box.tagName).not.toBe('IMG');
    expect(screen.getByText('PHL')).toBeInTheDocument();
  });

  it('falls back to the box when the logo fails to load', () => {
    render(<TeamLabel team={{ ...team, logoUrl: '/logos/missing.png' }} />);

    fireEvent.error(screen.getByRole('img', { name: 'Philadelphia Eagles' }));

    expect(screen.getByRole('img', { name: 'Philadelphia Eagles' }).tagName).not.toBe('IMG');
  });
});
