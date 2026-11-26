import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, it, expect, vi, beforeEach } from 'vitest';

import { ScheduleScreen } from './scheduleScreen';
import type { ScheduleScreenProps } from './types';

import { resetNavigation } from '@game/__tests__/mocks/nextNavigation';

vi.mock('next/navigation', () => import('@game/__tests__/mocks/nextNavigation'));

// The two tab panels are covered by their own suites.
vi.mock('@game/components/schedule/scheduleView/scheduleView', () => ({
  ScheduleView: ({ calendar }: { calendar?: unknown }) => (
    <div data-testid="schedule-view" data-calendar={calendar === null ? 'no' : 'yes'} />
  ),
}));
vi.mock('@game/components/schedule/playoffBracket/playoffBracket', () => ({
  PlayoffBracket: () => <div data-testid="playoff-bracket" />,
}));

const franchise = {
  selectedFranchise: null as Record<string, string> | null,
  isLoading: false,
};
vi.mock('@game/lib/franchise', () => ({ useFranchise: () => franchise }));

function selectFranchise() {
  franchise.selectedFranchise = {
    id: 'team-1',
    name: 'Packers',
    city: 'Green Bay',
    abbreviation: 'GB',
    conference: 'NFC',
    division: 'North',
    primaryColor: '#203731',
    secondaryColor: '#FFB612',
  };
}

beforeEach(() => {
  vi.clearAllMocks();
  resetNavigation();
  franchise.selectedFranchise = null;
  franchise.isLoading = false;
});

function renderScreen(calendar: ScheduleScreenProps['calendar'] = null) {
  return render(
    <ScheduleScreen
      season={null}
      week={1}
      games={[]}
      seeding={null}
      bracket={null}
      calendar={calendar}
    />
  );
}

describe('page', () => {
  it('renders once a franchise is selected', () => {
    selectFranchise();

    renderScreen();

    expect(screen.getByTestId('schedule-page')).toBeInTheDocument();
  });
});

describe('header', () => {
  it('leaves the team and the screen to the career bar', () => {
    selectFranchise();

    renderScreen();

    expect(screen.queryByRole('heading', { level: 1 })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /Dashboard/i })).not.toBeInTheDocument();
    expect(screen.getByRole('tab', { name: 'Regular Season' })).toHaveAttribute(
      'aria-selected',
      'true'
    );
  });
});

describe('tabs', () => {
  it('shows the regular season view first', () => {
    selectFranchise();

    renderScreen();

    expect(screen.getByTestId('schedule-view')).toBeInTheDocument();
  });

  it('hands the calendar to the regular season view', () => {
    selectFranchise();

    renderScreen({ upcoming: [], results: [] });

    expect(screen.getByTestId('schedule-view')).toHaveAttribute('data-calendar', 'yes');
  });

  it('hands over no calendar when the page has none', () => {
    selectFranchise();

    renderScreen(null);

    expect(screen.getByTestId('schedule-view')).toHaveAttribute('data-calendar', 'no');
  });

  it('switches to the playoff bracket', async () => {
    selectFranchise();
    const user = userEvent.setup();
    renderScreen();

    await user.click(screen.getByRole('tab', { name: /Playoffs/i }));

    expect(await screen.findByTestId('playoff-bracket')).toBeInTheDocument();
  });
});
