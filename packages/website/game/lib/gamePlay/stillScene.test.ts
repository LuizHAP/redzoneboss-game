import { describe, expect, it } from 'vitest';

import { HIGHLIGHT_REPLAY_MS } from './fieldHighlights';
import { replaySceneOf } from './replayScene';
import { stillSceneOf } from './stillScene';
import type { FieldHighlight } from './types';

const touchdown: FieldHighlight = {
  kind: 'touchdown',
  label: 'TOUCHDOWN',
  quarter: 1,
  offenseIsHome: true,
  teamIsHome: true,
  path: {
    segments: [
      { kind: 'air', from: 76, to: 96, team: 'offense', caught: true },
      { kind: 'ground', from: 96, to: 100, team: 'offense' },
    ],
  },
};

const fieldGoal: FieldHighlight = {
  kind: 'field_goal',
  label: '47-YARD FIELD GOAL',
  quarter: 1,
  offenseIsHome: true,
  teamIsHome: true,
  path: { segments: [{ kind: 'kick', from: 63, to: 110, team: 'offense' }] },
};

describe('stillSceneOf', () => {
  it('has every part of the replay already in at its start: the path, the marks, the word', () => {
    const scene = stillSceneOf(replaySceneOf(touchdown));

    expect(scene.segments.every(({ end }) => end <= 0)).toBe(true);
    expect(scene.marks.every(({ time }) => time <= -160)).toBe(true);
    expect(scene.stop).toBeLessThanOrEqual(-160);
    expect(scene.word?.start).toBeLessThanOrEqual(-320);
  });

  it('keeps the word up until the replay ends, and leaves out the flash', () => {
    const scene = stillSceneOf(replaySceneOf(touchdown));

    expect(scene.word?.end).toBe(HIGHLIGHT_REPLAY_MS);
    expect(replaySceneOf(touchdown).lights).toHaveLength(1);
    expect(scene.lights).toEqual([]);
  });

  it('keeps a good kick lit at full strength, with no fade', () => {
    const [light] = stillSceneOf(replaySceneOf(fieldGoal)).lights;

    expect(light?.start).toBeLessThanOrEqual(0);
    expect(light?.fade).toBe(Infinity);
  });
});
