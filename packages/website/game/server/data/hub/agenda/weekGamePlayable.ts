import type { HubSnapshot } from '@endzone/shared/types/hub';

export function weekGamePlayable(source: Pick<HubSnapshot, 'weekCard' | 'draft'>): boolean {
  const { weekCard, draft } = source;
  if (weekCard === null || weekCard.game === null) return false;
  if (weekCard.state !== 'gameDay' && weekCard.state !== 'inProgress') return false;
  return draft === null || draft.state === 'complete';
}
