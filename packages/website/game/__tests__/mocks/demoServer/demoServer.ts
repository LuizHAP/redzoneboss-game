import { vi } from 'vitest';

import { demoSituationFor } from './demoServerAnswers';
import type { DemoFailure, DemoRequestRecord, DemoScript, DemoStep } from './types';
import { clockAt, scriptedPlay, servedKickoffOf } from '../snapCheckingServer/scriptedPlays';

import type { DemoSituation } from '@game/lib/demoGame/types';

// Stands in for the four demo action modules: `vi.mock(<action module>, () => import(this))`.
export const startDemo = vi.fn();
export const demoKickoff = vi.fn();
export const demoSnap = vi.fn();
export const demoFinish = vi.fn();

type Input = {
  situation: DemoSituation;
  snap?: number;
  playType?: string;
  tacticalDecision?: string;
  receivingTeam?: 'home' | 'away';
};

interface Ball {
  homeScore: number;
  awayScore: number;
  possession: 'home' | 'away';
  down: number;
  distance: number;
  yardLine: number;
}

const served = <Data>(data: Data) => ({ ok: true as const, data });

/**
 * A scripted quarter: the situation each answer carries is the one the browser must send back, as
 * the real server's stateless steps need. The quarter completes on the play numbered `endsAt`.
 */
export function demoServer(options: { endsAt?: number; script?: DemoScript } = {}) {
  const endsAt = options.endsAt ?? 4;
  const script = { ...options.script };
  const refusals = new Map<DemoStep | 'startDemo', DemoFailure>();
  let ball: Ball = {
    homeScore: 0,
    awayScore: 0,
    possession: 'home',
    down: 1,
    distance: 10,
    yardLine: 20,
  };
  let issued: DemoSituation = demoSituationFor(0);

  const server = {
    requests: [] as DemoRequestRecord[],
    started: 0,
    refuseNext: (step: DemoStep | 'startDemo', failure: DemoFailure) => {
      refusals.set(step, failure);
    },
    snaps: () => server.requests.filter((request) => request.action === 'demoSnap'),
  };

  const issue = (playCount: number, over: object = {}) => {
    issued = demoSituationFor(playCount, { ...ball, ...over });
    return issued;
  };

  const stateOf = (playCount: number, completed: boolean) => ({
    ...ball,
    quarter: 1,
    timeRemaining: completed ? '0:00' : clockAt(playCount),
    isCompleted: completed,
    homeTimeouts: 3,
    awayTimeouts: 3,
    homeByQuarter: [ball.homeScore, 0, 0, 0, 0],
    awayByQuarter: [ball.awayScore, 0, 0, 0, 0],
  });

  function refusal(step: DemoStep | 'startDemo'): DemoFailure | undefined {
    const failure = refusals.get(step);
    refusals.delete(step);
    return failure;
  }

  function begin(step: DemoStep, input: Input) {
    server.requests.push({
      action: step,
      situation: input.situation,
      snap: input.snap,
      ...(input.playType === undefined ? {} : { playType: input.playType }),
      ...(input.tacticalDecision === undefined ? {} : { tacticalDecision: input.tacticalDecision }),
      ...(input.receivingTeam === undefined ? {} : { receivingTeam: input.receivingTeam }),
    });
    const failure = refusal(step);
    if (failure) return failure;
    if (JSON.stringify(input.situation) !== JSON.stringify(issued)) {
      return { ok: false as const, error: 'invalid_input' as const, message: 'Wrong situation' };
    }
    return null;
  }

  startDemo.mockReset().mockImplementation(async () => {
    server.started += 1;
    const failure = refusal('startDemo');
    if (failure) return failure;
    return served({ gameId: `demo-${server.started}`, situation: issue(0) });
  });

  demoKickoff.mockReset().mockImplementation(async (input: Input) => {
    const failure = begin('demoKickoff', input);
    if (failure) return failure;
    const receivingTeam = input.receivingTeam ?? 'home';
    ball = { ...ball, possession: receivingTeam, down: 1, distance: 10, yardLine: 30 };
    return served({
      kickoff: servedKickoffOf(receivingTeam),
      gameState: { ...stateOf(0, false), timeRemaining: '15:00' },
      nextSnap: 1,
      week: [],
      replayed: false,
      situation: issue(1),
    });
  });

  demoSnap.mockReset().mockImplementation(async (input: Input) => {
    const failure = begin('demoSnap', input);
    if (failure) return failure;
    const snap = input.snap ?? input.situation.playCount;
    const kind = script[snap] ?? 'routine';
    const { play, followUps, situation } = scriptedPlay(kind, input, snap + 1, ball);
    ball = { ...ball, ...situation };
    const completed = snap + 1 >= endsAt;
    return served({
      play,
      followUps,
      gameState: stateOf(snap + 1, completed),
      week: [],
      nextDown: {
        down: ball.down,
        distance: ball.distance,
        yardLine: ball.yardLine,
        possession: ball.possession,
      },
      nextSnap: snap + 1,
      replayed: false,
      firstOfGame: false,
      situation: issue(snap + 1, {
        isCompleted: completed,
        ...(completed ? { timeRemaining: 0 } : {}),
      }),
    });
  });

  demoFinish.mockReset().mockImplementation(async (input: Input) => {
    const failure = begin('demoFinish', input);
    if (failure) return failure;
    ball = { ...ball, homeScore: ball.homeScore + 3 };
    return served({
      gameState: stateOf(endsAt, true),
      nextSnap: endsAt,
      finishedNow: true,
      injuries: [],
      boxScore: null,
      situation: issue(endsAt, { isCompleted: true, timeRemaining: 0 }),
    });
  });

  return server;
}

export type DemoServer = ReturnType<typeof demoServer>;
