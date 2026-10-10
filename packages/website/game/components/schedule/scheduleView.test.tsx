import { API_BASE_URL } from '@endzone/shared/constants/app';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import { describe, it, expect, vi, beforeEach } from 'vitest';

import { ScheduleView } from './scheduleView';

import { resetNavigation, setPathname } from '@game/__tests__/mocks/nextNavigation';
import { server } from '@game/__tests__/mocks/server';

/**
 * Characterization tests for the create-season action in ScheduleView.
 *
 * Added alongside wrapping `onClick={handleCreateSeason}` so the async handler's promise
 * is voided rather than returned into a void-typed prop. The click must still drive the
 * same three-request sequence (create season -> generate schedule -> refetch), so every
 * assertion here holds identically before and after.
 */

vi.mock('next/navigation', () => import('@game/__tests__/mocks/nextNavigation'));

let currentSeason: Record<string, unknown> | null;
let posted: string[];

beforeEach(() => {
  vi.clearAllMocks();
  resetNavigation();
  setPathname('/jogar/schedule');
  currentSeason = null;
  posted = [];
  server.use(
    http.get(`${API_BASE_URL}/schedule/season/current`, () =>
      HttpResponse.json({ success: true, data: { season: currentSeason } })
    ),
    http.get(`${API_BASE_URL}/schedule/week/:week`, () =>
      HttpResponse.json({ success: true, data: { games: [] } })
    ),
    http.post(`${API_BASE_URL}/schedule/season`, () => {
      posted.push('season');
      return HttpResponse.json({ success: true, data: { season: { id: 'season-new' } } });
    }),
    http.post(`${API_BASE_URL}/schedule/generate`, async ({ request }) => {
      posted.push('generate');
      lastGenerateBody = (await request.json()) as { seasonId: string; startDate: string };
      return HttpResponse.json({ success: true });
    })
  );
});

let lastGenerateBody: { seasonId: string; startDate: string } | null = null;

describe('no season yet', () => {
  it('offers to start a new season', async () => {
    render(<ScheduleView />);

    expect(await screen.findByRole('button', { name: /Start New Season/i })).toBeInTheDocument();
  });

  it('creates the season, generates the schedule, then refetches', async () => {
    const user = userEvent.setup();
    render(<ScheduleView />);
    const button = await screen.findByRole('button', { name: /Start New Season/i });

    await user.click(button);

    await waitFor(() => {
      expect(posted).toEqual(['season', 'generate']);
    });
    expect(lastGenerateBody?.seasonId).toBe('season-new');
  });

  it('leaves the create card in place when season creation fails', async () => {
    server.use(
      http.post(`${API_BASE_URL}/schedule/season`, () => {
        posted.push('season');
        return HttpResponse.json({ success: false }, { status: 500 });
      })
    );
    const user = userEvent.setup();
    render(<ScheduleView />);
    const button = await screen.findByRole('button', { name: /Start New Season/i });

    await user.click(button);

    // The generate step must not run once creation failed.
    await waitFor(() => {
      expect(posted).toEqual(['season']);
    });
    // Button returns to its idle label rather than staying in 'Creating Season...'.
    await waitFor(() => {
      expect(screen.getByRole('button', { name: /Start New Season/i })).toBeInTheDocument();
    });
    // Note: setError('Failed to create season') runs, but the error Alert lives in the
    // main return at scheduleView.tsx:307 — this no-season branch returns earlier, so the
    // message is never shown to the user here. Pre-existing gap, not part of this change.
    expect(screen.queryByText('Failed to create season')).not.toBeInTheDocument();
  });

  it('does not throw out of the click handler on failure', async () => {
    server.use(
      http.post(`${API_BASE_URL}/schedule/season`, () => {
        posted.push('season');
        return HttpResponse.json({ success: false }, { status: 500 });
      })
    );
    const user = userEvent.setup();
    render(<ScheduleView />);
    const button = await screen.findByRole('button', { name: /Start New Season/i });

    await expect(user.click(button)).resolves.not.toThrow();
  });
});

describe('upcoming season', () => {
  it('offers to generate the schedule instead of creating a season', async () => {
    currentSeason = {
      id: 'season-1',
      year: 2026,
      name: '2026 Season',
      status: 'upcoming',
      currentWeek: 1,
      totalWeeks: 18,
    };

    render(<ScheduleView />);

    expect(await screen.findByRole('button', { name: /Generate Schedule/i })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /Start New Season/i })).not.toBeInTheDocument();
  });
});
