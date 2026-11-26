import type { PressDecisionRow } from '@game/lib/career/decisionRows/types';

export interface PressDecisionRowProps {
  row: PressDecisionRow;
  answered: boolean;
  onAnswered: (questionId: string) => void;
}
