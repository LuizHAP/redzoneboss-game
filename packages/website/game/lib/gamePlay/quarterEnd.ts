import type { PlayAftermath } from './decisiveKick';
import type { FieldHighlight, LivePlay, Score } from './types';

const QUARTER_ENDS: Record<number, string> = { 1: 'END OF Q1', 2: 'HALFTIME', 3: 'END OF Q3' };

/** The end of the play's quarter, when the clock ran out on it, ahead of the next quarter's plays. */
export function withQuarterEnd(
  highlights: FieldHighlight[],
  play: LivePlay,
  after: PlayAftermath,
  score: Score | undefined
): FieldHighlight[] {
  const label = QUARTER_ENDS[play.quarter];
  if (after.quarter <= play.quarter || label === undefined) return highlights;
  const offenseIsHome = play.offense === 'home';
  const end: FieldHighlight = {
    kind: 'end_of_quarter',
    label,
    quarter: play.quarter,
    offenseIsHome,
    teamIsHome: offenseIsHome,
    ...(score ? { score } : {}),
  };
  const next = highlights.findIndex(({ quarter }) => quarter > play.quarter);
  return next < 0
    ? [...highlights, end]
    : [...highlights.slice(0, next), end, ...highlights.slice(next)];
}
