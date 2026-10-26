import type { HubGame, HubGameSide } from '@endzone/shared/types/hub';

import { toHubTeamSummary } from './toHubTeamSummary';
import type { HubGameRow, HubTeamRow, TeamRecord } from './types';

const NO_RECORD: TeamRecord = { wins: 0, losses: 0, ties: 0 };

function toSide(
  teamId: string,
  score: number | null,
  isPlayoff: boolean,
  teamsById: Map<string, HubTeamRow>,
  recordsById: Map<string, TeamRecord>
): HubGameSide {
  const team = teamsById.get(teamId);
  if (!team) throw new Error(`Team ${teamId} not found`);
  const { wins, losses, ties, playoffSeed } = recordsById.get(teamId) ?? NO_RECORD;
  return {
    team: toHubTeamSummary(team),
    record: { wins, losses, ties },
    score: score ?? 0,
    seed: isPlayoff ? (playoffSeed ?? null) : null,
  };
}

export function toHubGame(
  game: HubGameRow,
  teamsById: Map<string, HubTeamRow>,
  recordsById: Map<string, TeamRecord>
): HubGame {
  const isPlayoff = game.playoffRound !== null;
  return {
    id: game.id,
    week: game.week,
    status: game.status,
    scheduledDate: game.scheduledDate,
    home: toSide(game.homeTeamId, game.homeScore, isPlayoff, teamsById, recordsById),
    away: toSide(game.awayTeamId, game.awayScore, isPlayoff, teamsById, recordsById),
    playoffRound: game.playoffRound,
  };
}
