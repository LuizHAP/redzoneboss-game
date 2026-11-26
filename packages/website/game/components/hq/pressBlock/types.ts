import type { PressView } from '@endzone/shared/types/press';

export interface PressBlockProps {
  press: PressView;
  onAnswered?: (questionId: string) => void;
}
