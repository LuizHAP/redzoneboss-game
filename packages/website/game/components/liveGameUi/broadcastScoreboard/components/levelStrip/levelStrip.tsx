import type { GameLevelsView } from '@endzone/league/services/teamAggressiveness/types';

import { LEVEL_LABELS } from '@game/lib/aggressiveness/levelLabels';
import type { TeamInfo } from '@game/lib/gamePlay/types';

interface LevelStripProps {
  levels: GameLevelsView;
  awayTeam: TeamInfo;
  homeTeam: TeamInfo;
}

export function LevelStrip({ levels, awayTeam, homeTeam }: LevelStripProps) {
  return (
    <div
      data-testid="level-strip"
      className="flex justify-between gap-2 px-1 text-xs font-semibold uppercase tracking-wide text-broadcast-muted min-[560px]:hidden"
    >
      <span>
        {awayTeam.abbreviation} · {LEVEL_LABELS[levels.away.level]}
      </span>
      <span>
        {homeTeam.abbreviation} · {LEVEL_LABELS[levels.home.level]}
      </span>
    </div>
  );
}
