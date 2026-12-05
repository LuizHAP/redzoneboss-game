import { afterEach, describe, expect, it } from 'vitest';

import { enterDemoMode, isSilencedByDemo } from './demoMode';

const LIVE_SCREEN_EVENTS = [
  'live_paused',
  'live_speed_changed',
  'live_play_replayed',
  'live_coach_decides_toggled',
  'fourth_down_decision',
  'feature_used',
  'session_ended',
];
const DEMO_EVENTS = ['$pageview', 'demo_started', 'demo_finished', 'demo_signup_clicked'];

let leave: (() => void) | null = null;

afterEach(() => {
  leave?.();
  leave = null;
});

describe('demo mode', () => {
  it('silences the live screen events and the end of a session', () => {
    leave = enterDemoMode();

    for (const event of LIVE_SCREEN_EVENTS) expect(isSilencedByDemo(event)).toBe(true);
  });

  it('silences any other event too, so a later one of the live screen stays quiet', () => {
    leave = enterDemoMode();

    expect(isSilencedByDemo('a_future_live_event')).toBe(true);
  });

  it('lets the page view and the three demo events through', () => {
    leave = enterDemoMode();

    for (const event of DEMO_EVENTS) expect(isSilencedByDemo(event)).toBe(false);
  });

  it('silences nothing before it is entered or after it is left', () => {
    for (const event of LIVE_SCREEN_EVENTS) expect(isSilencedByDemo(event)).toBe(false);

    enterDemoMode()();

    for (const event of LIVE_SCREEN_EVENTS) expect(isSilencedByDemo(event)).toBe(false);
  });
});
