import { render, screen, within } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { DashboardScreen } from './dashboardScreen';

import { makeAgenda, makeLinkItem } from '@game/__tests__/mocks/agenda';
import { makeHubSnapshot, weekSevenGame } from '@game/__tests__/mocks/hubSnapshot';
import { resetNavigation, setPathname } from '@game/__tests__/mocks/nextNavigation';
import { CareerHub } from '@game/lib/career/careerHub';
import { CareerProvider } from '@game/lib/career/careerProvider';
import type { Agenda } from '@game/server/data/hub/agenda/types';

import type { AgendaItemType } from '@/lib/analytics/eventProperties';

vi.mock('next/navigation', () => import('@game/__tests__/mocks/nextNavigation'));
vi.mock('@/lib/analytics/trackEvent', () => ({ trackEvent: vi.fn() }));
vi.mock('@game/lib/franchise', () => ({
  useFranchise: () => ({ selectedFranchise: { id: 'team-gb' }, isLoading: false }),
}));

const link = (type: AgendaItemType, cta: string, to: string) =>
  makeLinkItem({ type, title: `${type} title`, cta, to });

const weekAgenda = makeAgenda([
  link('game', 'Play', `/play/game/${weekSevenGame.id}`),
  link('trades', 'Market', '/play/market?tab=trades'),
  link('renewals', 'Renewals', '/play/renewals'),
  link('roster_cut', 'Roster', '/play/roster'),
  link('job', 'Job', '/play/job'),
]);

function renderCentral(agenda: Agenda) {
  return render(
    <CareerProvider>
      <CareerHub snapshot={makeHubSnapshot()} />
      <DashboardScreen agenda={agenda} readId={crypto.randomUUID()} />
    </CareerProvider>
  );
}

beforeEach(() => {
  resetNavigation();
  setPathname('/play/dashboard');
});

describe('the agenda on the Central', () => {
  it('sits above the week card', async () => {
    renderCentral(weekAgenda);

    const card = await screen.findByTestId('week-game-card');
    const agenda = screen.getByRole('region', { name: 'This week' });
    expect(agenda.compareDocumentPosition(card) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(screen.getByText('Lambeau Field')).toBeInTheDocument();
  });

  it('links its rows to their screens', async () => {
    renderCentral(weekAgenda);

    const agenda = await screen.findByRole('region', { name: 'This week' });
    const hrefs = within(agenda)
      .getAllByRole('link')
      .map((row) => row.getAttribute('href'));
    expect(hrefs).toEqual([
      `/play/game/${weekSevenGame.id}`,
      '/play/market?tab=trades',
      '/play/renewals',
      '/play/roster',
      '/play/job',
    ]);
  });

  it('links the draft row to the draft', async () => {
    renderCentral(makeAgenda([link('draft', 'Draft', '/play/draft')]));

    const agenda = await screen.findByRole('region', { name: 'This week' });
    expect(within(agenda).getByRole('link', { name: 'Draft' })).toHaveAttribute(
      'href',
      '/play/draft'
    );
  });
});
