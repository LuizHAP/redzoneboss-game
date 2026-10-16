import type { FieldHighlight, Score } from './types';

/** FINAL comes in as the design's does, and the final summary opens 1.6 s after it */
export const FINAL_WORD_START_MS = 200;
export const SUMMARY_AFTER_FINAL_MS = FINAL_WORD_START_MS + 1600;

/** The end of the game on the field: FINAL over the score, the team ahead first. */
export function finalHighlightOf(quarter: number, score: Score): FieldHighlight {
  return {
    kind: 'final',
    label: 'FINAL',
    quarter,
    offenseIsHome: true,
    teamIsHome: true,
    score,
  };
}
