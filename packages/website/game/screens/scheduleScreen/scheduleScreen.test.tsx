import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, it, expect, vi, beforeEach } from 'vitest';

import { ScheduleScreen } from './scheduleScreen';

import { resetNavigation, router } from '@game/__tests__/mocks/nextNavigation';
import { contrastRatio, mixColors, THEME_SURFACES } from '@game/lib/teamColor/readableTeamColor';

vi.mock('next/navigation', () => import('@game/__tests__/mocks/nextNavigation'));

// The two tab panels are covered by their own suites.
vi.mock('@game/components/schedule/scheduleView', () => ({
  ScheduleView: () => <div data-testid="schedule-view" />,
}));
vi.mock('@game/components/schedule/playoffBracket', () => ({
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

function renderScreen() {
  return render(<ScheduleScreen season={null} week={1} games={[]} seeding={null} bracket={null} />);
}

describe('page', () => {
  it('renders once a franchise is selected', () => {
    selectFranchise();

    renderScreen();

    expect(screen.getByTestId('schedule-page')).toBeInTheDocument();
  });
});

describe('header', () => {
  it('shows the season title and the selected team', () => {
    selectFranchise();

    renderScreen();

    expect(screen.getByRole('heading', { name: /Season Schedule/i })).toBeInTheDocument();
    expect(screen.getByText(/Green Bay Packers/)).toBeInTheDocument();
    expect(screen.getByText(/NFC North/)).toBeInTheDocument();
  });

  // "Season Schedule" in Green Bay's green nearly vanished on the dark theme, the game's default.
  it("shows the title in the team's color at 4.5:1 or more on the dark theme", () => {
    selectFranchise();

    renderScreen();

    const title = screen.getByRole('heading', { name: /Season Schedule/i });
    const [r, g, b] = (title.style.color.match(/\d+/g) ?? []).map(Number) as [
      number,
      number,
      number,
    ];
    const color = `#${[r, g, b].map((c) => c.toString(16).padStart(2, '0')).join('')}`;
    const background = mixColors('#203731', THEME_SURFACES.dark, 0.19);
    expect(contrastRatio(color, background)).toBeGreaterThanOrEqual(4.5);
  });

  it('navigates to the dashboard when the Dashboard button is clicked', async () => {
    selectFranchise();
    const user = userEvent.setup();
    renderScreen();

    await user.click(screen.getByRole('button', { name: /Dashboard/i }));

    expect(router.push).toHaveBeenCalledWith('/play/dashboard');
  });
});

describe('tabs', () => {
  it('shows the regular season view first', () => {
    selectFranchise();

    renderScreen();

    expect(screen.getByTestId('schedule-view')).toBeInTheDocument();
  });

  it('switches to the playoff bracket', async () => {
    selectFranchise();
    const user = userEvent.setup();
    renderScreen();

    await user.click(screen.getByRole('tab', { name: /Playoffs/i }));

    expect(await screen.findByTestId('playoff-bracket')).toBeInTheDocument();
  });
});
