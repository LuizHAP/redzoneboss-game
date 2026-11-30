import { render } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { IdeasViewTracker } from './ideasViewTracker';

import { trackEvent } from '@/lib/analytics/trackEvent';

vi.mock('@/lib/analytics/trackEvent', () => ({ trackEvent: vi.fn() }));

beforeEach(() => vi.clearAllMocks());

describe('IdeasViewTracker', () => {
  it('sends ideas_viewed once however often it renders', () => {
    const { rerender } = render(<IdeasViewTracker ideaCount={6} votedCount={2} />);
    rerender(<IdeasViewTracker ideaCount={6} votedCount={2} />);
    rerender(<IdeasViewTracker ideaCount={7} votedCount={3} />);

    expect(trackEvent).toHaveBeenCalledTimes(1);
    expect(trackEvent).toHaveBeenCalledWith('ideas_viewed', { idea_count: 6, voted_count: 2 });
  });
});
