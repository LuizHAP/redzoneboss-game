import 'server-only';

import type { Game } from '@endzone/database/schema/games';

import { captureServerEvent } from '@game/server/analytics/captureServerEvent';
import type { VerifiedPlayer } from '@game/server/session/types';

import type { ServerEventProperties } from '@/lib/analytics/eventProperties';

type FinishedBy = ServerEventProperties['game_finished']['finished_by'];

export function sendGameFinished(
  player: VerifiedPlayer,
  game: Game,
  score: { homeScore: number; awayScore: number },
  finishedBy: FinishedBy
): void {
  const home = game.homeTeamId === player.teamId;
  const pointsFor = home ? score.homeScore : score.awayScore;
  const pointsAgainst = home ? score.awayScore : score.homeScore;
  captureServerEvent(player, 'game_finished', {
    game_id: game.id,
    week: game.week,
    result: pointsFor > pointsAgainst ? 'win' : pointsFor < pointsAgainst ? 'loss' : 'tie',
    points_for: pointsFor,
    points_against: pointsAgainst,
    finished_by: finishedBy,
    playoff_round: game.playoffRound,
  });
}
