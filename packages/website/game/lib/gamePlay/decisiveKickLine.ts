import type { PathSegment } from '@endzone/shared/types/playPath';

import { fieldGoalYards } from './fieldGoalScene';
import type { TeamSide, WordPart } from './replayTypes';
import { scoreParts } from './scoreParts';
import type { FieldHighlight, Score } from './types';

/**
 * The line under a decisive kick's word, the team the kick went for first: "GAME-WINNING 47-YD FG ·
 * ATL 20–17 CHI · 0:00" over a good one, "47-YD ATTEMPT WIDE RIGHT · CHI 17–17 ATL" under a miss.
 */
export function decisiveKickLine(
  highlight: FieldHighlight,
  kick: PathSegment,
  score: Score
): WordPart[] {
  const kicker: TeamSide = highlight.offenseIsHome ? 'home' : 'away';
  const other: TeamSide = highlight.offenseIsHome ? 'away' : 'home';
  const yards = fieldGoalYards(kick);

  if (highlight.kind === 'missed_field_goal') {
    const wide =
      kick.side === 'left' || kick.side === 'right' ? ` WIDE ${kick.side.toUpperCase()}` : '';
    return [`${yards}-YD ATTEMPT${wide} · `, ...scoreParts(score, other)];
  }
  const endedGameAt = highlight.decisive?.endedGameAt;
  const lead =
    score[kicker] === score[other]
      ? 'GAME-TYING'
      : endedGameAt !== undefined
        ? 'GAME-WINNING'
        : 'GO-AHEAD';
  return [
    `${lead} ${yards}-YD FG · `,
    ...scoreParts(score, kicker),
    ...(endedGameAt !== undefined ? [` · ${endedGameAt}`] : []),
  ];
}
