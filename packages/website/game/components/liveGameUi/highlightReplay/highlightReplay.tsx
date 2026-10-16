import { ReplayStage } from './components/replayStage/replayStage';
import type { HighlightReplayProps } from './types';

/** The field's replay of the highlight the sequence is on, started over for each one. */
export function HighlightReplay({ sequence, homeTeam, awayTeam }: HighlightReplayProps) {
  const { highlight, replayKey, resting } = sequence;
  if (!highlight) return null;

  return (
    <ReplayStage
      key={replayKey}
      highlight={highlight}
      homeTeam={homeTeam}
      awayTeam={awayTeam}
      resting={resting}
    />
  );
}
