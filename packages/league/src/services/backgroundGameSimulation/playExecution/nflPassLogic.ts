/**
 * NFL Pass Play Logic - Extracted from old monolith
 * NFL-realistic pass play execution
 */

import { SCORING } from '@endzone/shared/constants/scoring.constants';

import type { PlayResult, BackgroundGameWorker } from '../types';

interface PlayerWithOVR {
  id: string;
  ovr: number;
}

function selectPlayerByOVR(players: PlayerWithOVR[]): string | undefined {
  if (players.length === 0) return undefined;
  const first = players[0];
  if (players.length === 1) return first?.id;

  const totalOVR = players.reduce((sum, p) => sum + p.ovr, 0);
  let random = Math.random() * totalOVR;

  for (const player of players) {
    random -= player.ovr;
    if (random <= 0) return player.id;
  }

  return players[0]?.id;
}

/**
 * Execute NFL-realistic pass play
 */
export function executeNFLPassPlay(
  worker: BackgroundGameWorker & {
    homeQB?: string;
    awayQB?: string;
    homeWRs?: string[];
    awayWRs?: string[];
    playerNames?: Map<string, string>;
  },
  playerOVRs?: Map<string, number>
): PlayResult {
  const passRoll = Math.random();
  let yards = 0;
  let result = '';
  let points = 0;
  let playerId: string | undefined;
  let receiverId: string | undefined;
  let description = '';

  const teamAbbr =
    worker.possession === 'home'
      ? (worker.homeTeamAbbreviation ?? 'Home')
      : (worker.awayTeamAbbreviation ?? 'Away');
  const defenseAbbr =
    worker.possession === 'home'
      ? (worker.awayTeamAbbreviation ?? 'Away')
      : (worker.homeTeamAbbreviation ?? 'Home');
  const isHome = worker.possession === 'home';
  const qb = isHome ? worker.homeQB : worker.awayQB;
  const isInRedZone = worker.yardLine >= 80;

  const wrs = isHome
    ? worker.homeWRs?.map((id) => ({ id, ovr: playerOVRs?.get(id) ?? 70 }))
    : worker.awayWRs?.map((id) => ({ id, ovr: playerOVRs?.get(id) ?? 70 }));

  const qbName = qb != null ? worker.playerNames?.get(qb) : null;
  const targetWR = wrs && wrs.length > 0 ? selectPlayerByOVR(wrs) : undefined;
  const targetWRName = targetWR != null ? worker.playerNames?.get(targetWR) : null;

  if (passRoll < 0.025) {
    // Interception: 2.5%
    result = 'interception';
    receiverId = targetWR;
    description =
      targetWRName != null
        ? `${qbName != null ? `${qbName} to ${targetWRName}` : `${teamAbbr} pass`} INTERCEPTED!`
        : `${defenseAbbr} intercepts the pass!`;
  } else if (passRoll < 0.385) {
    // Incomplete: 36%
    yards = 0;
    result = 'incomplete';
    receiverId = targetWR;
    description =
      targetWRName != null
        ? `${qbName != null ? qbName : teamAbbr} to ${targetWRName} - incomplete.`
        : `${teamAbbr} pass is incomplete.`;
  } else if (passRoll < 0.415) {
    // Sack: 3%
    yards = -(Math.floor(Math.random() * 6) + 2);
    result = 'sack';
    playerId = qb ?? undefined;
    receiverId = targetWR;
    description =
      qbName != null
        ? `${qbName} SACKED for ${Math.abs(yards)} yards!`
        : `${teamAbbr} quarterback sacked for ${Math.abs(yards)} yards!`;
  } else if (passRoll < 0.875) {
    // Short complete: 46% - 4-13 yards (avg ~8.5)
    yards = Math.floor(Math.random() * 10) + 4;
    if (isInRedZone) {
      yards = Math.max(1, Math.floor(yards * 0.9));
    }
    result = 'complete';
    playerId = qb ?? undefined;
    receiverId = targetWR;
    description =
      targetWRName != null
        ? `${qbName != null ? `${qbName} to ${targetWRName}` : `${teamAbbr} pass`} complete for ${yards} yards.`
        : `${teamAbbr} pass complete for ${yards} yards.`;

    if (worker.yardLine + yards >= 100 && wrs && wrs.length > 0) {
      yards = 100 - worker.yardLine;
      result = 'touchdown';
      points = SCORING.TOUCHDOWN;
      const tdWR = selectPlayerByOVR(wrs);
      const tdWRName = tdWR != null ? worker.playerNames?.get(tdWR) : null;
      playerId = tdWR ?? qb ?? undefined;
      receiverId = tdWR;
      description =
        tdWRName != null
          ? `${qbName != null ? qbName : teamAbbr} to ${tdWRName} ${yards} yard TOUCHDOWN!`
          : `${teamAbbr} finds receiver in the endzone for a ${yards} yard TOUCHDOWN!`;
    }
  } else if (passRoll < 0.97) {
    // Medium complete: 9.5% - 14-26 yards (avg ~20)
    yards = Math.floor(Math.random() * 13) + 14;
    if (isInRedZone) {
      yards = Math.max(1, Math.floor(yards * 0.8));
    }
    result = 'complete';
    playerId = qb ?? undefined;
    receiverId = targetWR;
    description =
      targetWRName != null
        ? `${qbName != null ? `${qbName} to ${targetWRName}` : `${teamAbbr} pass`} connects for ${yards} yards.`
        : `${teamAbbr} connects for ${yards} yards.`;

    if (worker.yardLine + yards >= 100 && wrs && wrs.length > 0) {
      yards = 100 - worker.yardLine;
      result = 'touchdown';
      points = SCORING.TOUCHDOWN;
      const tdWR = selectPlayerByOVR(wrs);
      const tdWRName = tdWR != null ? worker.playerNames?.get(tdWR) : null;
      playerId = tdWR ?? qb ?? undefined;
      receiverId = tdWR;
      description =
        tdWRName != null
          ? `${qbName != null ? qbName : teamAbbr} to ${tdWRName} ${yards} yard TOUCHDOWN!`
          : `${teamAbbr} finds receiver in the endzone for a ${yards} yard TOUCHDOWN!`;
    }
  } else {
    // Long complete: 3% - 29-45 yards (avg ~37)
    yards = Math.floor(Math.random() * 17) + 29;
    if (isInRedZone) {
      yards = Math.max(1, Math.floor(yards * 0.7));
    }
    result = 'complete';
    playerId = qb ?? undefined;
    receiverId = targetWR;
    description =
      targetWRName != null
        ? `${qbName != null ? `${qbName} to ${targetWRName}` : `${teamAbbr} pass`} deep for ${yards} yards!`
        : `${teamAbbr} connects deep for ${yards} yards!`;

    if (worker.yardLine + yards >= 100 && wrs && wrs.length > 0) {
      yards = 100 - worker.yardLine;
      result = 'touchdown';
      points = SCORING.TOUCHDOWN;
      const tdWR = selectPlayerByOVR(wrs);
      const tdWRName = tdWR != null ? worker.playerNames?.get(tdWR) : null;
      playerId = tdWR ?? qb ?? undefined;
      receiverId = tdWR;
      description =
        tdWRName != null
          ? `${qbName != null ? qbName : teamAbbr} to ${tdWRName} ${yards} yard TOUCHDOWN!`
          : `${teamAbbr} finds receiver in the endzone for a ${yards} yard TOUCHDOWN!`;
    }
  }

  const timeToAdvance = Math.floor(Math.random() * 20) + 15;

  return {
    yards,
    result,
    points,
    ...(playerId !== undefined ? { playerId } : {}),
    ...(receiverId !== undefined ? { receiverId } : {}),
    description,
    timeElapsed: timeToAdvance,
  };
}
