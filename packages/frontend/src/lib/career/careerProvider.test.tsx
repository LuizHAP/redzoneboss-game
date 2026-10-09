import { API_BASE_URL } from '@endzone/shared/constants/app';
import { act, render, screen, waitFor } from '@testing-library/react';
import { delay, http, HttpResponse } from 'msw';
import { describe, it, expect, beforeEach, vi } from 'vitest';

import { CareerProvider, useCareer } from './careerProvider';

import { makeHubSnapshot } from '@/__tests__/mocks/hubSnapshot';
import { server } from '@/__tests__/mocks/server';

let mockPathname = '/dashboard';
let mockTeamId: string | null = 'team-gb';

vi.mock('@tanstack/react-router', () => ({
  useRouterState: ({ select }: { select: (s: { location: { pathname: string } }) => string }) =>
    select({ location: { pathname: mockPathname } }),
}));

vi.mock('@/lib/franchise', () => ({
  useFranchise: () => ({ selectedFranchise: mockTeamId === null ? null : { id: mockTeamId } }),
}));

function Probe() {
  const { snapshot, status, error, reload } = useCareer();
  return (
    <div>
      <span data-testid="status">{status}</span>
      <span data-testid="team">{snapshot?.team.id ?? 'none'}</span>
      <span data-testid="week">{snapshot?.season?.currentWeek ?? 'none'}</span>
      <span data-testid="error">{error ?? 'none'}</span>
      <button onClick={() => void reload()}>reload</button>
    </div>
  );
}

function renderProvider() {
  const view = render(
    <CareerProvider>
      <Probe />
    </CareerProvider>
  );
  return {
    ...view,
    rerenderProvider: () =>
      view.rerender(
        <CareerProvider>
          <Probe />
        </CareerProvider>
      ),
  };
}

function serveHub(respond: (teamId: string) => Promise<Response> | Response) {
  const requests: string[] = [];
  server.use(
    http.get(`${API_BASE_URL}/hub/:teamId`, ({ params }) => {
      const teamId = String(params.teamId);
      requests.push(teamId);
      return respond(teamId);
    })
  );
  return requests;
}

const ok = (teamId: string, week = 7) =>
  HttpResponse.json({
    success: true,
    data: makeHubSnapshot({
      team: { ...makeHubSnapshot().team, id: teamId },
      season: { ...makeHubSnapshot().season!, currentWeek: week },
    }),
  });

beforeEach(() => {
  mockPathname = '/dashboard';
  mockTeamId = 'team-gb';
});

describe('CareerProvider', () => {
  it('loads the snapshot once each time the path enters a career screen', async () => {
    const requests = serveHub((teamId) => ok(teamId));
    const { rerenderProvider } = renderProvider();
    await waitFor(() => expect(screen.getByTestId('status')).toHaveTextContent('ready'));

    mockPathname = '/roster';
    rerenderProvider();
    await waitFor(() => expect(requests).toHaveLength(2));
    rerenderProvider();
    mockPathname = '/game/abc';
    rerenderProvider();
    mockPathname = '/standings';
    rerenderProvider();

    await waitFor(() => expect(requests).toEqual(['team-gb', 'team-gb', 'team-gb']));
  });

  it('sends nothing on another screen or with no team selected', async () => {
    const requests = serveHub((teamId) => ok(teamId));
    mockPathname = '/franchise';
    const { rerenderProvider } = renderProvider();
    mockPathname = '/dashboard';
    mockTeamId = null;
    rerenderProvider();
    await new Promise((resolve) => setTimeout(resolve, 50));

    expect(requests).toEqual([]);
    expect(screen.getByTestId('status')).toHaveTextContent('idle');
  });

  it('is loading only until the first snapshot arrives', async () => {
    serveHub(async (teamId) => {
      await delay(20);
      return ok(teamId);
    });
    renderProvider();

    expect(screen.getByTestId('status')).toHaveTextContent('loading');
    await waitFor(() => expect(screen.getByTestId('status')).toHaveTextContent('ready'));
    expect(screen.getByTestId('week')).toHaveTextContent('7');
  });

  it('keeps the previous snapshot and stays ready while it reloads', async () => {
    let week = 7;
    serveHub(async (teamId) => {
      await delay(30);
      return ok(teamId, week);
    });
    renderProvider();
    await waitFor(() => expect(screen.getByTestId('week')).toHaveTextContent('7'));

    week = 8;
    act(() => screen.getByRole('button', { name: 'reload' }).click());

    expect(screen.getByTestId('status')).toHaveTextContent('ready');
    expect(screen.getByTestId('week')).toHaveTextContent('7');
    await waitFor(() => expect(screen.getByTestId('week')).toHaveTextContent('8'));
  });

  it('reports a failure, and loads again on reload', async () => {
    let fail = true;
    serveHub((teamId) =>
      fail
        ? HttpResponse.json(
            { success: false, error: { message: 'Database down', statusCode: 500 } },
            { status: 500 }
          )
        : ok(teamId)
    );
    renderProvider();
    await waitFor(() => expect(screen.getByTestId('status')).toHaveTextContent('error'));
    expect(screen.getByTestId('error')).toHaveTextContent('Database down');

    fail = false;
    act(() => screen.getByRole('button', { name: 'reload' }).click());

    await waitFor(() => expect(screen.getByTestId('status')).toHaveTextContent('ready'));
    expect(screen.getByTestId('error')).toHaveTextContent('none');
  });

  it('drops a response for a team that is no longer selected', async () => {
    serveHub(async (teamId) => {
      await delay(teamId === 'team-gb' ? 60 : 10);
      return ok(teamId);
    });
    const { rerenderProvider } = renderProvider();

    mockTeamId = 'team-chi';
    rerenderProvider();
    await waitFor(() => expect(screen.getByTestId('team')).toHaveTextContent('team-chi'));
    await new Promise((resolve) => setTimeout(resolve, 80));

    expect(screen.getByTestId('team')).toHaveTextContent('team-chi');
  });
});
