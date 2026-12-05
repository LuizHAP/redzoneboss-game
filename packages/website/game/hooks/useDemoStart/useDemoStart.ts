import * as React from 'react';

import { DEMO_INVALID_TEXT } from '@game/lib/demoGame/demoCopy';
import { sendDemoStarted } from '@game/lib/demoGame/demoEvents';
import { beginDemoGame } from '@game/lib/demoGame/demoGames';
import type { DemoTeamsFile, StartedDemo } from '@game/lib/demoGame/types';
import { startDemo } from '@game/server/actions/demo/startDemo';

export type DemoStart =
  | { state: 'starting' }
  | { state: 'refused'; message: string }
  | { state: 'ready'; started: StartedDemo };

/** Starts the visitor's demo once, and registers it before the live game mounts. */
export function useDemoStart(teams: DemoTeamsFile): DemoStart {
  const [start, setStart] = React.useState<DemoStart>({ state: 'starting' });
  // React's development double mount runs the effect twice; a demo counts against the limit.
  const requested = React.useRef(false);
  const mounted = React.useRef(false);
  const endGame = React.useRef<(() => void) | null>(null);

  React.useEffect(() => {
    mounted.current = true;
    if (!requested.current) {
      requested.current = true;
      void startDemo()
        .then((answer) => {
          if (!mounted.current) return;
          if (!answer.ok) {
            setStart({ state: 'refused', message: answer.message ?? DEMO_INVALID_TEXT });
            return;
          }
          endGame.current = beginDemoGame(answer.data, {
            homeTeamId: teams.homeTeam.id,
            awayTeamId: teams.awayTeam.id,
          });
          setStart({ state: 'ready', started: answer.data });
          sendDemoStarted();
        })
        .catch(() => {
          if (mounted.current) setStart({ state: 'refused', message: DEMO_INVALID_TEXT });
        });
    }
    return () => {
      mounted.current = false;
    };
  }, [teams]);

  React.useEffect(() => () => endGame.current?.(), []);

  return start;
}
