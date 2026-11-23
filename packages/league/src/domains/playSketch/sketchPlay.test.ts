import { createRandomGenerator } from '@endzone/engine/randomGenerator';
import type { PlaySketch } from '@endzone/shared/types/playSketch';
import { describe, expect, it } from 'vitest';

import { sketchPlay, type SketchInput } from './sketchPlay';
import { sketchTestRoster } from './sketchTestRoster';
import type { SketchOutcome } from './types';
import { playPathOf } from '../../services/backgroundGameSimulation/playPath';

const LOS = 62;

function input(playType: string, outcome: Partial<SketchOutcome>): SketchInput {
  return {
    playType,
    outcome: { result: 'rush', yardsGained: 0, isScoring: false, ...outcome } as SketchOutcome,
    los: LOS,
    down: 2,
    distance: 7,
    offense: sketchTestRoster('tb'),
    defense: sketchTestRoster('atl'),
  };
}

const sketch = (i: SketchInput, seed = 7) => sketchPlay(i, createRandomGenerator(seed))!;
const lastBall = (s: PlaySketch) => s.ball[s.ball.length - 1]!;
const pathEnd = (i: SketchInput) => {
  const path = playPathOf({
    playType: i.playType,
    result: i.outcome.result,
    yardLine: LOS,
    yardsGained: i.outcome.yardsGained,
    isScoring: i.outcome.isScoring,
    outcome: i.outcome,
  });
  return path!.segments[path!.segments.length - 1]!.to;
};

const RUN = input('run', {
  result: 'rush',
  yardsGained: 6,
  runSide: 'right',
  primaryPlayerId: 'tb-rb1',
  defensivePlayerId: 'atl-olb2',
});
const PASS = input('pass', {
  result: 'complete',
  yardsGained: 16,
  airYards: 12,
  passSide: 'left',
  primaryPlayerId: 'tb-qb',
  secondaryPlayerId: 'tb-wr1',
  defensivePlayerId: 'atl-cb1',
});

describe('sketchPlay', () => {
  it('ends a run on the line of scrimmage plus its yards, where the play path ends', () => {
    const s = sketch(RUN);
    expect(lastBall(s)[1]).toBe(LOS + 6);
    expect(lastBall(s)[1]).toBe(pathEnd(RUN));
    expect(s.named).toEqual([
      expect.objectContaining({ id: 'tb-rb1', role: 'carrier' }),
      expect.objectContaining({ id: 'atl-olb2', role: 'tackler' }),
    ]);
    const tackler = s.players.find((p) => p.id === 'atl-olb2')!;
    expect(Math.abs(tackler.keys[tackler.keys.length - 1]![1] - (LOS + 6))).toBeLessThan(1.5);
  });

  it('flies a completed pass to the catch spot and runs it to the end spot', () => {
    const s = sketch(PASS);
    expect(s.air).not.toBeNull();
    const caught = s.ball.find(([t]) => t === s.air![1])!;
    expect(caught[1]).toBe(LOS + 12);
    expect(lastBall(s)[1]).toBe(LOS + 16);
    expect(lastBall(s)[1]).toBe(pathEnd(PASS));
    expect(s.hotId).toBe('tb-wr1');
    expect(s.named.map((n) => [n.id, n.role])).toEqual([
      ['tb-qb', 'passer'],
      ['tb-wr1', 'receiver'],
      ['atl-cb1', 'tackler'],
    ]);
  });

  it('lands an incomplete pass on the catch spot with nobody running after it', () => {
    const i = input('pass', {
      result: 'incomplete',
      yardsGained: 0,
      airYards: 9,
      passSide: 'right',
      secondaryPlayerId: 'tb-te',
    });
    const s = sketch(i);
    expect(lastBall(s)[1]).toBe(LOS + 9);
    expect(lastBall(s)[1]).toBe(pathEnd(i));
    expect(s.endT).toBeLessThan(0.8);
  });

  it('puts the sacker on the quarterback behind the line', () => {
    const s = sketch(
      input('pass', {
        result: 'sack',
        yardsGained: -7,
        primaryPlayerId: 'tb-qb',
        defensivePlayerId: 'atl-de1',
      })
    );
    expect(lastBall(s)[1]).toBe(LOS - 7);
    expect(s.named).toContainEqual(expect.objectContaining({ id: 'atl-de1', role: 'sacker' }));
  });

  it('gives an interception to the credited defender and runs the return back', () => {
    const i = input('pass', {
      result: 'interception',
      yardsGained: 0,
      airYards: 20,
      passSide: 'middle',
      returnYards: 8,
      secondaryPlayerId: 'tb-wr2',
      defensivePlayerId: 'atl-fs',
      isScoring: false,
    });
    const s = sketch(i);
    expect(lastBall(s)[1]).toBe(LOS + 12);
    expect(lastBall(s)[1]).toBe(pathEnd(i));
    expect(s.named).toContainEqual(expect.objectContaining({ id: 'atl-fs', role: 'interceptor' }));
  });

  it('puts a credited backup on the field', () => {
    const s = sketch(
      input('pass', {
        result: 'complete',
        yardsGained: 8,
        airYards: 8,
        secondaryPlayerId: 'tb-wr4',
        defensivePlayerId: 'atl-cb3',
      })
    );
    const ids = s.players.map((p) => p.id);
    expect(ids).toContain('tb-wr4');
    expect(ids).toContain('atl-cb3');
  });

  it('lines up 22 distinct players inside the field', () => {
    for (const s of [sketch(RUN), sketch(PASS)]) {
      expect(s.players).toHaveLength(22);
      expect(new Set(s.players.map((p) => p.id)).size).toBe(22);
      expect(s.players.filter((p) => p.side === 'offense')).toHaveLength(11);
      for (const p of s.players) {
        expect(p.keys[0]![0]).toBe(0);
        for (const [, x, y] of p.keys) {
          expect(x).toBeGreaterThanOrEqual(-10);
          expect(x).toBeLessThanOrEqual(110);
          expect(y).toBeGreaterThanOrEqual(0);
          expect(y).toBeLessThanOrEqual(53.3);
        }
      }
    }
  });

  it('lines the defense up a yard short of the end line on a goal-line snap', () => {
    const atThe3 = (i: SketchInput): SketchInput => ({ ...i, los: 97 });
    const runIn = atThe3(input('run', { ...RUN.outcome, yardsGained: 3, isScoring: true }));
    const passIn = atThe3(
      input('pass', { ...PASS.outcome, yardsGained: 3, airYards: 3, isScoring: true })
    );
    for (const s of [sketch(runIn), sketch(passIn)]) {
      for (const p of s.players.filter((p) => p.side === 'defense')) {
        expect(p.keys[0]![1]).toBeLessThanOrEqual(109);
      }
    }
  });

  it('draws the same play the same way from the same seed', () => {
    expect(sketch(PASS, 11)).toEqual(sketch(PASS, 11));
  });

  it('has no sketch for kicks, kneels and a penalty', () => {
    expect(sketchPlay(input('punt', {}), createRandomGenerator(1))).toBeNull();
    expect(sketchPlay(input('kneel', {}), createRandomGenerator(1))).toBeNull();
    expect(sketchPlay(input('run', { result: 'penalty' }), createRandomGenerator(1))).toBeNull();
  });
});
