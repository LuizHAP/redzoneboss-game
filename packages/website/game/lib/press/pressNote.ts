import type { PressAnswered } from '@endzone/shared/types/press';

const NEXT_QUESTION = 'The next question comes after your next game.';

export function pressNote({ repeats, factor }: Pick<PressAnswered, 'repeats' | 'factor'>): string {
  if (repeats === 0) return NEXT_QUESTION;
  return `You used this tone in your last answers, so its effect was cut to ${Math.round(factor * 100)}%. ${NEXT_QUESTION}`;
}
