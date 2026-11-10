import type { JobTrust } from '@endzone/shared/types/job';

export function pressTotalChange(effect: JobTrust): number {
  return effect.owner + effect.fans + effect.lockerRoom;
}
