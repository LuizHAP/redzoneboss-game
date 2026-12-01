import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, it, expect, vi, beforeEach } from 'vitest';

import { FranchiseScreen } from './franchiseScreen';

import { resetNavigation, router, setSearchParams } from '@game/__tests__/mocks/nextNavigation';
import type { Franchise } from '@game/server/data/league/types';

vi.mock('next/navigation', () => import('@game/__tests__/mocks/nextNavigation'));

const franchise = {
  selectFranchise: vi.fn(),
  selectedFranchise: null as Record<string, string> | null,
  error: null as string | null,
  clearError: vi.fn(),
};
vi.mock('@game/lib/franchise', () => ({ useFranchise: () => franchise }));

const PACKERS: Franchise = {
  id: 'team-1',
  name: 'Packers',
  city: 'Green Bay',
  abbreviation: 'GB',
  conference: 'NFC',
  division: 'North',
  primaryColor: '#203731',
  secondaryColor: '#FFB612',
  stadiumId: 'stadium-1',
};
const PACKERS_DETAILS = { ...PACKERS, stadium: null, roster: [] };

function renderScreen(props: Partial<Parameters<typeof FranchiseScreen>[0]> = {}) {
  return render(
    <FranchiseScreen franchises={[PACKERS]} teamDetails={null} careerDeleted={false} {...props} />
  );
}

beforeEach(() => {
  vi.clearAllMocks();
  resetNavigation();
  franchise.selectedFranchise = null;
  franchise.error = null;
  franchise.selectFranchise.mockResolvedValue(undefined);
});

describe('team list', () => {
  it('renders the teams the page read', () => {
    renderScreen();

    expect(screen.getByTestId('division-NFC-North')).toBeInTheDocument();
    expect(screen.getAllByText(/Packers/).length).toBeGreaterThan(0);
  });

  it('always asks to select a franchise, with no way to cancel into a team', () => {
    franchise.selectedFranchise = { city: 'Chicago', name: 'Bears', primaryColor: '#0B162A' };

    renderScreen();

    expect(screen.getByRole('heading', { name: 'Select Your Franchise' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Cancel' })).not.toBeInTheDocument();
    expect(screen.queryByText('Chicago Bears')).not.toBeInTheDocument();
  });
});

describe('after the career was deleted', () => {
  it('says so and tells the admin to choose a team', () => {
    renderScreen({ careerDeleted: true });

    expect(screen.getByRole('status')).toHaveTextContent(
      'Your career was deleted. Choose a team to start again.'
    );
  });

  it('shows no such line otherwise', () => {
    renderScreen();

    expect(screen.queryByRole('status')).not.toBeInTheDocument();
  });
});

describe('the team details', () => {
  it('opens the modal at once and asks the page for the team through the address', async () => {
    const user = userEvent.setup();
    renderScreen();

    await user.click(screen.getAllByText(/Packers/)[0]!);

    expect(screen.getByRole('dialog')).toBeInTheDocument();
    expect(router.replace).toHaveBeenCalledWith('/play/franchise?team=team-1', { scroll: false });
  });

  it('keeps the restart notice in the address', async () => {
    setSearchParams('restarted=true');
    const user = userEvent.setup();
    renderScreen({ careerDeleted: true });

    await user.click(screen.getAllByText(/Packers/)[0]!);

    expect(router.replace).toHaveBeenCalledWith('/play/franchise?restarted=true&team=team-1', {
      scroll: false,
    });
  });

  it('drops the team from the address when the modal closes', async () => {
    setSearchParams('team=team-1');
    const user = userEvent.setup();
    renderScreen({ teamDetails: PACKERS_DETAILS });

    await user.keyboard('{Escape}');

    expect(router.replace).toHaveBeenCalledWith('/play/franchise', { scroll: false });
  });
});

describe('selecting a franchise', () => {
  it('persists the franchise and navigates to the dashboard on confirm', async () => {
    const user = userEvent.setup();
    renderScreen({ teamDetails: PACKERS_DETAILS });

    await user.click(await screen.findByTestId('select-franchise-button'));

    await waitFor(() => {
      expect(franchise.selectFranchise).toHaveBeenCalledWith(
        expect.objectContaining({ id: 'team-1', name: 'Packers', city: 'Green Bay' })
      );
    });
    await waitFor(() => {
      expect(router.push).toHaveBeenCalledWith('/play/dashboard');
    });
  });

  // selectFranchise saves through a Server Action; a refusal must not send the player to a
  // dashboard for a franchise that was never saved.
  it('does not navigate when selectFranchise rejects', async () => {
    franchise.selectFranchise.mockRejectedValue(new Error('save failed'));
    const user = userEvent.setup();
    renderScreen({ teamDetails: PACKERS_DETAILS });

    await user.click(await screen.findByTestId('select-franchise-button'));

    await waitFor(() => {
      expect(franchise.selectFranchise).toHaveBeenCalled();
    });
    expect(router.push).not.toHaveBeenCalled();
  });
});

describe('a refused pick', () => {
  it('shows the refusal above the teams and stays on the screen', () => {
    franchise.error =
      'Too many new franchises are starting right now. Try again in about 40 minutes.';

    renderScreen();

    expect(screen.getByRole('alert')).toHaveTextContent(
      'Too many new franchises are starting right now. Try again in about 40 minutes.'
    );
    expect(screen.getByTestId('division-NFC-North')).toBeInTheDocument();
  });

  it('shows no alert without a refusal', () => {
    renderScreen();

    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });
});
