import type { HubRecapOffReason } from '@endzone/shared/types/hub';

import type { RecapTeamLineProps } from './types';

import { OutcomeChip } from '@game/components/hq/recentResults/components/outcomeChip/outcomeChip';
import { TeamMark } from '@game/components/team/teamMark/teamMark';
import { matchupSides } from '@game/lib/career/matchupSides';
import { gameResult } from '@game/lib/career/resultLabel';
import { teamFullName } from '@game/lib/teamNames/teamNames';

const OFF_LABELS: Record<HubRecapOffReason, string> = {
  bye: 'Bye week',
  firstRoundBye: 'First-round bye',
  eliminated: 'Eliminated',
  outOfPlayoffs: 'Out of the playoffs',
};

export function RecapTeamLine({ recap, teamId }: RecapTeamLineProps) {
  const game = recap.teamGame;
  if (game === null) {
    return (
      <p className="rounded-md border bg-muted/40 p-4 text-center font-display text-2xl font-bold uppercase">
        {OFF_LABELS[recap.offReason ?? 'bye']}
      </p>
    );
  }

  const { outcome } = gameResult(game, teamId);
  const { own, opponent, isHome } = matchupSides(game, teamId);
  return (
    <div className="flex items-center gap-3 rounded-md border bg-muted/40 p-4">
      <OutcomeChip outcome={outcome} size="lg" />
      <span className="w-5 text-sm text-muted-foreground">{isHome ? 'vs' : '@'}</span>
      <TeamMark team={opponent.team} size="sm" />
      <span className="min-w-0 flex-1 truncate font-semibold">
        <span className="sm:hidden">{opponent.team.name}</span>
        <span className="hidden sm:inline">{teamFullName(opponent.team)}</span>
      </span>
      <span className="font-display text-2xl font-bold tabular-nums">{`${own.score}–${opponent.score}`}</span>
    </div>
  );
}
