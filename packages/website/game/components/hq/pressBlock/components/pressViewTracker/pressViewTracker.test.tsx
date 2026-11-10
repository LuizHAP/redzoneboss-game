import { render } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { PressViewTracker } from './pressViewTracker';

const trackEvent = vi.fn();
vi.mock('@/lib/analytics/trackEvent', () => ({
  trackEvent: (...args: unknown[]) => trackEvent(...args),
}));

beforeEach(() => {
  trackEvent.mockClear();
});

describe('the press view tracker', () => {
  it('counts a question once however often it renders, and the next one again', () => {
    const { rerender } = render(<PressViewTracker questionId="a" kind="after_win" />);
    rerender(<PressViewTracker questionId="a" kind="after_win" />);
    rerender(<PressViewTracker questionId="b" kind="after_loss" />);

    expect(trackEvent.mock.calls).toEqual([
      ['press_question_viewed', { kind: 'after_win' }],
      ['press_question_viewed', { kind: 'after_loss' }],
    ]);
  });
});
