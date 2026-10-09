import type { GameOutcome } from '@/lib/career/resultLabel';

export interface OutcomeChipProps {
  outcome: GameOutcome;
  size?: 'sm' | 'lg';
}
