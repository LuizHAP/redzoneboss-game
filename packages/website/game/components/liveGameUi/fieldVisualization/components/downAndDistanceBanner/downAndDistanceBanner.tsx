import { fieldPositionLabel } from '@game/lib/fieldPositionLabel';
import { getOrdinalSuffix } from '@game/lib/gamePlay/getOrdinalSuffix';
import type { TeamInfo } from '@game/lib/gamePlay/types';

export interface DownAndDistanceBannerProps {
  offense: TeamInfo | null;
  down: number;
  distance: number;
  /** The offense's own yard line */
  lineOfScrimmage: number;
}

/** Who has the ball, the down and distance and where the ball is, under the field. */
export function DownAndDistanceBanner({
  offense,
  down,
  distance,
  lineOfScrimmage,
}: DownAndDistanceBannerProps) {
  return (
    <div
      data-testid="down-and-distance"
      className="mt-2 flex items-center justify-between rounded-lg border border-white/10 bg-black/80 px-4 py-2"
    >
      <div className="flex items-center gap-4">
        <div className="flex items-center gap-2">
          <div
            className="h-3 w-3 rounded-full"
            style={{ backgroundColor: offense?.primaryColor ?? '#1a1a2e' }}
          />
          <span className="text-sm font-medium text-white">{offense?.abbreviation}</span>
        </div>
        <div className="text-sm font-bold text-white sm:text-base">
          <span className="text-primary">{down}</span>
          <span className="text-muted-foreground">{getOrdinalSuffix(down)}</span>
          <span className="mx-1">&</span>
          <span className="text-accent">{distance}</span>
        </div>
      </div>
      <div className="text-sm text-white">
        <span className="text-muted-foreground">Ball at </span>
        <span className="font-bold">{fieldPositionLabel(lineOfScrimmage)}</span>
        <span className="ml-1 text-xs text-muted-foreground">
          ({Math.round(100 - lineOfScrimmage)} yards to end zone)
        </span>
      </div>
    </div>
  );
}
