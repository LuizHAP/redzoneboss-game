'use client';

import * as React from 'react';

import { DemoBanner } from './components/demoBanner/demoBanner';
import { DemoInvite } from './components/demoInvite/demoInvite';
import { DemoNotice } from './components/demoNotice/demoNotice';
import type { DemoScreenProps } from './types';

import { LiveGameBroadcast } from '@game/components/liveGameUi/liveGameBroadcast';
import { useDemoStart } from '@game/hooks/useDemoStart/useDemoStart';
import type { GameInitialization } from '@game/lib/gamePlay/types';
import { gamePaths } from '@game/navigation/gamePaths';

import { enterDemoMode } from '@/lib/analytics/demoMode';

const OPENING: GameInitialization = {
  weekGames: [],
  currentWeek: 1,
  finishedGame: null,
  liveGame: null,
};

export function DemoScreen({ teams }: DemoScreenProps) {
  // A refresh hands new objects; the broadcast keeps the ones it opened with.
  const [page] = React.useState(teams);
  const start = useDemoStart(page);

  React.useEffect(() => enterDemoMode(), []);

  if (start.state === 'starting') {
    return (
      <main className="page-content flex justify-center px-4 py-16">
        <p className="text-muted-foreground">Preparando a demo...</p>
      </main>
    );
  }
  if (start.state === 'refused') return <DemoNotice message={start.message} />;

  return (
    <>
      <DemoBanner />
      <LiveGameBroadcast
        gameId={start.started.gameId}
        homeTeam={page.homeTeam}
        awayTeam={page.awayTeam}
        stadium={page.stadium}
        userTeamId={page.homeTeam.id}
        initialization={OPENING}
        guidedGame="done"
        backUrl={gamePaths.site}
        demo={{
          finalActions: (score) => <DemoInvite gameId={start.started.gameId} score={score} />,
        }}
      />
    </>
  );
}
