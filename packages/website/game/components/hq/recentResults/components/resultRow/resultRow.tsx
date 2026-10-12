import type { ResultRowProps } from './types';
import { OutcomeChip } from '../outcomeChip/outcomeChip';

import { TeamMark } from '@game/components/team/teamMark/teamMark';
import { matchupSides } from '@game/lib/career/matchupSides';
import { gameResult } from '@game/lib/career/resultLabel';
import { teamFullName } from '@game/lib/teamNames/teamNames';

export function ResultRow({ game, teamId }: ResultRowProps) {
  const { outcome } = gameResult(game, teamId);
  const { own, opponent, isHome } = matchupSides(game, teamId);

  return (
    <li className="flex items-center gap-3 border-b px-4 py-2.5 text-sm last:border-b-0">
      <OutcomeChip outcome={outcome} />
      <span className="w-10 text-xs uppercase text-muted-foreground">{`Wk ${game.week}`}</span>
      <span className="w-4 text-xs text-muted-foreground">{isHome ? 'vs' : '@'}</span>
      <TeamMark team={opponent.team} size="xs" />
      <span className="min-w-0 flex-1 truncate font-semibold">{teamFullName(opponent.team)}</span>
      <span className="font-display font-bold tabular-nums">{`${own.score}–${opponent.score}`}</span>
    </li>
  );
}
