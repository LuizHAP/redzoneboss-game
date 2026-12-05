import { beforeEach, describe, expect, it, vi } from 'vitest';

import { sendDemoFinished, sendDemoSignupClicked, sendDemoStarted } from './demoEvents';

import { trackEvent } from '@/lib/analytics/trackEvent';

vi.mock('@/lib/analytics/trackEvent', () => ({ trackEvent: vi.fn() }));

describe('the demo events', () => {
  beforeEach(() => {
    vi.mocked(trackEvent).mockClear();
  });

  it('sends demo_started with no properties', () => {
    sendDemoStarted();

    expect(trackEvent).toHaveBeenCalledExactlyOnceWith('demo_started');
  });

  it('sends demo_finished with the score and how the quarter was played to its end', () => {
    sendDemoFinished({ homeScore: 17, awayScore: 10, how: 'simulated' });

    expect(trackEvent).toHaveBeenCalledExactlyOnceWith('demo_finished', {
      home_score: 17,
      away_score: 10,
      how: 'simulated',
    });
  });

  it('sends demo_signup_clicked at once, since the page is about to be left', () => {
    sendDemoSignupClicked();

    expect(trackEvent).toHaveBeenCalledExactlyOnceWith('demo_signup_clicked', undefined, {
      sendInstantly: true,
    });
  });
});
