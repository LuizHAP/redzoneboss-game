import type { LevelNotice as Notice } from '@game/hooks/useLevelNotice/useLevelNotice';
import { LEVEL_LABELS } from '@game/lib/aggressiveness/levelLabels';
import type { TeamInfo } from '@game/lib/gamePlay/types';

interface LevelNoticeProps {
  notice: Notice;
  team: TeamInfo;
}

export function LevelNotice({ notice, team }: LevelNoticeProps) {
  const mode = notice.fixed ? 'nível fixo' : 'modo Automático';
  return (
    <div
      role="status"
      data-testid="level-notice"
      className="rounded-lg border border-broadcast-line bg-broadcast-raised px-3 py-2 text-center text-sm font-semibold text-broadcast-ink"
    >
      {team.abbreviation} passou para {LEVEL_LABELS[notice.level]} ({mode})
    </div>
  );
}
