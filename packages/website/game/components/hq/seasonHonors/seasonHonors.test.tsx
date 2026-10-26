import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { SeasonHonors } from './seasonHonors';

import { makeSeasonResult } from '@game/__tests__/mocks/hubSeasonResult';

describe('SeasonHonors', () => {
  it('lists the champion, both conference champions and the division winners', () => {
    render(<SeasonHonors result={makeSeasonResult()} teamId="team-gb" />);

    expect(screen.getByText('2026 honors')).toBeInTheDocument();
    expect(screen.getByText('Champion')).toBeInTheDocument();
    expect(screen.getByText('Super Bowl')).toBeInTheDocument();
    expect(screen.getByText('Conference champions')).toBeInTheDocument();
    expect(screen.getByText('Division winners')).toBeInTheDocument();
    expect(screen.getByText('NFC North')).toBeInTheDocument();
    expect(screen.getAllByText('Packers')).toHaveLength(3);
    expect(screen.getByRole('link', { name: /Bracket/ })).toHaveAttribute('href', '/play/schedule');
  });
});
