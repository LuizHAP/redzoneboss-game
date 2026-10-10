import type { GameOutcome } from '@game/lib/career/resultLabel';

export interface OutcomeChipProps {
  outcome: GameOutcome;
  size?: 'sm' | 'lg';
}
