import type { TeamSide, WordPart } from './replayTypes';
import type { Score } from './types';

/** A score as the big words write it, "ATL 21–17 CHI", the team ahead first or `first` on a tie. */
export function scoreParts(score: Score, first: TeamSide, dash = '–'): WordPart[] {
  const ahead: TeamSide =
    score.home === score.away ? first : score.home > score.away ? 'home' : 'away';
  const behind: TeamSide = ahead === 'home' ? 'away' : 'home';
  return [{ team: ahead }, ` ${score[ahead]}${dash}${score[behind]} `, { team: behind }];
}
