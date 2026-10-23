import * as React from 'react';

import { ReplayShadowFilter } from '../replayShadowFilter/replayShadowFilter';
import { ReplayTrail } from '../replayTrail/replayTrail';

import { useElementSize } from '@game/hooks/useElementSize/useElementSize';
import { replayColorsOf } from '@game/lib/gamePlay/replayColors';
import { REPLAY_FALLBACK_SIZE, replayScaleOf } from '@game/lib/gamePlay/replayFieldSize';
import { replaySceneOf } from '@game/lib/gamePlay/replayScene';
import type { FieldHighlight, TeamInfo } from '@game/lib/gamePlay/types';

export interface ReplayGhostProps {
  highlight: FieldHighlight;
  homeTeam: TeamInfo | null;
  awayTeam: TeamInfo | null;
  opacity: number;
}

/** An earlier play's whole trail, faded under the play the field is replaying. */
export function ReplayGhost({ highlight, homeTeam, awayTeam, opacity }: ReplayGhostProps) {
  const [ref, size] = useElementSize<HTMLDivElement>(REPLAY_FALLBACK_SIZE);
  const scene = React.useMemo(() => replaySceneOf(highlight), [highlight]);
  const filterId = `replay-ghost-${React.useId().replace(/[^\w-]/g, '')}`;
  const { colorOf, fieldColorOf } = replayColorsOf(homeTeam, awayTeam);

  return (
    <div
      ref={ref}
      data-testid="replay-ghost"
      className="pointer-events-none absolute inset-0 z-20 transition-opacity duration-500"
      style={{ opacity }}
    >
      <svg
        aria-hidden="true"
        width={size.width}
        height={size.height}
        viewBox={`0 0 ${size.width} ${size.height}`}
        className="absolute inset-0 overflow-visible"
      >
        <ReplayShadowFilter id={filterId} size={size} />
        <ReplayTrail
          scene={scene}
          time={scene.stop}
          size={size}
          scale={replayScaleOf(size)}
          colorOf={colorOf}
          fieldColorOf={fieldColorOf}
          filterId={filterId}
        />
      </svg>
    </div>
  );
}
