import { ReplayGhost } from './components/replayGhost/replayGhost';
import { ReplayStage } from './components/replayStage/replayStage';
import type { HighlightReplayProps } from './types';

import { usePlayTrails } from '@game/hooks/usePlayTrails/usePlayTrails';
import { TRAIL_OPACITIES } from '@game/lib/gamePlay/playTrails';

/**
 * The field's replay of the highlight the sequence is on, started over for each one, over the
 * fading trails of the drive's last plays.
 */
export function HighlightReplay({ sequence, homeTeam, awayTeam }: HighlightReplayProps) {
  const { highlight, replayKey, resting } = sequence;
  const trails = usePlayTrails(sequence);
  if (!highlight) return null;

  return (
    <>
      {trails.map((trail, i) => (
        <ReplayGhost
          key={trail.key}
          highlight={trail.highlight}
          homeTeam={homeTeam}
          awayTeam={awayTeam}
          opacity={TRAIL_OPACITIES[i] ?? 0}
        />
      ))}
      <ReplayStage
        key={replayKey}
        highlight={highlight}
        homeTeam={homeTeam}
        awayTeam={awayTeam}
        resting={resting}
      />
    </>
  );
}
