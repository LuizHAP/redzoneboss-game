import type { OpenInjury } from '@endzone/league/repositories/injury/types';

export interface InjuryChipProps {
  injury: Pick<OpenInjury, 'weeksLeft' | 'seasonEnding'>;
}
