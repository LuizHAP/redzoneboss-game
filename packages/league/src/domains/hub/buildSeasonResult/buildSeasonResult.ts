import type { HubDivisionWinner, HubSeasonResult } from '@endzone/shared/types/hub';

import type { SeasonResultInput } from './types';
import { toHubTeamSummary } from '../toHubGame/toHubTeamSummary';

const CONFERENCE_ORDER = { AFC: 0, NFC: 1 } as const;
const DIVISION_ORDER = { East: 0, North: 1, South: 2, West: 3 } as const;

// A completed season's honors and the player's playoff run, or null when no champion is recorded.
export function buildSeasonResult(input: SeasonResultInput): HubSeasonResult | null {
  const teamOf = (id: string) => input.teamsById.get(id);
  const champion = input.teamStats.find((row) => row.playoffFinish === 'champion');
  const championTeam = champion && teamOf(champion.teamId);
  const superBowl = input.games.find((game) => game.playoffRound === 'super_bowl');
  if (!championTeam || !superBowl) return null;

  const own = input.teamStats.find((row) => row.teamId === input.teamId);
  const conferenceChampions = input.teamStats
    .filter((row) => row.playoffFinish === 'champion' || row.playoffFinish === 'super_bowl')
    .flatMap((row) => teamOf(row.teamId) ?? [])
    .sort((a, b) => CONFERENCE_ORDER[a.conference] - CONFERENCE_ORDER[b.conference]);
  const divisionWinners: HubDivisionWinner[] = input.teamStats
    .filter((row) => row.divisionRank === 1)
    .flatMap((row) => teamOf(row.teamId) ?? [])
    .sort(
      (a, b) =>
        CONFERENCE_ORDER[a.conference] - CONFERENCE_ORDER[b.conference] ||
        DIVISION_ORDER[a.division] - DIVISION_ORDER[b.division]
    )
    .map((team) => ({
      team: toHubTeamSummary(team),
      conference: team.conference,
      division: team.division,
    }));

  return {
    year: input.year,
    champion: toHubTeamSummary(championTeam),
    superBowl,
    teamFinish: own?.playoffFinish ?? 'missed',
    teamSeed: own?.playoffSeed ?? null,
    teamRun: input.games
      .filter(
        (game) =>
          game.playoffRound !== null &&
          (game.home.team.id === input.teamId || game.away.team.id === input.teamId)
      )
      .sort((a, b) => a.week - b.week),
    conferenceChampions: conferenceChampions.map(toHubTeamSummary),
    divisionWinners,
    nextYear: input.year + 1,
  };
}
