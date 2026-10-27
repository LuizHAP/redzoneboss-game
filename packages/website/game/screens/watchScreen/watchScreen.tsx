'use client';

import { ArrowLeft, FastForward, Loader2 } from 'lucide-react';
import { useRouter } from 'next/navigation';
import * as React from 'react';

import type { WatchScreenProps } from './types';

import { LiveGameBroadcast } from '@game/components/liveGameUi/liveGameBroadcast';
import { Button } from '@game/components/ui/button/button';
import { useSimulateRest } from '@game/hooks/useSimulateRest/useSimulateRest';
import { watchGame } from '@game/lib/gamePlay/watchedGames';
import { gamePaths } from '@game/navigation/gamePaths';

export function WatchScreen(props: WatchScreenProps) {
  // A refresh hands new objects; the broadcast keeps the ones it opened with.
  const [page] = React.useState(props);
  const router = useRouter();
  const toRound = React.useCallback(() => router.push(gamePaths.watchRound), [router]);
  const rest = useSimulateRest({
    totalWeeks: page.totalWeeks,
    onFinished: () => router.push(gamePaths.dashboard),
  });

  // The advance moves the season past this game's round, so its broadcast must stop asking for snaps
  // for good: a failed advance leaves the season beyond it too.
  const [leftGame, setLeftGame] = React.useState(false);
  // After a failure the loop goes on from the round it stopped at: the opening week is closed.
  const simulate = () => {
    setLeftGame(true);
    void (rest.failure === null
      ? rest.simulateRest(page.initialization.currentWeek)
      : rest.retry());
  };

  React.useEffect(() => watchGame(page.gameId), [page.gameId]);

  return (
    <div data-testid="watch-game-page">
      <div className="flex flex-wrap items-center gap-2 border-b bg-card px-4 py-2">
        <Button variant="ghost" size="sm" onClick={toRound} disabled={rest.isSimulating}>
          <ArrowLeft className="mr-1 h-4 w-4" aria-hidden="true" />
          Back to the round
        </Button>
        {rest.failure !== null && (
          <p role="alert" className="text-sm text-destructive">
            {rest.failure}
          </p>
        )}
        {page.simulateRest && (
          <Button
            variant="secondary"
            size="sm"
            className="ml-auto"
            disabled={rest.isSimulating}
            onClick={simulate}
          >
            <FastForward className="mr-1 h-4 w-4" aria-hidden="true" />
            {rest.isSimulating ? rest.progress : 'Simulate the rest'}
          </Button>
        )}
      </div>
      {leftGame ? (
        <main className="page-content flex justify-center py-16">
          {rest.isSimulating && (
            <Loader2
              className="h-8 w-8 animate-spin text-muted-foreground"
              aria-label={rest.progress}
            />
          )}
        </main>
      ) : (
        <LiveGameBroadcast
          gameId={page.gameId}
          homeTeam={page.homeTeam}
          awayTeam={page.awayTeam}
          stadium={page.stadium}
          userTeamId={null}
          initialization={page.initialization}
          backUrl={gamePaths.watchRound}
          spectator={{ onLeave: toRound, leaveLabel: 'Back to the round' }}
        />
      )}
    </div>
  );
}
