import { render, screen, within } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import { AgendaCard } from './agendaCard';

import { makeAgenda, makeLinkItem, makePressItem } from '@game/__tests__/mocks/agenda';
import type { Agenda } from '@game/server/data/hub/agenda/types';

import type { AgendaItemType } from '@/lib/analytics/eventProperties';

vi.mock('@/lib/analytics/trackEvent', () => ({ trackEvent: vi.fn() }));
vi.mock('@game/server/actions/answerPress', () => ({ answerPress: vi.fn() }));

const gameItem = makeLinkItem({
  type: 'game',
  title: 'Week 7 game',
  reason: 'Saints, 1:00 PM',
  tone: 'urgent',
  cta: 'Play',
  to: '/play/game/game-7',
  feature: null,
});
const jobItem = makeLinkItem({
  type: 'job',
  title: 'Job: Under pressure',
  reason: 'Owner +2, fans -1, locker room 0 since the last game',
  cta: 'Job',
  to: '/play/job',
  feature: 'central.job',
});
const threeItems = makeAgenda([gameItem, makePressItem(), jobItem]);

function renderCard(agenda: Agenda) {
  return render(<AgendaCard agenda={agenda} week={7} readId={crypto.randomUUID()} />);
}

const rows = () => within(screen.getByRole('list')).getAllByRole('listitem');

describe('the agenda card with items', () => {
  it('lists one row per item in the given order, with title, reason and action', () => {
    renderCard(threeItems);

    expect(screen.getByRole('region', { name: 'This week' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'This week' })).toBeInTheDocument();
    const [game, press, job] = rows();
    expect(rows()).toHaveLength(3);
    expect(game).toHaveTextContent(/^Week 7 game · Saints, 1:00 PMPlay →$/);
    expect(press).toHaveTextContent(
      /^Press conference · Expires when your next game is playedAnswer →/
    );
    expect(job).toHaveTextContent(
      /^Job: Under pressure · Owner \+2, fans -1, locker room 0 since the last gameJob →$/
    );
    expect(screen.getByRole('link', { name: 'Play' })).toHaveAttribute('href', '/play/game/game-7');
    expect(screen.getByRole('button', { name: 'Answer' })).toBeInTheDocument();
  });

  it('counts the pending items in its pill', () => {
    renderCard(threeItems);

    expect(screen.getByText('3 pending')).toBeInTheDocument();
  });

  it('marks urgent items red and normal ones amber', () => {
    renderCard(threeItems);

    const dots = rows().map((row) => row.querySelector('[aria-hidden="true"]'));
    expect(dots[0]).toHaveClass('bg-red-600');
    expect(dots[1]).toHaveClass('bg-red-600');
    expect(dots[2]).toHaveClass('bg-[#b45309]', 'dark:bg-[#fbbf24]');
  });

  it('gives a row 52 px and puts title and reason on two cut lines on a phone, one from sm', () => {
    renderCard(makeAgenda([gameItem]));

    const [row] = rows();
    expect(row).toHaveClass('min-h-[52px]');
    expect(row!.className).not.toMatch(/sm:min-h-/);
    const title = within(row!).getByText('Week 7 game');
    const reason = within(row!).getByText('Saints, 1:00 PM');
    expect(title).toHaveClass('block', 'truncate', 'sm:inline');
    expect(reason).toHaveClass('block', 'truncate', 'sm:inline');
    expect(title.parentElement).toHaveClass('min-w-0', 'sm:truncate');
  });
});

describe('the agenda card with nothing pending', () => {
  it('says so in one line in its place, with no list and no link', () => {
    renderCard(makeAgenda([]));

    expect(screen.getByRole('heading', { name: 'This week' })).toBeInTheDocument();
    expect(screen.getByText('All clear')).toBeInTheDocument();
    expect(screen.getByText('Nothing pending. Advance the week.')).toBeInTheDocument();
    expect(screen.queryByRole('list')).not.toBeInTheDocument();
    expect(screen.queryByRole('link')).not.toBeInTheDocument();
  });
});

describe('the agenda card with a type it has never seen', () => {
  it('shows its title, reason and link like any other', () => {
    const tag = makeLinkItem({
      type: 'franchise_tag' as AgendaItemType,
      title: 'Franchise tag deadline',
      reason: 'Tag a player before week 2',
      cta: 'Roster',
      to: '/play/roster',
      feature: null,
    });

    renderCard(makeAgenda([tag]));

    const [row] = rows();
    expect(row).toHaveTextContent('Franchise tag deadline · Tag a player before week 2');
    expect(within(row!).getByRole('link', { name: 'Roster' })).toHaveAttribute(
      'href',
      '/play/roster'
    );
    expect(screen.getByText('1 pending')).toBeInTheDocument();
  });
});
