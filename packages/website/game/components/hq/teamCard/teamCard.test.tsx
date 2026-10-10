import { render, screen } from '@testing-library/react';
import { describe, it, expect } from 'vitest';

import { TeamCard } from './teamCard';

import { makeHubSnapshot } from '@game/__tests__/mocks/hubSnapshot';

describe('TeamCard', () => {
  const { team, record } = makeHubSnapshot();

  it('shows the team, its division, stadium, record and position', () => {
    render(<TeamCard team={team} record={record} />);

    expect(screen.getByRole('img', { name: 'Green Bay Packers' })).toBeInTheDocument();
    expect(screen.getByText('Green Bay')).toBeInTheDocument();
    expect(screen.getByText('Packers')).toBeInTheDocument();
    expect(screen.getByText('NFC · North Division')).toBeInTheDocument();
    expect(screen.getByText('Lambeau Field')).toBeInTheDocument();
    expect(screen.getByText('81,441 seats')).toBeInTheDocument();
    expect(screen.getByText('3-3-0')).toBeInTheDocument();
    expect(screen.getByText('2nd')).toBeInTheDocument();
    expect(screen.getByText('in NFC North')).toBeInTheDocument();
  });

  it('hides the stadium line when the team has none', () => {
    render(<TeamCard team={{ ...team, stadium: null }} record={record} />);

    expect(screen.queryByText(/Lambeau Field/)).not.toBeInTheDocument();
  });
});
