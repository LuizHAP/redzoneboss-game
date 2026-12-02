import { act, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { DeadlineCountdown } from './deadlineCountdown';

const NOW = new Date('2026-12-01T12:00:00Z');

beforeEach(() => {
  vi.useFakeTimers();
  vi.setSystemTime(NOW);
});
afterEach(() => vi.useRealTimers());

const at = (minutes: number) => new Date(NOW.getTime() + minutes * 60_000).toISOString();

describe('the deadline countdown', () => {
  it.each([
    [192, 'Fecha em 3 h 12 min'],
    [45, 'Fecha em 45 min'],
  ])('reads %s minutes left as "%s"', (minutes, text) => {
    render(<DeadlineCountdown deadlineAt={at(minutes)} closing={false} />);

    expect(screen.getByText(text)).toBeVisible();
  });

  it('says it is closing when overdue or told so', () => {
    const { rerender } = render(<DeadlineCountdown deadlineAt={at(-5)} closing={false} />);
    expect(screen.getByText('Fechando a semana…')).toBeVisible();

    rerender(<DeadlineCountdown deadlineAt={at(60)} closing />);
    expect(screen.getByText('Fechando a semana…')).toBeVisible();
  });

  it('ticks with the clock and makes no request', () => {
    const fetchSpy = vi.spyOn(globalThis, 'fetch');
    render(<DeadlineCountdown deadlineAt={at(10)} closing={false} />);
    expect(screen.getByText('Fecha em 10 min')).toBeVisible();

    act(() => {
      vi.advanceTimersByTime(4 * 60_000);
    });

    expect(screen.getByText('Fecha em 6 min')).toBeVisible();
    expect(fetchSpy).not.toHaveBeenCalled();
  });

  it('renders nothing without a deadline', () => {
    const { container } = render(<DeadlineCountdown deadlineAt={null} closing={false} />);

    expect(container).toBeEmptyDOMElement();
  });
});
