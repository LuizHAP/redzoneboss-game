import { buildTeamRoster } from '../../instantGame/buildTeamRoster';
import { skillGroupsOf } from '../skillGroupsOf';
import type { BackgroundGameWorker } from '../types';
import type { WeekRosters } from './types';

// Who plays where in a game, from rosters already read.
export function assignRosters(worker: BackgroundGameWorker, rosters: WeekRosters): void {
  const homePlayers = rosters.activeByTeam.get(worker.homeTeamId) ?? [];
  const awayPlayers = rosters.activeByTeam.get(worker.awayTeamId) ?? [];

  const home = skillGroupsOf(homePlayers);
  const away = skillGroupsOf(awayPlayers);

  // Create player name map and OVR map
  const allPlayers = [...homePlayers, ...awayPlayers];
  if (!worker.playerNames) worker.playerNames = new Map();
  if (!worker.playerOVRs) worker.playerOVRs = new Map();
  for (const player of allPlayers) {
    worker.playerNames.set(player.id, `${player.firstName} ${player.lastName}`);
    worker.playerOVRs.set(player.id, player.overallRating);
  }

  // Assign to worker (only if not undefined)
  if (home.qb !== undefined) worker.homeQB = home.qb;
  if (away.qb !== undefined) worker.awayQB = away.qb;
  worker.homeRBs = home.rbs;
  worker.awayRBs = away.rbs;
  worker.homeWRs = home.wrs;
  worker.awayWRs = away.wrs;
  worker.drawInjuries = rosters.careerId !== null;

  const homeTeam = rosters.teams.get(worker.homeTeamId);
  const awayTeam = rosters.teams.get(worker.awayTeamId);
  if (homeTeam === undefined || awayTeam === undefined) {
    throw new Error(
      `Team not found: ${homeTeam === undefined ? worker.homeTeamId : worker.awayTeamId}`
    );
  }
  worker.sharedHomeRoster = buildTeamRoster(homeTeam, homePlayers);
  worker.sharedAwayRoster = buildTeamRoster(awayTeam, awayPlayers);
  // The play-by-play names the teams by these, and reads "Home" and "Away" without them.
  worker.homeTeamAbbreviation = homeTeam.abbreviation;
  worker.awayTeamAbbreviation = awayTeam.abbreviation;
}
