import { DEFAULT_CALIBRATION } from '@endzone/shared/constants/defaultCalibration';
import type { Calibration } from '@endzone/shared/types/calibration';

type TacticalDecision = 'punt' | 'field_goal' | 'go_for_it';

const isKick = (play: string | undefined): play is 'punt' | 'field_goal' =>
  play === 'punt' || play === 'field_goal';

// A kick asked for where it makes no sense goes to the server's play caller instead of failing,
// so a stale or repeated request never stalls the game
export function clientPlayCall<T extends string>(
  playType: T,
  decision: TacticalDecision | undefined,
  situation: { down: number; yardLine: number },
  fieldGoal: Calibration['FIELD_GOAL'] = DEFAULT_CALIBRATION.FIELD_GOAL
): { playType: T | 'auto' | 'punt' | 'field_goal'; decision: TacticalDecision | undefined } {
  if (situation.down !== 4) {
    return isKick(playType) || isKick(decision)
      ? { playType: 'auto', decision: undefined }
      : { playType, decision: undefined };
  }

  const fieldGoalDistance = 100 - situation.yardLine + 17;
  const asksFieldGoal = playType === 'field_goal' || decision === 'field_goal';
  if (asksFieldGoal && fieldGoalDistance > fieldGoal.MAX_ATTEMPT_DISTANCE) {
    return { playType: 'auto', decision: undefined };
  }

  return { playType: isKick(decision) ? decision : playType, decision };
}
