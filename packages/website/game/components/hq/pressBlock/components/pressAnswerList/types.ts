import type { PressAnswerOption, PressTone } from '@endzone/shared/types/press';

export interface PressAnswerListProps {
  answers: PressAnswerOption[];
  disabled: boolean;
  onAnswer: (tone: PressTone) => void;
}
