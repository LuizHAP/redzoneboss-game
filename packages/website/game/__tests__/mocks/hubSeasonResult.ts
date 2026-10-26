import type { HubGame, HubSeasonResult } from '@endzone/shared/types/hub';
import type { PlayoffRound } from '@endzone/shared/types/season';

import { hubTeams, makeHubGame } from './hubSnapshot';

function playoffGame(
  week: number,
  round: PlayoffRound,
  home: string,
  away: string,
  score: [number, number]
): HubGame {
  return { ...makeHubGame(week, home, away, 'completed', score), playoffRound: round };
}

/** Green Bay's 2026: the 2 seed, through to a Super Bowl win at Kansas City... or out early. */
export function makeSeasonResult(won = true): HubSeasonResult {
  const superBowl = won
    ? playoffGame(21, 'super_bowl', 'DET', 'GB', [24, 27])
    : playoffGame(21, 'super_bowl', 'DET', 'SF', [30, 21]);
  return {
    year: 2026,
    champion: won ? hubTeams.GB! : hubTeams.DET!,
    superBowl,
    teamFinish: won ? 'champion' : 'divisional',
    teamSeed: 2,
    teamRun: won
      ? [
          playoffGame(18, 'wild_card', 'GB', 'SEA', [31, 17]),
          playoffGame(19, 'divisional', 'GB', 'NO', [24, 20]),
          playoffGame(20, 'conference', 'SF', 'GB', [23, 27]),
          superBowl,
        ]
      : [
          playoffGame(18, 'wild_card', 'GB', 'SEA', [31, 17]),
          playoffGame(19, 'divisional', 'GB', 'NO', [20, 24]),
        ],
    conferenceChampions: [hubTeams.DET!, won ? hubTeams.GB! : hubTeams.SF!],
    divisionWinners: [
      { team: hubTeams.DET!, conference: 'AFC', division: 'West' },
      { team: hubTeams.GB!, conference: 'NFC', division: 'North' },
    ],
    nextYear: 2027,
  };
}
