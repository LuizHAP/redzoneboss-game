import type { Play, NewPlayerStats, Player } from '@endzone/database/schema/schema';

/**
 * Helper functions for live game stats calculations
 *
 * Extracted from LiveGameStatsService to keep the service under 150 lines.
 * These functions handle the detailed stat tracking logic for different play types.
 */

/**
 * Play types that count as a pass attempt by the QB (primary player).
 */
export function isPassPlayType(playType: string): boolean {
  return playType === 'pass' || playType === 'screen' || playType === 'play_action';
}

/**
 * Play types that count as a carry by the primary player.
 */
/**
 * A fumble the offense lost on a pass play is a strip-sack when it targeted no receiver, and
 * otherwise a catch knocked loose, which still counts as the completion.
 */
export function isStripSackPlay(play: Pick<Play, 'playType' | 'result' | 'secondaryPlayerId'>) {
  return (
    isPassPlayType(play.playType) && play.result === 'fumble' && play.secondaryPlayerId == null
  );
}

function isCompletion(play: Pick<Play, 'playType' | 'result' | 'secondaryPlayerId'>): boolean {
  const result = play.result ?? '';
  if (result === 'fumble') return isPassPlayType(play.playType) && !isStripSackPlay(play);
  return result === 'complete' || result === 'first_down' || result === 'touchdown';
}

export function isRunPlayType(playType: string): boolean {
  return playType === 'run' || playType === 'draw' || playType === 'qb_sneak';
}

/**
 * Both engines label a made field goal differently:
 * instant sim uses 'field_goal_good', live/background workers use 'field_goal'.
 */
export function isMadeFieldGoalResult(result: string): boolean {
  return result === 'field_goal_good' || result === 'field_goal';
}

/** The team's best active kicker and punter: the ones its roster starts */
export function startingSpecialists(teamPlayers: Player[]): string[] {
  return ['K', 'P'].flatMap((position) => {
    const best = teamPlayers
      .filter((p) => p.position === position && p.status === 'active')
      .sort((a, b) => b.overallRating - a.overallRating)[0];
    return best ? [best.id] : [];
  });
}

/**
 * Get a player by position from a team
 */
export function getPlayerByPosition(
  teamId: string,
  position: string,
  homeTeamId: string,
  homePlayers: Player[],
  awayPlayers: Player[]
): string | null {
  const teamPlayers = teamId === homeTeamId ? homePlayers : awayPlayers;
  const player = teamPlayers.find((p) => p.position === position);
  return player?.id ?? null;
}

/**
 * Get ALL players at a position, sorted by OVR
 */
export function getPlayersByPosition(
  teamId: string,
  position: string,
  homeTeamId: string,
  homePlayers: Player[],
  awayPlayers: Player[]
): Array<{ id: string; ovr: number }> {
  const teamPlayers = teamId === homeTeamId ? homePlayers : awayPlayers;
  return teamPlayers
    .filter((p) => p.position === position)
    .map((p) => ({ id: p.id, ovr: p.overallRating || 70 }))
    .sort((a, b) => b.ovr - a.ovr);
}

/**
 * Select a WR based on weighted random selection (higher OVR = higher chance)
 */
export function selectReceiverByWeight(teamWRs: Array<{ id: string; ovr: number }>): string | null {
  if (teamWRs.length === 0) {
    return null;
  }

  const totalOVR = teamWRs.reduce((sum, wr) => sum + wr.ovr, 0);
  let random = Math.random() * totalOVR;

  for (const wr of teamWRs) {
    random -= wr.ovr;
    if (random <= 0) {
      return wr.id;
    }
  }

  return teamWRs[0]?.id ?? null;
}

/**
 * Auto-assign player ID for a play based on play type and team
 */
export interface PlayerAssignments {
  homeQB: string | null;
  homeRB1: string | null;
  homeWRs: Array<{ id: string; ovr: number }>;
  homeK: string | null;
  awayQB: string | null;
  awayRB1: string | null;
  awayWRs: Array<{ id: string; ovr: number }>;
  awayK: string | null;
}

export function autoAssignPlayer(
  play: Play,
  homeTeamId: string,
  _awayTeamId: string,
  assignments: PlayerAssignments
): { primaryPlayer: string | null; secondaryPlayer: string | null } {
  let playerId = play.playerId as string | null;
  let secondaryPlayerId = play.secondaryPlayerId as string | null;

  if (playerId == null && play.teamId) {
    const isHome = play.teamId === homeTeamId;
    const teamWRs = isHome ? assignments.homeWRs : assignments.awayWRs;

    if (play.playType === 'field_goal' || play.playType === 'extra_point') {
      playerId = isHome ? assignments.homeK : assignments.awayK;
    } else if (isPassPlayType(play.playType)) {
      playerId = isHome ? assignments.homeQB : assignments.awayQB;

      // Auto-assign receiver if missing
      if (secondaryPlayerId == null) {
        secondaryPlayerId = selectReceiverByWeight(teamWRs);
      }
    } else if (play.playType === 'qb_sneak') {
      playerId = isHome ? assignments.homeQB : assignments.awayQB;
    } else if (isRunPlayType(play.playType)) {
      playerId = isHome ? assignments.homeRB1 : assignments.awayRB1;
    }
  }

  return { primaryPlayer: playerId, secondaryPlayer: secondaryPlayerId };
}

/**
 * Initialize empty stats for a player (seasonId added later)
 */
export function initializePlayerStats(playerId: string): Omit<NewPlayerStats, 'seasonId'> {
  return {
    playerId,
    gamesPlayed: 1,
    attempts: 0,
    completions: 0,
    passingYards: 0,
    passingTouchdowns: 0,
    interceptions: 0,
    carries: 0,
    rushingYards: 0,
    rushingTouchdowns: 0,
    targets: 0,
    receptions: 0,
    receivingYards: 0,
    receivingTouchdowns: 0,
    tackles: 0,
    sacks: 0,
    forcedFumbles: 0,
    defensiveInterceptions: 0,
    fieldGoalsAttempted: 0,
    fieldGoalsMade: 0,
    extraPointsAttempted: 0,
    extraPointsMade: 0,
    punts: 0,
    puntYards: 0,
  };
}

/**
 * Update stats for a player based on play result
 */
export function updatePlayerStatsFromPlay(
  statsMap: Map<string, Omit<NewPlayerStats, 'seasonId'>>,
  playerId: string,
  play: Play
): void {
  if (!statsMap.has(playerId)) {
    statsMap.set(playerId, initializePlayerStats(playerId));
  }

  const stats = statsMap.get(playerId)!;
  const yardsGained = play.yardsGained || 0;
  const result = play.result || '';

  // Field goals
  if (play.playType === 'field_goal') {
    stats.fieldGoalsAttempted = (stats.fieldGoalsAttempted ?? 0) + 1;
    if (isMadeFieldGoalResult(result)) {
      stats.fieldGoalsMade = (stats.fieldGoalsMade ?? 0) + 1;
    }
  }

  // Extra points
  if (play.playType === 'extra_point') {
    stats.extraPointsAttempted = (stats.extraPointsAttempted ?? 0) + 1;
    if (result === 'extra_point_good') {
      stats.extraPointsMade = (stats.extraPointsMade ?? 0) + 1;
    }
  }

  // A punt's yards are the net the kicking team gave up, as the instant engine counts them
  if (play.playType === 'punt') {
    stats.punts = (stats.punts ?? 0) + 1;
    stats.puntYards = (stats.puntYards ?? 0) + Math.abs(yardsGained);
  }

  // Passing plays (pass, screen, play_action). A sack is recorded against the
  // QB as the primary player but is NOT a pass attempt.
  if (isPassPlayType(play.playType) && result !== 'sack' && !isStripSackPlay(play)) {
    stats.attempts = (stats.attempts ?? 0) + 1;
    if (isCompletion(play)) {
      stats.completions = (stats.completions ?? 0) + 1;
      stats.passingYards = (stats.passingYards ?? 0) + yardsGained;
    }
    if (result === 'touchdown') {
      stats.passingTouchdowns = (stats.passingTouchdowns ?? 0) + 1;
    }
    if (result === 'interception') {
      stats.interceptions = (stats.interceptions ?? 0) + 1;
    }
  }

  // Rushing plays (run, draw, qb_sneak)
  if (isRunPlayType(play.playType)) {
    stats.carries = (stats.carries ?? 0) + 1;
    stats.rushingYards = (stats.rushingYards ?? 0) + yardsGained;
    if (result === 'touchdown') {
      stats.rushingTouchdowns = (stats.rushingTouchdowns ?? 0) + 1;
    }
  }

  // NOTE: defensive stats (sacks, tackles, forced fumbles, defensive INTs) are
  // intentionally NOT derived here. The primary player of an offensive play is
  // the QB/carrier — crediting them with defensive stats double-counted every
  // sack and interception against the wrong player. Defensive attribution
  // goes to the play's defender instead (updateDefenderStatsFromPlay).
}

/**
 * Update receiving stats for a target player
 */
export function updateReceiverStatsFromPlay(
  statsMap: Map<string, Omit<NewPlayerStats, 'seasonId'>>,
  receiverId: string,
  play: Play
): void {
  if (!statsMap.has(receiverId)) {
    statsMap.set(receiverId, initializePlayerStats(receiverId));
  }

  const stats = statsMap.get(receiverId)!;
  const yardsGained = play.yardsGained || 0;
  const result = play.result || '';

  stats.targets = (stats.targets ?? 0) + 1;
  if (isCompletion(play)) {
    stats.receptions = (stats.receptions ?? 0) + 1;
    stats.receivingYards = (stats.receivingYards ?? 0) + yardsGained;
  }
  if (result === 'touchdown') {
    stats.receivingTouchdowns = (stats.receivingTouchdowns ?? 0) + 1;
  }
}
