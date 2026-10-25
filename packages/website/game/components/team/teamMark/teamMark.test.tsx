import { fireEvent, render, screen } from '@testing-library/react';
import { describe, it, expect } from 'vitest';

import { TeamMark } from './teamMark';

import { SiteThemeProvider } from '@game/__tests__/utils/siteThemeProvider';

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

  it('shows the version drawn for dark backgrounds in the dark theme', () => {
    localStorage.setItem('theme', 'dark');
    render(
      <SiteThemeProvider>
        <TeamMark team={{ ...packers, logoUrl: '/teamLogos/gb.png' }} />
      </SiteThemeProvider>
    );

    expect(screen.getByRole('img', { name: 'Green Bay Packers' })).toHaveAttribute(
      'src',
      '/teamLogos/dark/gb.png'
    );
    localStorage.removeItem('theme');
  });

  it('falls back to the abbreviation in the team colors when the logo fails to load', () => {
    render(<TeamMark team={{ ...packers, logoUrl: '/teamLogos/missing.png' }} size="lg" />);

    fireEvent.error(screen.getByRole('img', { name: 'Green Bay Packers' }));

    const mark = screen.getByRole('img', { name: 'Green Bay Packers' });
    expect(mark.tagName).toBe('DIV');
    expect(mark).toHaveTextContent('GB');
  });

  it('falls back to the abbreviation in the team colors without a logo', () => {
    render(<TeamMark team={{ ...packers, logoUrl: null }} size="lg" />);

    const mark = screen.getByRole('img', { name: 'Green Bay Packers' });
    expect(mark.tagName).toBe('DIV');
    expect(mark).toHaveTextContent('GB');
    expect(mark).toHaveStyle({ backgroundColor: '#203731', color: '#FFB612' });
  });
});
