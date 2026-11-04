/**
 * NFL Run Play Logic - Extracted from old monolith
 * NFL-realistic run play execution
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
 * Execute NFL-realistic run play
 */
export function executeNFLRunPlay(
  worker: BackgroundGameWorker & {
    homeQB?: string;
    awayQB?: string;
    homeRBs?: string[];
    awayRBs?: string[];
    playerNames?: Map<string, string>;
  },
  playerOVRs?: Map<string, number>
): PlayResult {
  const roll = Math.random();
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

  const rbs = isHome
    ? worker.homeRBs?.map((id) => ({ id, ovr: playerOVRs?.get(id) ?? 70 }))
    : worker.awayRBs?.map((id) => ({ id, ovr: playerOVRs?.get(id) ?? 70 }));

  const selectedRB = rbs && rbs.length > 0 ? selectPlayerByOVR(rbs) : undefined;
  const rbName = selectedRB != null ? worker.playerNames?.get(selectedRB) : null;
  const qbName = qb != null ? worker.playerNames?.get(qb) : null;

  if (roll < 0.015) {
    // Fumble: 1.5%
    result = 'fumble';
    receiverId = selectedRB;
    description = `${defenseAbbr} team recovers fumble!${rbName != null ? ` (Fumble by ${rbName})` : ''}`;
  } else if (roll < 0.095) {
    // Tackle for loss: 8%
    yards = -(Math.floor(Math.random() * 3) + 1);
    result = 'run';
    playerId = selectedRB ?? qb ?? undefined;
    receiverId = selectedRB;
    description =
      rbName != null
        ? `${rbName} tackled for ${Math.abs(yards)} yard loss.`
        : `${teamAbbr} runner tackled for ${Math.abs(yards)} yard loss.`;
  } else if (roll < 0.955) {
    // Normal run: 86% - 2-8 yards (avg ~5)
    yards = Math.floor(Math.random() * 7) + 2;
    if (isInRedZone) {
      yards = Math.max(1, Math.floor(yards * 0.85));
    }
    result = 'run';
    playerId = selectedRB ?? qb ?? undefined;
    receiverId = selectedRB;
    description =
      rbName != null
        ? `${qbName != null ? `${qbName} to ${rbName}` : rbName} runs for ${yards} yards.`
        : `${teamAbbr} runs for ${yards} yards.`;

    if (worker.yardLine + yards >= 100 && rbs && rbs.length > 0) {
      yards = 100 - worker.yardLine;
      result = 'touchdown';
      points = SCORING.TOUCHDOWN;
      const tdRB = selectPlayerByOVR(rbs);
      const tdRBName = tdRB != null ? worker.playerNames?.get(tdRB) : null;
      playerId = tdRB ?? qb ?? undefined;
      receiverId = tdRB;
      description =
        tdRBName != null
          ? `${qbName != null ? `${qbName} to ${tdRBName}` : tdRBName} ${yards} yard TOUCHDOWN!`
          : `${teamAbbr} breaks through for a ${yards} yard TOUCHDOWN!`;
    } else if (worker.yardLine + yards >= 100 && qb != null) {
      yards = 100 - worker.yardLine;
      result = 'touchdown';
      points = SCORING.TOUCHDOWN;
      playerId = qb;
      description =
        qbName != null
          ? `${qbName} scrambles for a ${yards} yard TOUCHDOWN!`
          : `${teamAbbr} quarterback scrambles for a ${yards} yard TOUCHDOWN!`;
    }
  } else {
    // Breakaway: 4.5% - 10-25 yards (avg ~17.5)
    yards = Math.floor(Math.random() * 16) + 10;
    if (isInRedZone) {
      yards = Math.max(1, Math.floor(yards * 0.75));
    }
    result = 'run';
    const breakawayRB = rbs && rbs.length > 0 ? selectPlayerByOVR(rbs) : undefined;
    const breakawayRBName = breakawayRB != null ? worker.playerNames?.get(breakawayRB) : null;
    playerId = breakawayRB ?? qb ?? undefined;
    receiverId = breakawayRB;
    description =
      breakawayRB != null
        ? `${qbName != null ? `${qbName} to ${breakawayRBName}` : breakawayRBName} breaks free for ${yards} yards!`
        : `${teamAbbr} breaks free for a ${yards} yard run!`;

    if (worker.yardLine + yards >= 100 && rbs && rbs.length > 0) {
      yards = 100 - worker.yardLine;
      result = 'touchdown';
      points = SCORING.TOUCHDOWN;
      const tdRB = selectPlayerByOVR(rbs);
      const tdRBName = tdRB != null ? worker.playerNames?.get(tdRB) : null;
      playerId = tdRB ?? qb ?? undefined;
      receiverId = tdRB;
      description =
        tdRBName != null
          ? `${qbName != null ? `${qbName} to ${tdRBName}` : tdRBName} ${yards} yard TOUCHDOWN!`
          : `${teamAbbr} breaks through for a ${yards} yard TOUCHDOWN!`;
    } else if (worker.yardLine + yards >= 100 && qb != null) {
      yards = 100 - worker.yardLine;
      result = 'touchdown';
      points = SCORING.TOUCHDOWN;
      playerId = qb;
      description =
        qbName != null
          ? `${qbName} scrambles for a ${yards} yard TOUCHDOWN!`
          : `${teamAbbr} quarterback scrambles for a ${yards} yard TOUCHDOWN!`;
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
