import { kickoff, playSnap, readLiveState, served } from '../gameActions';
import { clockAt, scriptedPlay, servedKickoffOf } from './scriptedPlays';
import type { ScriptedPlay, ServerAnswer, Situation, SnapInput, SnapRequestRecord } from './types';

const FAILED: ServerAnswer = { ok: false, error: 'failed', message: 'Database is locked' };

/**
 * Stands in for the live game's server with its snap rule (`runLiveChange`): the current number
 * plays, the previous one gets its answer again, any other is refused with the current number.
 */
export function snapCheckingServer(
  options: { start?: number; script?: Record<number, ScriptedPlay>; teams?: [string, string] } = {}
) {
  const script = { ...options.script };
  const [homeId, awayId] = options.teams ?? ['home-1', 'away-1'];
  const answers = new Map<number, ServerAnswer>();
  const savedPlays: object[] = [];
  const held: (() => void)[] = [];
  const heldReads: (() => void)[] = [];
  let holding = false;
  let holdingReads = false;
  let readFailures = 0;
  let situation: Situation = {
    homeScore: 0,
    awayScore: 0,
    possession: 'home',
    down: 1,
    distance: 10,
    yardLine: 30,
  };

  const server = {
    current: options.start ?? 0,
    requests: [] as SnapRequestRecord[],
    refusals: [] as number[],
    reads: 0,
    hold: () => {
      holding = true;
    },
    release: () => {
      holding = false;
      holdingReads = false;
      [...held.splice(0), ...heldReads.splice(0)].forEach((resolve) => resolve());
    },
    holdReads: () => {
      holdingReads = true;
    },
    releaseRead: () => heldReads.shift()?.(),
    heldAnswers: () => held.length,
    moveOn: (plays: number) => {
      for (let i = 0; i < plays; i += 1) playCurrent('routine', {});
    },
    readFails: (times: number) => {
      readFailures = times;
    },
    playSnaps: () =>
      server.requests.filter((request) => request.action === 'playSnap').map((r) => r.snap),
  };

  const gameState = (snap: number) => ({
    homeScore: situation.homeScore,
    awayScore: situation.awayScore,
    quarter: 1,
    timeRemaining: clockAt(snap),
    possession: situation.possession,
    isCompleted: false,
  });

  const nextDown = () => ({
    down: situation.down,
    distance: situation.distance,
    yardLine: situation.yardLine,
    possession: situation.possession,
  });

  function settle(snap: number, data: object): ServerAnswer {
    server.current = snap + 1;
    const answer = served({ ...data, week: [], nextSnap: server.current });
    answers.set(snap, answer);
    return answer;
  }

  function playCurrent(kind: ScriptedPlay, input: SnapInput): ServerAnswer {
    const snap = server.current;
    const { play, followUps, situation: after } = scriptedPlay(kind, input, snap + 1, situation);
    situation = after;
    const teamId = play.offense === 'home' ? homeId : awayId;
    savedPlays.push({ ...play, teamId, isScoring: play.points > 0 });
    return settle(snap, { play, gameState: gameState(snap), nextDown: nextDown(), followUps });
  }

  function kickCurrent(input: SnapInput): ServerAnswer {
    const receivingTeam = input.receivingTeam ?? 'home';
    situation = { ...situation, possession: receivingTeam, down: 1, distance: 10, yardLine: 30 };
    return settle(server.current, {
      kickoff: servedKickoffOf(receivingTeam),
      gameState: { ...gameState(server.current), timeRemaining: '15:00' },
    });
  }

  const answered = (answer: ServerAnswer) =>
    holding
      ? new Promise<ServerAnswer>((resolve) => held.push(() => resolve(answer)))
      : Promise.resolve(answer);

  function decide(action: SnapRequestRecord['action'], input: SnapInput): Promise<ServerAnswer> {
    server.requests.push({
      action,
      snap: input.snap,
      ...(input.playType === undefined ? {} : { playType: input.playType }),
      ...(input.tacticalDecision === undefined ? {} : { tacticalDecision: input.tacticalDecision }),
      at: Date.now(),
    });
    const snap = input.snap ?? server.current;
    const replayed = snap === server.current - 1 ? answers.get(snap) : undefined;
    if (replayed) return answered(replayed);
    if (snap !== server.current) {
      server.refusals.push(snap);
      return answered({
        ok: false,
        error: 'stale_snap',
        message: 'The game moved on',
        currentSnap: server.current,
      });
    }
    if (action === 'kickoff') return answered(kickCurrent(input));
    const kind = script[snap] ?? 'routine';
    if (kind === 'failure') {
      delete script[snap];
      return answered(FAILED);
    }
    return answered(playCurrent(kind, input));
  }

  kickoff.mockReset().mockImplementation((input: SnapInput) => decide('kickoff', input));
  playSnap.mockReset().mockImplementation((input: SnapInput) => decide('playSnap', input));
  // A read is answered when it is asked; holding only delays the answer on its way back
  readLiveState.mockReset().mockImplementation(async () => {
    server.reads += 1;
    const fails = readFailures > 0;
    if (fails) readFailures -= 1;
    const answer = served({
      gameState: gameState(server.current - 1),
      nextDown: nextDown(),
      plays: [...savedPlays],
      week: [],
      nextSnap: server.current,
    });
    if (holding || holdingReads) await new Promise<void>((resolve) => heldReads.push(resolve));
    if (fails) throw new TypeError('Failed to fetch');
    return answer;
  });

  return server;
}

export type SnapCheckingServer = ReturnType<typeof snapCheckingServer>;
