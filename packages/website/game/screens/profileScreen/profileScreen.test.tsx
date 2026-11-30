import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, it, expect, vi, beforeEach } from 'vitest';

import { ProfileScreen } from './profileScreen';

import { resetNavigation } from '@game/__tests__/mocks/nextNavigation';
import type { Profile } from '@game/server/data/me/types';

vi.mock('next/navigation', () => import('@game/__tests__/mocks/nextNavigation'));

const updateProfile = vi.fn();
const updateSettings = vi.fn();
vi.mock('@game/server/actions/me/updateProfile', () => ({
  updateProfile: (input: unknown) => updateProfile(input),
}));
vi.mock('@game/server/actions/me/updateSettings', () => ({
  updateSettings: (input: unknown) => updateSettings(input),
}));

const PROFILE: Profile = {
  user: {
    id: 'user-1',
    username: 'coach',
    email: 'coach@example.com',
    displayName: 'Coach',
    avatarUrl: null,
    createdAt: '2026-10-01T12:00:00.000Z',
    updatedAt: '2026-10-01T12:00:00.000Z',
    lastLoginAt: null,
  },
  favoriteTeam: null,
  settings: {
    theme: 'dark',
    soundEnabled: true,
    notificationsEnabled: true,
    autoSaveEnabled: true,
    difficultyLevel: 'pro',
    gameSpeed: 'normal',
  },
  rankingVisible: true,
};

beforeEach(() => {
  vi.clearAllMocks();
  resetNavigation();
  updateProfile.mockResolvedValue({ ok: true, data: { ...PROFILE.user, username: 'head_coach' } });
  updateSettings.mockResolvedValue({ ok: true, data: { ...PROFILE.settings, gameSpeed: 'fast' } });
});

describe('page load', () => {
  it('renders the profile the page read', () => {
    render(<ProfileScreen profile={PROFILE} />);

    expect(screen.getByTestId('profile-card')).toBeInTheDocument();
    expect(screen.getByTestId('username-value')).toHaveTextContent('coach');
  });

  it('shows the favorite team without offering to change it', () => {
    const favoriteTeam = {
      id: 'GB',
      name: 'Packers',
      city: 'Green Bay',
      abbreviation: 'GB',
      conference: 'NFC',
      division: 'North',
      primaryColor: '#203731',
      secondaryColor: '#FFB612',
    } as const;
    render(<ProfileScreen profile={{ ...PROFILE, favoriteTeam }} />);

    expect(screen.getByTestId('team-name')).toHaveTextContent('Green Bay Packers');
    expect(screen.queryByRole('button', { name: 'Change Team' })).not.toBeInTheDocument();
  });
});

describe('save profile', () => {
  it('saves the form through the action, naming no player', async () => {
    const user = userEvent.setup();
    render(<ProfileScreen profile={PROFILE} />);
    await user.click(screen.getByTestId('edit-profile-button'));

    await user.click(await screen.findByTestId('save-profile-button'));

    await waitFor(() =>
      expect(updateProfile).toHaveBeenCalledWith({
        username: 'coach',
        email: 'coach@example.com',
        displayName: 'Coach',
      })
    );
    expect(await screen.findByTestId('username-value')).toHaveTextContent('head_coach');
  });

  it('leaves edit mode and reports success', async () => {
    const user = userEvent.setup();
    render(<ProfileScreen profile={PROFILE} />);
    await user.click(screen.getByTestId('edit-profile-button'));

    await user.click(await screen.findByTestId('save-profile-button'));

    expect(await screen.findByTestId('success-message')).toBeInTheDocument();
  });

  it("shows the server's reason when the save is refused", async () => {
    updateProfile.mockResolvedValue({
      ok: false,
      error: 'invalid_input',
      message: "Username 'coach' is already taken",
    });
    const user = userEvent.setup();
    render(<ProfileScreen profile={PROFILE} />);
    await user.click(screen.getByTestId('edit-profile-button'));

    await user.click(await screen.findByTestId('save-profile-button'));

    expect(await screen.findByTestId('error-message')).toHaveTextContent(
      "Username 'coach' is already taken"
    );
  });
});

describe('save settings', () => {
  it('saves the settings through the action', async () => {
    const user = userEvent.setup();
    render(<ProfileScreen profile={PROFILE} />);
    await user.click(await screen.findByTestId('edit-settings-button'));

    await user.click(await screen.findByTestId('save-settings-button'));

    await waitFor(() => expect(updateSettings).toHaveBeenCalledWith(PROFILE.settings));
    expect(await screen.findByTestId('success-message')).toBeInTheDocument();
  });
});

describe('the old tutorial', () => {
  it('offers no Replay Tutorial', () => {
    render(<ProfileScreen profile={PROFILE} />);

    expect(screen.queryByRole('button', { name: /Replay Tutorial/ })).not.toBeInTheDocument();
    expect(screen.queryByText('Tutorial')).not.toBeInTheDocument();
  });
});
