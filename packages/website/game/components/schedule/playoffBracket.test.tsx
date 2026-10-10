import { API_BASE_URL } from '@endzone/shared/constants/app';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import { describe, it, expect, vi, beforeEach } from 'vitest';

import { PlayoffBracket } from './playoffBracket';

import { server } from '@game/__tests__/mocks/server';

/**
 * Characterization tests for the generate-playoffs action in PlayoffBracket.
 *
 * Added alongside wrapping `onClick={handleGeneratePlayoffs}` so the async handler's
 * promise is voided rather than returned into a void-typed prop. The click must still
 * POST to the same endpoint and still refetch afterwards, so every assertion here holds
 * identically before and after.
 */

const emptyBracket = { wildCard: [], divisional: [], conference: [], superBowl: [] };

function seedingResponse() {
  return HttpResponse.json({
    success: true,
    data: { afc: { seeding: [] }, nfc: { seeding: [] } },
  });
}

let generateCalls: number;
let bracketPayload: typeof emptyBracket;

beforeEach(() => {
  vi.clearAllMocks();
  generateCalls = 0;
  bracketPayload = emptyBracket;
  server.use(
    http.get(`${API_BASE_URL}/schedule/playoffs/seeding`, () => seedingResponse()),
    http.get(`${API_BASE_URL}/schedule/playoffs/bracket`, () =>
      HttpResponse.json({ success: true, data: { bracket: bracketPayload } })
    ),
    http.post(`${API_BASE_URL}/schedule/playoffs/generate`, async ({ request }) => {
      generateCalls += 1;
      const body = (await request.json()) as { seasonId: string };
      lastGenerateBody = body;
      return HttpResponse.json({ success: true });
    })
  );
});

let lastGenerateBody: { seasonId: string } | null = null;

describe('generate playoffs button', () => {
  it('is offered while no playoff games exist', async () => {
    render(<PlayoffBracket seasonId="season-1" />);

    await waitFor(() => {
      expect(screen.getByRole('button', { name: /Generate Playoff Bracket/i })).toBeInTheDocument();
    });
  });

  it('is not offered without a seasonId', async () => {
    render(<PlayoffBracket />);

    await waitFor(() => {
      expect(screen.getByTestId('playoff-bracket')).toBeInTheDocument();
    });
    expect(
      screen.queryByRole('button', { name: /Generate Playoff Bracket/i })
    ).not.toBeInTheDocument();
  });

  it('posts the seasonId when clicked', async () => {
    const user = userEvent.setup();
    render(<PlayoffBracket seasonId="season-42" />);
    const button = await screen.findByRole('button', { name: /Generate Playoff Bracket/i });

    await user.click(button);

    await waitFor(() => {
      expect(generateCalls).toBe(1);
    });
    expect(lastGenerateBody).toEqual({ seasonId: 'season-42' });
  });

  it('refetches the bracket after generating, replacing the empty state', async () => {
    const user = userEvent.setup();
    render(<PlayoffBracket seasonId="season-1" />);
    const button = await screen.findByRole('button', { name: /Generate Playoff Bracket/i });

    // Once generation succeeds the server starts returning a populated bracket.
    bracketPayload = {
      ...emptyBracket,
      wildCard: [
        {
          id: 'game-1',
          homeTeamId: 'team-1',
          awayTeamId: 'team-2',
          homeTeam: null,
          awayTeam: null,
          status: 'scheduled',
          homeScore: 0,
          awayScore: 0,
          round: 'wild_card',
          week: 19,
        },
      ],
    } as typeof emptyBracket;

    await user.click(button);

    await waitFor(() => {
      expect(
        screen.queryByRole('button', { name: /Generate Playoff Bracket/i })
      ).not.toBeInTheDocument();
    });
    expect(screen.getByText('Wild Card Round')).toBeInTheDocument();
  });

  it('surfaces an error and keeps the button when generation fails', async () => {
    server.use(
      http.post(`${API_BASE_URL}/schedule/playoffs/generate`, () =>
        HttpResponse.json({ success: false }, { status: 500 })
      )
    );
    const user = userEvent.setup();
    render(<PlayoffBracket seasonId="season-1" />);
    const button = await screen.findByRole('button', { name: /Generate Playoff Bracket/i });

    await user.click(button);

    await waitFor(() => {
      expect(screen.getByText('Failed to generate playoff bracket')).toBeInTheDocument();
    });
    expect(screen.getByRole('button', { name: /Generate Playoff Bracket/i })).toBeInTheDocument();
  });

  it('does not throw out of the click handler when generation fails', async () => {
    server.use(
      http.post(`${API_BASE_URL}/schedule/playoffs/generate`, () =>
        HttpResponse.json({ success: false }, { status: 500 })
      )
    );
    const user = userEvent.setup();
    render(<PlayoffBracket seasonId="season-1" />);
    const button = await screen.findByRole('button', { name: /Generate Playoff Bracket/i });

    await expect(user.click(button)).resolves.not.toThrow();
  });
});
