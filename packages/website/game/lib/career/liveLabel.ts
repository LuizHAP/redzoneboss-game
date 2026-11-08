import type { HubLiveClock } from '@endzone/shared/types/hub';

export function liveLabel({ quarter, clock }: HubLiveClock): string {
  return `${quarter === 'OT' ? 'OT' : `Q${quarter}`} ${clock}`;
}
