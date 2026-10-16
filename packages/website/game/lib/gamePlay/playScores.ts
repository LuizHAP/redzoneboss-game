import type { LiveFollowUpPlay, LivePlay, Score } from './types';

/** The score after the snap and after each follow-up, from the server's score after them all. */
export function scoresAfterEach(
  play: LivePlay,
  followUps: LiveFollowUpPlay[],
  after: { homeScore: number; awayScore: number }
): Score[] {
  const plays = [play, ...followUps];
  const score: Score = { home: after.homeScore, away: after.awayScore };
  for (const { points, scoringTeam } of plays) {
    if (scoringTeam !== undefined) score[scoringTeam] -= points;
  }
  return plays.map(({ points, scoringTeam }) => {
    if (scoringTeam !== undefined) score[scoringTeam] += points;
    return { ...score };
  });
}
