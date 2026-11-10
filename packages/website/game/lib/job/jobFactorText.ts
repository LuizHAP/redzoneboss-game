import type { JobFactor, JobFactorCode } from '@endzone/shared/types/job';

import { METER_LABELS } from './jobLabels';

const GAME_REASONS: Record<
  Exclude<JobFactorCode, 'ahead_of_goal' | 'behind_goal' | 'streak'>,
  (opponent: string) => string
> = {
  home_win: (opponent) => `won at home against ${opponent}`,
  road_win: (opponent) => `won at ${opponent}`,
  upset_win: (opponent) => `upset win over ${opponent}, a team ranked above yours`,
  big_win: (opponent) => `big win over ${opponent}`,
  close_win: (opponent) => `close win over ${opponent}`,
  home_loss: (opponent) => `lost at home to ${opponent}`,
  road_loss: (opponent) => `lost at ${opponent}`,
  upset_loss: (opponent) => `lost to ${opponent}, a team ranked below yours`,
  blowout_loss: (opponent) => `blown out by ${opponent}`,
};

function reason(factor: JobFactor): string {
  switch (factor.code) {
    case 'ahead_of_goal':
      return 'ahead of what the goal asked';
    case 'behind_goal':
      return 'behind what the goal asked';
    case 'streak':
      return factor.delta >= 0 ? 'on a winning run' : 'on a losing run';
    default:
      return GAME_REASONS[factor.code](factor.opponent ?? 'the opponent');
  }
}

export function jobFactorText(factor: JobFactor): string {
  return `${METER_LABELS[factor.meter]}: ${reason(factor)}`;
}
