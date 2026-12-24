import { act, render } from '@testing-library/react';
import { vi } from 'vitest';

import { demoServer } from './demoServer';
import type { DemoFailure } from './types';

import type { DemoTeamsFile } from '@game/lib/demoGame/types';
import { COIN_FLIP_MS, COIN_RESULT_MS } from '@game/lib/gamePlay/coinToss';
import { DemoScreen } from '@game/screens/demoScreen/demoScreen';

// The test file mocks the four demo actions with ./demoServer, next/navigation and trackEvent
// (vi.mock is hoisted only in the file that calls it); this renders the real screen on them.

const STEP_MS = 25;

export const DEMO_TEAMS: DemoTeamsFile = {
  homeTeam: {
    id: 'team-kc',
    name: 'Kansas City',
    city: 'Kansas City',
    abbreviation: 'KCY',
    primaryColor: '#E31837',
    secondaryColor: '#FFB81C',
  },
  awayTeam: {
    id: 'team-phi',
    name: 'Philadelphia',
    city: 'Philadelphia',
    abbreviation: 'PHL',
    primaryColor: '#004C54',
    secondaryColor: '#A5ACAF',
  },
  stadium: { id: 'stadium-kc', name: 'Heartland Field', city: 'Kansas City' },
};

export async function renderDemoScreen(
  options: Parameters<typeof demoServer>[0] & { refuseStart?: DemoFailure } = {}
) {
  vi.useFakeTimers();
  Element.prototype.scrollIntoView = vi.fn();
  const server = demoServer(options);
  if (options.refuseStart) server.refuseNext('startDemo', options.refuseStart);

  const advance = async (ms: number) => {
    for (let elapsed = 0; elapsed < ms; elapsed += STEP_MS) {
      await act(async () => {
        await vi.advanceTimersByTimeAsync(Math.min(STEP_MS, ms - elapsed));
      });
    }
  };

  const view = render(<DemoScreen teams={DEMO_TEAMS} />);
  const throughCeremony = () => advance(COIN_FLIP_MS + COIN_RESULT_MS + 500);
  return { ...view, server, advance, throughCeremony };
}
