import { render } from '@testing-library/react';
import { Activity, StrictMode } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { useAgendaShown } from './useAgendaShown';

import { makeAgenda, makeLinkItem } from '@game/__tests__/mocks/agenda';

const trackEvent = vi.fn();
vi.mock('@/lib/analytics/trackEvent', () => ({
  trackEvent: (...args: unknown[]) => trackEvent(...args),
}));

const agenda = makeAgenda([makeLinkItem()]);
const shownCalls = () => trackEvent.mock.calls.filter(([name]) => name === 'agenda_shown');

function Card({ week, readId }: { week: number; readId: string }) {
  useAgendaShown({ agenda, week, readId });
  return null;
}

function central(mode: 'visible' | 'hidden', readId: string, week = 7) {
  return (
    <Activity mode={mode}>
      <Card week={week} readId={readId} />
    </Activity>
  );
}

beforeEach(() => {
  trackEvent.mockClear();
});

describe('useAgendaShown, the Central kept in a hidden Activity', () => {
  it('sends again when a link brings it back with a new read of the same week', () => {
    const first = crypto.randomUUID();
    const { rerender } = render(central('visible', first));
    rerender(central('hidden', first));

    rerender(central('visible', crypto.randomUUID()));

    expect(shownCalls()).toHaveLength(2);
  });

  it('sends nothing when the back button shows it again with its old read', () => {
    const first = crypto.randomUUID();
    const { rerender } = render(central('visible', first));
    rerender(central('hidden', first));

    rerender(central('visible', first));

    expect(shownCalls()).toHaveLength(1);
  });

  it('sends nothing when it comes back with a same-week read it already saw', () => {
    const refreshed = crypto.randomUUID();
    const { rerender } = render(central('visible', crypto.randomUUID()));
    rerender(central('visible', refreshed));
    rerender(central('hidden', refreshed));

    rerender(central('visible', refreshed));

    expect(shownCalls()).toHaveLength(1);
  });

  it("sends once under StrictMode's double effects", () => {
    render(<StrictMode>{central('visible', crypto.randomUUID())}</StrictMode>);

    expect(shownCalls()).toHaveLength(1);
  });
});
