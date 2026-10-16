import type { ReplayLayerProps } from '../../types';

import { fieldFraction } from '@game/lib/gamePlay/fieldScale';
import { clamp01 } from '@game/lib/gamePlay/replayTimeline';

/** The end zones a replay lights up, each fading from its full strength to what it keeps. */
export function EndZoneLights({ scene, time, size }: ReplayLayerProps) {
  const width = fieldFraction(0) * size.width;
  return (
    <>
      {scene.lights
        .filter(({ start }) => time >= start)
        .map((light, i) => {
          const right = (light.endZone === 'attacked') === scene.attacksRight;
          const fading = clamp01(1 - (time - light.start) / light.fade);
          return (
            <rect
              key={`light-${i}`}
              data-testid="end-zone-light"
              x={right ? size.width - width : 0}
              y={0}
              width={width}
              height={size.height}
              fill={light.color}
              opacity={light.opacity * (light.rest + (1 - light.rest) * fading)}
            />
          );
        })}
    </>
  );
}
