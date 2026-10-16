import type { PathSegment } from '@endzone/shared/types/playPath';
import { describe, expect, it } from 'vitest';

import { holderAt } from './possession';
import { replaySceneOf } from './replayScene';
import type { FieldHighlight } from './types';

const highlight = (
  segments: PathSegment[],
  extra: Partial<FieldHighlight> = {}
): FieldHighlight => ({
  kind: 'big_play',
  label: '',
  quarter: 1,
  offenseIsHome: true,
  teamIsHome: true,
  path: { segments },
  ...extra,
});
const seg = (
  kind: PathSegment['kind'],
  from: number,
  to: number,
  extra: Partial<PathSegment> = {}
): PathSegment => ({ kind, from, to, team: 'offense', ...extra });

/** Who has the ball just before and just after a moment of the replay */
const around = (scene: ReturnType<typeof replaySceneOf>, time: number) => [
  holderAt(scene, time - 1),
  holderAt(scene, time),
];

// The ball looked the same whoever had it, so a pick or a return only showed in the trail's color
describe('holderAt', () => {
  it('hands the ball to the defense where a pass is picked off', () => {
    const scene = replaySceneOf(
      highlight([seg('air', 39, 63), seg('ground', 63, 45, { team: 'defense' })], {
        kind: 'interception',
      })
    );
    const pick = scene.marks.find(({ kind }) => kind === 'swap')!.time;

    expect(holderAt(scene, 0)).toBe('home');
    expect(around(scene, pick)).toEqual(['home', 'away']);
  });

  it('hands the ball to the defense where a fumble is lost', () => {
    const scene = replaySceneOf(highlight([seg('ground', 30, 34)], { kind: 'fumble' }));

    expect(around(scene, scene.stop)).toEqual(['home', 'away']);
  });

  it('hands a kick to the returner when he catches it', () => {
    const scene = replaySceneOf(
      highlight([seg('kick', 22, 80), seg('ground', 80, 73, { team: 'defense' })])
    );
    const caught = scene.segments[0]!.end;

    expect(around(scene, caught)).toEqual(['home', 'away']);
  });

  it('hands a kick no one runs back to the receiving team where it comes to rest', () => {
    const scene = replaySceneOf(highlight([seg('kick', 35, 106)]));

    expect(around(scene, scene.stop)).toEqual(['home', 'away']);
  });

  it('keeps the ball with the offense on a catch, a sack and a field goal', () => {
    const pass = replaySceneOf(highlight([seg('air', 24, 38), seg('ground', 38, 45)]));
    const sack = replaySceneOf(highlight([seg('ground', 36, 31)], { kind: 'sack', isSack: true }));
    const fieldGoal = replaySceneOf(highlight([seg('kick', 68, 110)], { kind: 'field_goal' }));

    for (const scene of [pass, sack, fieldGoal]) expect(holderAt(scene, 99_999)).toBe('home');
  });
});
