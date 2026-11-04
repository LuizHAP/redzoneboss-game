/**
 * NFL Screen / Draw / Play-Action / QB Sneak Logic — separate file to keep nflPassLogic and
 * nflRunLogic under the 150-line style limit.
 */

import { SCORING } from '@endzone/shared/constants/scoring.constants';

import type { BackgroundGameWorker, PlayResult } from '../types';

interface PlayerWithOVR {
  id: string;
  ovr: number;
}

function selectPlayerByOVR(players: PlayerWithOVR[]): string | undefined {
  if (players.length === 0) return undefined;
  if (players.length === 1) return players[0]?.id;
  const total = players.reduce((s, p) => s + p.ovr, 0);
  let r = Math.random() * total;
  for (const p of players) {
    r -= p.ovr;
    if (r <= 0) return p.id;
  }
  return players[0]?.id;
}

const pid = (v?: string) => (v !== undefined ? { playerId: v } : {});
const rid = (v?: string) => (v !== undefined ? { receiverId: v } : {});

export function executeNFLScreenPass(
  worker: BackgroundGameWorker & {
    homeQB?: string;
    awayQB?: string;
    homeWRs?: string[];
    awayWRs?: string[];
    homeRBs?: string[];
    awayRBs?: string[];
    playerNames?: Map<string, string>;
  },
  playerOVRs?: Map<string, number>
): PlayResult {
  const isHome = worker.possession === 'home';
  const team = isHome
    ? (worker.homeTeamAbbreviation ?? 'Home')
    : (worker.awayTeamAbbreviation ?? 'Away');
  const def = isHome
    ? (worker.awayTeamAbbreviation ?? 'Away')
    : (worker.homeTeamAbbreviation ?? 'Home');
  const qb = isHome ? worker.homeQB : worker.awayQB;
  const qbN = qb != null ? worker.playerNames?.get(qb) : null;
  const wrs =
    (isHome ? worker.homeWRs : worker.awayWRs)?.map((id) => ({
      id,
      ovr: playerOVRs?.get(id) ?? 70,
    })) ?? [];
  const rbs =
    (isHome ? worker.homeRBs : worker.awayRBs)?.map((id) => ({
      id,
      ovr: playerOVRs?.get(id) ?? 70,
    })) ?? [];
  const wr = selectPlayerByOVR(wrs);
  const wrN = wr != null ? worker.playerNames?.get(wr) : null;
  const rb = selectPlayerByOVR(rbs);
  const rbN = rb != null ? worker.playerNames?.get(rb) : null;
  const roll = Math.random();
  const t = Math.floor(Math.random() * 20) + 15;
  if (roll < 0.02)
    return {
      yards: 0,
      result: 'interception',
      points: 0,
      ...pid(qb),
      description: `${def} intercepts the screen pass!`,
      timeElapsed: t,
    };
  if (roll < 0.32)
    return {
      yards: 0,
      result: 'incomplete',
      points: 0,
      ...pid(qb),
      ...rid(wr),
      description: wrN != null ? `Screen pass to ${wrN} - incomplete.` : 'Screen pass incomplete.',
      timeElapsed: t,
    };
  if (roll < 0.34) {
    const sy = -(Math.floor(Math.random() * 4) + 2);
    return {
      yards: sy,
      result: 'sack',
      points: 0,
      ...pid(qb),
      description:
        qbN != null ? `${qbN} SACKED for ${Math.abs(sy)} yards!` : `${team} quarterback sacked!`,
      timeElapsed: t,
    };
  }
  let yards = Math.floor(Math.random() * 8) + 2;
  const recv = wr ?? rb;
  const recvN = wrN ?? rbN;
  if (worker.yardLine + yards >= 100) {
    yards = 100 - worker.yardLine;
    return {
      yards,
      result: 'touchdown',
      points: SCORING.TOUCHDOWN,
      ...pid(qb),
      ...rid(recv),
      description:
        recvN != null
          ? `Screen pass to ${recvN} ${yards} yard TOUCHDOWN!`
          : `${team} screen TOUCHDOWN!`,
      timeElapsed: t,
    };
  }
  return {
    yards,
    result: 'complete',
    points: 0,
    ...pid(qb),
    ...rid(recv),
    description:
      recvN != null
        ? `Screen pass to ${recvN} for ${yards} yards.`
        : `${team} screen pass complete for ${yards} yards.`,
    timeElapsed: t,
  };
}

export function executeNFLDrawPlay(
  worker: BackgroundGameWorker & {
    homeQB?: string;
    awayQB?: string;
    homeRBs?: string[];
    awayRBs?: string[];
    playerNames?: Map<string, string>;
  },
  playerOVRs?: Map<string, number>
): PlayResult {
  const isHome = worker.possession === 'home';
  const team = isHome
    ? (worker.homeTeamAbbreviation ?? 'Home')
    : (worker.awayTeamAbbreviation ?? 'Away');
  const def = isHome
    ? (worker.awayTeamAbbreviation ?? 'Away')
    : (worker.homeTeamAbbreviation ?? 'Home');
  const qb = isHome ? worker.homeQB : worker.awayQB;
  const rbs =
    (isHome ? worker.homeRBs : worker.awayRBs)?.map((id) => ({
      id,
      ovr: playerOVRs?.get(id) ?? 70,
    })) ?? [];
  const rb = selectPlayerByOVR(rbs);
  const rbN = rb != null ? worker.playerNames?.get(rb) : null;
  const roll = Math.random();
  const t = Math.floor(Math.random() * 20) + 15;
  const rz = worker.yardLine >= 80;
  if (roll < 0.015)
    return {
      yards: 0,
      result: 'fumble',
      points: 0,
      ...pid(rb),
      description: `${def} team recovers fumble!${rbN != null ? ` (Fumble by ${rbN})` : ''}`,
      timeElapsed: t,
    };
  if (roll < 0.095) {
    const loss = -(Math.floor(Math.random() * 3) + 1);
    return {
      yards: loss,
      result: 'run',
      points: 0,
      ...pid(rb),
      description:
        rbN != null
          ? `${rbN} tackled for ${Math.abs(loss)} yard loss on a draw play.`
          : `${team} draw play tackled for loss.`,
      timeElapsed: t,
    };
  }
  const isBreakaway = roll >= 0.96;
  let yards = isBreakaway ? Math.floor(Math.random() * 16) + 10 : Math.floor(Math.random() * 7) + 2;
  if (rz) yards = Math.max(1, Math.floor(yards * (isBreakaway ? 0.75 : 0.85)));
  if (worker.yardLine + yards >= 100) {
    yards = 100 - worker.yardLine;
    return {
      yards,
      result: 'touchdown',
      points: SCORING.TOUCHDOWN,
      ...pid(rb ?? qb),
      description:
        rbN != null ? `${rbN} ${yards} yard TOUCHDOWN on a draw play!` : `${team} draw TOUCHDOWN!`,
      timeElapsed: t,
    };
  }
  return {
    yards,
    result: 'run',
    points: 0,
    ...pid(rb ?? qb),
    description:
      rbN != null
        ? `${rbN} runs for ${yards} yards on a draw play.`
        : `${team} runs for ${yards} yards on a draw play.`,
    timeElapsed: t,
  };
}

export function executeNFLPlayAction(
  worker: BackgroundGameWorker & {
    homeQB?: string;
    awayQB?: string;
    homeWRs?: string[];
    awayWRs?: string[];
    playerNames?: Map<string, string>;
  },
  playerOVRs?: Map<string, number>
): PlayResult {
  const isHome = worker.possession === 'home';
  const team = isHome
    ? (worker.homeTeamAbbreviation ?? 'Home')
    : (worker.awayTeamAbbreviation ?? 'Away');
  const def = isHome
    ? (worker.awayTeamAbbreviation ?? 'Away')
    : (worker.homeTeamAbbreviation ?? 'Home');
  const qb = isHome ? worker.homeQB : worker.awayQB;
  const qbN = qb != null ? worker.playerNames?.get(qb) : null;
  const wrs =
    (isHome ? worker.homeWRs : worker.awayWRs)?.map((id) => ({
      id,
      ovr: playerOVRs?.get(id) ?? 70,
    })) ?? [];
  const wr = selectPlayerByOVR(wrs);
  const wrN = wr != null ? worker.playerNames?.get(wr) : null;
  const rz = worker.yardLine >= 80;
  const roll = Math.random();
  const t = Math.floor(Math.random() * 20) + 15;
  if (roll < 0.025)
    return {
      yards: 0,
      result: 'interception',
      points: 0,
      ...pid(qb),
      ...rid(wr),
      description: `${def} intercepts! (play action)`,
      timeElapsed: t,
    };
  if (roll < 0.385)
    return {
      yards: 0,
      result: 'incomplete',
      points: 0,
      ...pid(qb),
      ...rid(wr),
      description:
        wrN != null
          ? `${qbN ?? team} to ${wrN} incomplete (play action).`
          : `${team} pass incomplete (play action).`,
      timeElapsed: t,
    };
  if (roll < 0.415) {
    const sy = -(Math.floor(Math.random() * 6) + 2);
    return {
      yards: sy,
      result: 'sack',
      points: 0,
      ...pid(qb),
      description:
        qbN != null ? `${qbN} SACKED for ${Math.abs(sy)} yards!` : `${team} quarterback sacked!`,
      timeElapsed: t,
    };
  }
  let yards =
    roll < 0.875
      ? Math.floor(Math.random() * 10) + 5
      : roll < 0.97
        ? Math.floor(Math.random() * 13) + 15
        : Math.floor(Math.random() * 17) + 30;
  if (rz) yards = Math.max(1, Math.floor(yards * (roll < 0.875 ? 0.9 : roll < 0.97 ? 0.8 : 0.7)));
  if (worker.yardLine + yards >= 100) {
    yards = 100 - worker.yardLine;
    return {
      yards,
      result: 'touchdown',
      points: SCORING.TOUCHDOWN,
      ...pid(qb),
      ...rid(wr),
      description:
        wrN != null
          ? `${qbN ?? team} to ${wrN} ${yards} yard TOUCHDOWN! (play action)`
          : `${team} TOUCHDOWN! (play action)`,
      timeElapsed: t,
    };
  }
  return {
    yards,
    result: 'complete',
    points: 0,
    ...pid(qb),
    ...rid(wr),
    description:
      wrN != null
        ? `${qbN ?? team} to ${wrN} complete for ${yards} yards (play action).`
        : `${team} pass complete for ${yards} yards (play action).`,
    timeElapsed: t,
  };
}

export function executeNFLQBSneak(
  worker: BackgroundGameWorker & {
    homeQB?: string;
    awayQB?: string;
    playerNames?: Map<string, string>;
  }
): PlayResult {
  const isHome = worker.possession === 'home';
  const team = isHome
    ? (worker.homeTeamAbbreviation ?? 'Home')
    : (worker.awayTeamAbbreviation ?? 'Away');
  const qb = isHome ? worker.homeQB : worker.awayQB;
  const qbN = qb != null ? worker.playerNames?.get(qb) : null;
  const yards = Math.floor(Math.random() * 4) + 1;
  const t = Math.floor(Math.random() * 15) + 10;
  if (worker.yardLine + yards >= 100)
    return {
      yards: 100 - worker.yardLine,
      result: 'touchdown',
      points: SCORING.TOUCHDOWN,
      ...pid(qb),
      description: qbN != null ? `${qbN} QB sneak TOUCHDOWN!` : `${team} QB sneak TOUCHDOWN!`,
      timeElapsed: t,
    };
  return {
    yards,
    result: 'run',
    points: 0,
    ...pid(qb),
    description:
      qbN != null ? `${qbN} QB sneak for ${yards} yards.` : `${team} QB sneak for ${yards} yards.`,
    timeElapsed: t,
  };
}
