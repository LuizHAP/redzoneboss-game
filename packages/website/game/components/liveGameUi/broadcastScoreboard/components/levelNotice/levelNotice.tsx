import type { LevelNotice as Notice } from '@game/hooks/useLevelNotice/useLevelNotice';
import { LEVEL_LABELS } from '@game/lib/aggressiveness/levelLabels';
import type { TeamInfo } from '@game/lib/gamePlay/types';

interface LevelNoticeProps {
  notice: Notice;
  homeTeam: TeamInfo;
  awayTeam: TeamInfo;
}

export function LevelNotice({ notice, homeTeam, awayTeam }: LevelNoticeProps) {
  const text = notice.changes
    .map(({ team, level, fixed }) => {
      const abbreviation = (team === 'home' ? homeTeam : awayTeam).abbreviation;
      return `${abbreviation} passou para ${LEVEL_LABELS[level]} (${fixed ? 'nível fixo' : 'modo Automático'})`;
    })
    .join('. ');
  return (
    <div
      role="status"
      data-testid="level-notice"
      className="rounded-lg border border-broadcast-line bg-broadcast-raised px-3 py-2 text-center text-sm font-semibold text-broadcast-ink"
    >
      {text}
    </div>
  );
}
