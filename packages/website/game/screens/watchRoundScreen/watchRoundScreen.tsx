'use client';

import { ROUND_NAMES } from '@endzone/shared/constants/roundNames';
import { Loader2 } from 'lucide-react';
import { useRouter } from 'next/navigation';
import * as React from 'react';

import { RoundControls } from './components/roundControls/roundControls';
import { RoundEndChoices } from './components/roundEndChoices/roundEndChoices';
import { RoundGameRow } from './components/roundGameRow/roundGameRow';
import { ScoringFeed } from './components/scoringFeed/scoringFeed';
import type { WatchRoundScreenProps } from './types';

import { Button } from '@game/components/ui/button/button';
import { useRoundClock } from '@game/hooks/useRoundClock/useRoundClock';
import { useSimulateRest } from '@game/hooks/useSimulateRest/useSimulateRest';
import { gamePaths } from '@game/navigation/gamePaths';

function Stopped({ message, onRetry }: { message: string; onRetry: () => void }) {
  return (
    <div
      role="alert"
      className="space-y-2 rounded-md border border-destructive/40 bg-destructive/10 p-3 text-sm"
    >
      <p className="font-medium">The round stopped.</p>
      <p className="text-muted-foreground">{message}</p>
      <Button variant="outline" size="sm" onClick={onRetry}>
        Try again
      </Button>
    </div>
  );
}

export function WatchRoundScreen({ week, totalWeeks, simulateRest }: WatchRoundScreenProps) {
  const router = useRouter();
  const clock = useRoundClock({ week });
  const toCentral = React.useCallback(() => router.push(gamePaths.dashboard), [router]);
  const rest = useSimulateRest({ totalWeeks, onFinished: toCentral });
  const { round, closed } = clock;

  React.useEffect(() => {
    if (closed?.kind === 'seasonComplete') router.replace(gamePaths.dashboard);
  }, [closed, router]);

  if (closed?.kind === 'refused') {
    return (
      <main className="page-content space-y-3 py-10 text-center">
        <p className="text-muted-foreground">{closed.message}</p>
        <Button onClick={toCentral}>Back to the Central</Button>
      </main>
    );
  }
  if (round === null) {
    return (
      <main className="page-content flex justify-center py-16">
        <Loader2
          className="h-8 w-8 animate-spin text-muted-foreground"
          aria-label="Opening the round"
        />
      </main>
    );
  }

  // A skip to the end scores in every game at once: only a running round flags who just scored.
  const scoredNow = new Set(round.complete ? [] : clock.justScored);
  // The advance moves the season past this round, so its clock must stop ticking first.
  const simulate = () => {
    clock.setPaused(true);
    void rest.simulateRest(round.week);
  };
  return (
    <div className="page" data-testid="watch-round-page">
      <main className="page-content space-y-4">
        <header>
          <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
            {`Week ${round.week} · Playoffs`}
          </p>
          <h1 className="font-display text-3xl font-bold uppercase">
            {ROUND_NAMES[round.playoffRound]}
          </h1>
        </header>
        {clock.failure !== null && <Stopped message={clock.failure} onRetry={clock.retry} />}
        {rest.failure !== null && (
          <Stopped message={rest.failure} onRetry={() => void rest.retry()} />
        )}
        <RoundControls
          paused={clock.paused}
          onPause={clock.setPaused}
          speed={clock.speed}
          onSpeed={clock.setSpeed}
          onSkip={() => void clock.skipToEnd()}
          onSimulateRest={simulateRest ? simulate : null}
          isSimulating={rest.isSimulating}
          locked={rest.isSimulating || clock.skipping || rest.failure !== null}
          progress={rest.progress}
          complete={round.complete}
        />
        {round.complete && (
          <RoundEndChoices
            playoffRound={round.playoffRound}
            outOfThePlayoffs={simulateRest}
            onWatchNext={() => void clock.watchNextRound()}
            onSimulateRest={simulate}
            onBack={toCentral}
            isSimulating={rest.isSimulating}
            isOpeningNext={clock.openingNext}
            stopped={rest.failure !== null}
            progress={rest.progress}
          />
        )}
        <div className="grid gap-4 lg:grid-cols-[1.6fr_1fr] lg:items-start">
          <section aria-label="Games" className="grid gap-2 md:grid-cols-2">
            {round.games.map((game) => (
              <RoundGameRow
                key={game.id}
                game={game}
                justScored={scoredNow.has(game.id)}
                onOpen={() => clock.setPaused(true)}
              />
            ))}
          </section>
          <ScoringFeed feed={clock.feed} games={round.games} />
        </div>
      </main>
    </div>
  );
}
