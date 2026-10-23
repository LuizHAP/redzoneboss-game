import { describe, expect, it } from 'vitest';

import { nextTrails } from './playTrails';
import type { FieldHighlight } from './types';

const play = (overrides: Partial<FieldHighlight> = {}): FieldHighlight => ({
  kind: 'routine',
  label: '',
  quarter: 1,
  offenseIsHome: true,
  teamIsHome: true,
  path: { segments: [{ kind: 'ground', from: 30, to: 34, team: 'offense' }] },
  ...overrides,
});
const pathless = (overrides: Partial<FieldHighlight> = {}): FieldHighlight => {
  const { path: _path, ...rest } = play(overrides);
  return rest;
};
const kick: FieldHighlight['path'] = {
  segments: [{ kind: 'kick', from: 35, to: 100, team: 'offense' }],
};

describe('nextTrails', () => {
  it("keeps the drive's last two plays, the most recent first", () => {
    const [first, second, third, fourth] = [play(), play(), play(), play()];

    const afterSecond = nextTrails([], first!, second!);
    const afterThird = nextTrails(afterSecond, second!, third!);
    const afterFourth = nextTrails(afterThird, third!, fourth!);

    expect(afterSecond).toEqual([first]);
    expect(afterThird).toEqual([second, first]);
    expect(afterFourth).toEqual([third, second]);
  });

  it('starts a new drive, a new quarter and a kick with no trail', () => {
    const trails = [play()];

    expect(nextTrails(trails, play(), play({ offenseIsHome: false }))).toEqual([]);
    expect(nextTrails(trails, play(), play({ quarter: 2 }))).toEqual([]);
    expect(nextTrails(trails, play(), play({ kind: 'big_play', path: kick }))).toEqual([]);
    expect(nextTrails(trails, play({ path: kick }), play())).toEqual([]);
  });

  it("leaves no trail of a quarter's end, nor of a play with no path", () => {
    const end = pathless({ kind: 'end_of_quarter' });

    expect(nextTrails([], end, play())).toEqual([]);
    expect(nextTrails([], pathless(), play())).toEqual([]);
    expect(nextTrails([], null, play())).toEqual([]);
  });
});
