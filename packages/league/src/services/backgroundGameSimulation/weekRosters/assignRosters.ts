import { buildTeamRoster } from '../../instantGame/buildTeamRoster';
import type { BackgroundGameWorker } from '../types';
import type { WeekRosters } from './types';

// Who plays where in a game, from rosters already read.
export function assignRosters(worker: BackgroundGameWorker, rosters: WeekRosters): void {
  const homePlayers = rosters.activeByTeam.get(worker.homeTeamId) ?? [];
  const awayPlayers = rosters.activeByTeam.get(worker.awayTeamId) ?? [];

  // Filter by position and create name map
  const homeQBs = homePlayers.filter((p) => p.position === 'QB');
  const homeRBs = homePlayers.filter((p) => p.position === 'RB' || p.position === 'FB');
  const homeWRs = homePlayers.filter((p) => p.position === 'WR' || p.position === 'TE');

  const awayQBs = awayPlayers.filter((p) => p.position === 'QB');
  const awayRBs = awayPlayers.filter((p) => p.position === 'RB' || p.position === 'FB');
  const awayWRs = awayPlayers.filter((p) => p.position === 'WR' || p.position === 'TE');

  // Select best QB by overall rating
  const homeQB =
    homeQBs.length > 0
      ? homeQBs.reduce((best, p) => (p.overallRating > (best?.overallRating || 0) ? p : best))
      : null;
  const awayQB =
    awayQBs.length > 0
      ? awayQBs.reduce((best, p) => (p.overallRating > (best?.overallRating || 0) ? p : best))
      : null;

  // Get top 5 RBs and WRs by overall rating
  const topHomeRBs = homeRBs
    .sort((a, b) => b.overallRating - a.overallRating)
    .slice(0, 5)
    .map((p) => p.id);
  const topHomeWRs = homeWRs
    .sort((a, b) => b.overallRating - a.overallRating)
    .slice(0, 5)
    .map((p) => p.id);
  const topAwayRBs = awayRBs
    .sort((a, b) => b.overallRating - a.overallRating)
    .slice(0, 5)
    .map((p) => p.id);
  const topAwayWRs = awayWRs
    .sort((a, b) => b.overallRating - a.overallRating)
    .slice(0, 5)
    .map((p) => p.id);

  // Create player name map and OVR map
  const allPlayers = [...homePlayers, ...awayPlayers];
  if (!worker.playerNames) worker.playerNames = new Map();
  if (!worker.playerOVRs) worker.playerOVRs = new Map();
  for (const player of allPlayers) {
    worker.playerNames.set(player.id, `${player.firstName} ${player.lastName}`);
    worker.playerOVRs.set(player.id, player.overallRating);
  }

  // Assign to worker (only if not undefined)
  if (homeQB !== null) worker.homeQB = homeQB.id;
  if (awayQB !== null) worker.awayQB = awayQB.id;
  worker.homeRBs = topHomeRBs;
  worker.awayRBs = topAwayRBs;
  worker.homeWRs = topHomeWRs;
  worker.awayWRs = topAwayWRs;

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
