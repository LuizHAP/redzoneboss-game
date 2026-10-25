import type { BrowserEventProperties } from '@/lib/analytics/eventProperties';

type FourthDownDecision = BrowserEventProperties['fourth_down_decision']['decision'];

const DECISIONS: readonly string[] = [
  'punt',
  'field_goal',
  'go_for_it',
  'auto',
] satisfies FourthDownDecision[];

export function isFourthDownDecision(optionId: string): optionId is FourthDownDecision {
  return DECISIONS.includes(optionId);
}
