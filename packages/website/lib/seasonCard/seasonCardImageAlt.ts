import type { SeasonCardFacts } from '@endzone/shared/types/seasonCard';
import { seasonCardText } from '@endzone/shared/utils/seasonCardText';

export function seasonCardImageAlt(facts: SeasonCardFacts): string {
  return `Card da temporada ${facts.year} de ${facts.username}: ${seasonCardText(facts).result.text}`;
}
