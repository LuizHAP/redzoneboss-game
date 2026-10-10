import type { ResultLineProps } from './types';

import { OutcomeChip } from '@game/components/hq/recentResults/components/outcomeChip/outcomeChip';
import { matchupSides } from '@game/lib/career/matchupSides';
import { recordLabel } from '@game/lib/career/recordLabel';
import { gameResult } from '@game/lib/career/resultLabel';

export function ResultLine({ game, teamId, record }: ResultLineProps) {
  const { outcome } = gameResult(game, teamId);
  const { own, opponent } = matchupSides(game, teamId);
  const score = `${own.score}–${opponent.score}`;
  const sentence = {
    W: `${own.team.name} beat the ${opponent.team.name} ${score}`,
    L: `${own.team.name} lost to the ${opponent.team.name} ${score}`,
    T: `${own.team.name} and ${opponent.team.name} tied ${score}`,
  }[outcome];

  return (
    <div className="flex items-center gap-3 rounded-md border bg-muted/40 p-3">
      <OutcomeChip outcome={outcome} size="lg" />
      <div className="min-w-0">
        <p className="font-semibold">{sentence}</p>
        <p className="text-xs text-muted-foreground">{`Record now ${recordLabel(record)}`}</p>
      </div>
    </div>
  );
}
