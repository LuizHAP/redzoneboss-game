import { ROUND_NAMES } from '@endzone/shared/constants/roundNames';
import { nextRound } from '@endzone/shared/utils/playoffWeeks';

import type { RoundEndChoicesProps } from './types';

import { Button } from '@game/components/ui/button/button';

export function RoundEndChoices({
  playoffRound,
  outOfThePlayoffs,
  onWatchNext,
  onSimulateRest,
  onBack,
  isSimulating,
  isOpeningNext,
  stopped,
  progress,
}: RoundEndChoicesProps) {
  const next = nextRound(playoffRound);
  // Either one moves the season on, and a stopped simulation may have moved it already: a press
  // would ask for a round already gone.
  const busy = isSimulating || isOpeningNext || stopped;
  return (
    <div className="flex flex-col gap-2 rounded-lg border bg-card p-4 sm:flex-row sm:items-center">
      <p className="font-display text-lg font-bold uppercase sm:mr-auto">
        {`${ROUND_NAMES[playoffRound]} over`}
      </p>
      {outOfThePlayoffs && next !== null && (
        <Button onClick={onWatchNext} disabled={busy}>
          {`Watch the ${ROUND_NAMES[next]}`}
        </Button>
      )}
      {outOfThePlayoffs && (
        <Button variant="secondary" onClick={onSimulateRest} disabled={busy}>
          {isSimulating ? progress : next === null ? 'See the champion' : 'Simulate the rest'}
        </Button>
      )}
      <Button variant="outline" onClick={onBack} disabled={isSimulating}>
        Back to the Central
      </Button>
    </div>
  );
}
