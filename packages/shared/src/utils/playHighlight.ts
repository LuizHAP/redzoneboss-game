export type HighlightKind =
  | 'return_touchdown'
  | 'touchdown'
  | 'safety'
  | 'two_point'
  | 'interception'
  | 'fumble'
  | 'turnover_on_downs'
  | 'field_goal'
  | 'missed_field_goal'
  | 'big_play'
  | 'fourth_down'
  | 'clutch'
  | 'sack';

export interface PlayHighlight {
  kind: HighlightKind;
  label: string;
}

/** A play as the highlight rule sees it, before or after the snap as each field says. */
export interface HighlightCandidate {
  playType: string;
  yardsGained: number;
  /** Down, distance and clock before the snap; seconds left in the quarter */
  down: number;
  distance: number;
  quarter: number;
  secondsLeft: number;
  /** The offense's lead before the play, negative when behind */
  offenseLead: number;
  touchdown: 'offense' | 'defense' | null;
  safety: boolean;
  turnover: 'interception' | 'fumble' | 'strip_sack' | 'downs' | null;
  sack: boolean;
  firstDown: boolean;
  fieldGoal: { made: boolean; distance: number } | null;
  twoPointGood: boolean;
}

const RETURN_TOUCHDOWN_LABELS: Record<string, string> = {
  kickoff: 'KICK RETURN TD',
  punt: 'PUNT RETURN TD',
};

const TURNOVER_LABELS = {
  interception: 'INTERCEPTION',
  fumble: 'FUMBLE',
  strip_sack: 'STRIP SACK',
} as const;

const BIG_PLAY_YARDS = 20;

function returnTouchdownLabel({ playType, turnover }: HighlightCandidate): string {
  if (turnover === 'interception') return 'PICK SIX';
  if (turnover === 'fumble' || turnover === 'strip_sack') return 'FUMBLE RETURN TD';
  return RETURN_TOUCHDOWN_LABELS[playType] ?? 'RETURN TD';
}

// The last two minutes of the game with the score within one possession
function isCrunchTime({ quarter, secondsLeft, offenseLead }: HighlightCandidate): boolean {
  return quarter >= 4 && secondsLeft <= 120 && Math.abs(offenseLead) <= 8;
}

/**
 * What makes a play worth replaying on the field: scores and takeaways first, then long
 * gains and kicks, then the plays that swing a late game or a passing down. Routine plays,
 * extra points and kickoffs that are not run back for a score are not highlights.
 */
export function highlightOf(play: HighlightCandidate): PlayHighlight | null {
  if (play.touchdown === 'defense') {
    return { kind: 'return_touchdown', label: returnTouchdownLabel(play) };
  }
  if (play.touchdown === 'offense') {
    const long = play.yardsGained >= BIG_PLAY_YARDS ? `${play.yardsGained}-YARD ` : '';
    return { kind: 'touchdown', label: `${long}TOUCHDOWN` };
  }
  if (play.safety) return { kind: 'safety', label: 'SAFETY' };
  if (play.twoPointGood) return { kind: 'two_point', label: '2-PT CONVERSION' };
  if (play.turnover === 'downs') return { kind: 'turnover_on_downs', label: 'TURNOVER ON DOWNS' };
  if (play.turnover !== null) {
    const kind = play.turnover === 'interception' ? 'interception' : 'fumble';
    return { kind, label: TURNOVER_LABELS[play.turnover] };
  }
  if (play.fieldGoal?.made === true) {
    return { kind: 'field_goal', label: `${play.fieldGoal.distance}-YARD FIELD GOAL` };
  }
  if (play.fieldGoal?.made === false) {
    return { kind: 'missed_field_goal', label: `MISSED ${play.fieldGoal.distance}-YARD FG` };
  }
  if (play.yardsGained >= BIG_PLAY_YARDS && play.playType !== 'punt') {
    return { kind: 'big_play', label: `+${play.yardsGained} YARDS` };
  }
  if (play.down === 4 && play.firstDown) {
    return { kind: 'fourth_down', label: '4TH DOWN CONVERSION' };
  }
  if (play.firstDown && play.offenseLead <= 0 && isCrunchTime(play)) {
    return { kind: 'clutch', label: 'CLUTCH 1ST DOWN' };
  }
  if (play.sack && play.down >= 3) {
    return { kind: 'sack', label: `SACK ON ${play.down === 3 ? '3RD' : '4TH'} DOWN` };
  }
  return null;
}
