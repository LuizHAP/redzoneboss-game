import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { TeamCard } from './teamCard';

const packers = {
  id: 'team-gb',
  name: 'Packers',
  city: 'Green Bay',
  abbreviation: 'GB',
  conference: 'NFC' as const,
  division: 'North' as const,
  primaryColor: '#203731',
  secondaryColor: '#FFB612',
};

describe('a franchise card', () => {
  it("shows the team's logo", () => {
    render(<TeamCard {...packers} logoUrl="/teamLogos/gb.png" />);

    expect(screen.getByRole('img', { name: 'Green Bay Packers' })).toHaveAttribute(
      'src',
      '/teamLogos/gb.png'
    );
  });

  it('shows the abbreviation in the team colors without a logo', () => {
    render(<TeamCard {...packers} />);

    expect(screen.getByRole('img', { name: 'Green Bay Packers' })).toHaveTextContent('GB');
  });
});
