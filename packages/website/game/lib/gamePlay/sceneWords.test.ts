import type { PathSegment } from '@endzone/shared/types/playPath';
import { describe, expect, it } from 'vitest';

import { replaySceneOf } from './replayScene';
import type { FieldHighlight } from './types';

const highlight = (segments: PathSegment[], extra: Partial<FieldHighlight>): FieldHighlight => ({
  kind: 'touchdown',
  label: 'TOUCHDOWN',
  quarter: 1,
  offenseIsHome: true,
  teamIsHome: true,
  path: { segments },
  ...extra,
});
const ground = (from: number, to: number, team: PathSegment['team'] = 'offense'): PathSegment => ({
  kind: 'ground',
  from,
  to,
  team,
});

describe('the big word in a replay', () => {
  it('comes in 80 ms after the ball stops and stays until 2.8 s', () => {
    const scene = replaySceneOf(highlight([ground(90, 100)], {}));

    expect(scene.stop).toBe(450);
    expect(scene.word).toMatchObject({ text: 'TOUCHDOWN', team: 'home', start: 530, end: 2800 });
  });

  it("opens from the side the word's team attacks", () => {
    expect(replaySceneOf(highlight([ground(90, 100)], {})).word?.origin).toBe('left');
    const pick = highlight([ground(60, 40, 'defense')], {
      kind: 'interception',
      teamIsHome: false,
    });
    expect(replaySceneOf(pick).word?.origin).toBe('right');
  });

  it('flashes the end zone the scorer reached white for 500 ms', () => {
    expect(replaySceneOf(highlight([ground(90, 100)], {})).lights).toEqual([
      { endZone: 'attacked', color: '#ffffff', start: 530, opacity: 0.5, fade: 500, rest: 0 },
    ]);
    const pickSix = highlight([ground(40, -5, 'defense')], {
      kind: 'return_touchdown',
      teamIsHome: false,
    });
    expect(replaySceneOf(pickSix).lights[0]?.endZone).toBe('own');
  });

  it('squeezes a long play so its word still shows for 1.1 s', () => {
    const kickReturn = highlight(
      [{ kind: 'kick', from: 35, to: 100, team: 'offense' }, ground(100, -5, 'defense')],
      { kind: 'return_touchdown', teamIsHome: false }
    );
    const scene = replaySceneOf(kickReturn);

    expect(scene.word?.start).toBe(1700);
    expect(scene.stop).toBe(1620);
    expect(scene.segments.at(-1)?.end).toBe(1620);
    expect(scene.marks[0]?.time).toBeCloseTo(scene.segments[0]!.end);
  });

  it("holds the quarter's end from 300 ms to 2.3 s, at 72% of the size, with no badge", () => {
    const scene = replaySceneOf({
      kind: 'end_of_quarter',
      label: 'END OF Q1',
      quarter: 1,
      offenseIsHome: true,
      teamIsHome: true,
    });

    expect(scene.word).toEqual({
      text: 'END OF Q1',
      tone: 'neutral',
      team: null,
      start: 300,
      end: 2300,
      size: 0.72,
      origin: 'center',
    });
    expect(scene.badge).toBeNull();
  });

  it('shows no word for a play that has none', () => {
    expect(replaySceneOf(highlight([ground(30, 55)], { kind: 'big_play' })).word).toBeNull();
  });
});
