import type { PathSegment } from '@endzone/shared/types/playPath';
import { describe, expect, it } from 'vitest';

import { replaySceneOf } from './replayScene';
import type { FieldHighlight } from './types';

// The server sends a field goal as one kick, from the holder 7 yards behind the line to the end line
const kick = (holder: number, side?: 'left' | 'right'): PathSegment => ({
  kind: 'kick',
  from: holder,
  to: 110,
  team: 'offense',
  ...(side ? { side } : {}),
});

const fieldGoal = (holder: number, extra: Partial<FieldHighlight> = {}): FieldHighlight => ({
  kind: 'field_goal',
  label: `${110 - holder}-YARD FIELD GOAL`,
  quarter: 1,
  offenseIsHome: true,
  teamIsHome: true,
  path: { segments: [kick(holder)] },
  ...extra,
});

const missed = (holder: number, side: 'left' | 'right'): FieldHighlight => ({
  ...fieldGoal(holder),
  kind: 'missed_field_goal',
  label: `MISSED ${110 - holder}-YARD FG`,
  path: { segments: [kick(holder, side)] },
});

describe('a field goal replay', () => {
  it('snaps from the line to the holder in 150–330 ms, then kicks high to the posts in 400–1250', () => {
    const scene = replaySceneOf(fieldGoal(68));

    expect(scene.segments).toMatchObject([
      { kind: 'ground', from: { yard: 75, lane: 0.5 }, to: { yard: 68 }, start: 150, end: 330 },
      { kind: 'kick', from: { yard: 68 }, to: { yard: 110, lane: 0.5 }, start: 400, end: 1250 },
    ]);
    expect(scene.segments[1]!.arc).toBe(0.55);
    expect(scene.stop).toBe(1250);
  });

  it('sparks the kick with rays at the holder', () => {
    expect(replaySceneOf(fieldGoal(68)).marks[0]).toEqual({
      kind: 'rays',
      at: { yard: 68, lane: 0.5 },
      time: 400,
      team: 'home',
    });
  });

  it('rings the posts in amber when good, and lights the end zone amber at 22%, fading in 600 ms', () => {
    const scene = replaySceneOf(fieldGoal(68));

    expect(scene.marks[1]).toEqual({
      kind: 'posts',
      at: { yard: 110, lane: 0.5 },
      time: 1250,
      team: null,
    });
    expect(scene.lights).toEqual([
      { endZone: 'attacked', color: '#fbbf24', start: 1250, opacity: 0.22, fade: 600, rest: 0.2 },
    ]);
    expect(scene.dimBall).toBe(false);
  });

  it("badges the kicking team's good kick with its distance, read from the kick", () => {
    expect(replaySceneOf(fieldGoal(68)).badge).toEqual({
      label: 'FG GOOD · 42 YDS',
      team: 'home',
      withAbbreviation: false,
    });
    expect(replaySceneOf(fieldGoal(56, { teamIsHome: false })).badge?.label).toBe(
      'FG GOOD · 54 YDS'
    );
  });

  it('sends a miss outside the upright on the side it went, with an X and the ball dimmed', () => {
    const left = replaySceneOf(missed(68, 'left'));
    const right = replaySceneOf(missed(68, 'right'));

    expect(left.segments[1]!.to).toEqual({ yard: 110, lane: 0.36 });
    expect(right.segments[1]!.to).toEqual({ yard: 110, lane: 0.64 });
    expect(left.marks[1]).toEqual({
      kind: 'x',
      at: { yard: 110, lane: 0.36 },
      time: 1250,
      team: null,
    });
    expect(left.lights).toEqual([]);
    expect(left.dimBall).toBe(true);
  });

  it('badges a miss in neutral: WIDE LEFT or WIDE RIGHT', () => {
    expect(replaySceneOf(missed(68, 'left')).badge).toEqual({
      label: 'NO GOOD · WIDE LEFT',
      team: null,
      withAbbreviation: false,
    });
    expect(replaySceneOf(missed(68, 'right')).badge?.label).toBe('NO GOOD · WIDE RIGHT');
  });
});

describe('a decisive field goal replay', () => {
  it('flies longer, lights the end zone brighter for longer and says so after the posts', () => {
    const scene = replaySceneOf(
      fieldGoal(63, { decisive: { endedGameAt: '0:00' }, score: { home: 20, away: 17 } })
    );

    expect(scene.segments[1]).toMatchObject({ start: 400, end: 1350, arc: 0.58 });
    expect(scene.lights[0]).toMatchObject({ start: 1350, opacity: 0.45, fade: 900 });
    expect(scene.word).toMatchObject({ text: "IT'S GOOD", team: 'home', start: 1430 });
    expect(scene.word?.line).toEqual([
      'GAME-WINNING 47-YD FG · ',
      { team: 'home' },
      ' 20–17 ',
      { team: 'away' },
      ' · 0:00',
    ]);
  });

  it('says NO GOOD over a decisive miss, the side it went and the score it left', () => {
    const miss = { ...missed(63, 'right'), decisive: {}, score: { home: 17, away: 17 } };

    expect(replaySceneOf(miss).word).toMatchObject({
      text: 'NO GOOD',
      tone: 'neutral',
      size: 0.72,
    });
    expect(replaySceneOf(miss).word?.line).toEqual([
      '47-YD ATTEMPT WIDE RIGHT · ',
      { team: 'away' },
      ' 17–17 ',
      { team: 'home' },
    ]);
  });
});

// Extra points went out with no path and never reached the field.
describe('an extra point replay', () => {
  const extraPoint = (posts: 'good' | 'wide', side?: 'left' | 'right'): FieldHighlight => ({
    kind: 'routine',
    label: '',
    quarter: 1,
    offenseIsHome: true,
    teamIsHome: true,
    path: { segments: [kick(78, side)] },
    snap: { lineOfScrimmage: 85, firstDownMarker: null },
    routine:
      posts === 'good'
        ? { badge: ['XP GOOD'], team: 'home', posts }
        : { badge: ['XP NO GOOD · WIDE LEFT'], team: null, posts },
  });

  it('snaps and kicks as a field goal does, lower and quicker, played to stop by 900 ms', () => {
    const scene = replaySceneOf(extraPoint('good'));
    const quicker = 900 / 1100;

    expect(scene.segments).toMatchObject([
      { kind: 'ground', from: { yard: 85 }, to: { yard: 78 } },
      { kind: 'kick', from: { yard: 78 }, to: { yard: 110, lane: 0.5 }, arc: 0.45 },
    ]);
    expect(scene.segments[1]!.start).toBeCloseTo(400 * quicker);
    expect(scene.stop).toBeCloseTo(900);
  });

  it('rings the posts and lights the end zone when good, with XP GOOD and no big word', () => {
    const scene = replaySceneOf(extraPoint('good'));

    expect(scene.marks.map(({ kind }) => kind)).toEqual(['rays', 'posts']);
    expect(scene.lights).toHaveLength(1);
    expect(scene.badge).toMatchObject({ parts: ['XP GOOD'], team: 'home' });
    expect(scene.word).toBeNull();
  });

  it('goes outside the upright it missed, with an X, the ball dimmed and its badge', () => {
    const scene = replaySceneOf(extraPoint('wide', 'left'));

    expect(scene.segments[1]!.to).toEqual({ yard: 110, lane: 0.36 });
    expect(scene.marks.map(({ kind }) => kind)).toEqual(['rays', 'x']);
    expect(scene.dimBall).toBe(true);
    expect(scene.badge).toMatchObject({ parts: ['XP NO GOOD · WIDE LEFT'], team: null });
  });

  it('stops a blocked kick at the line with an X, no posts, no light and the badge XP BLOCKED', () => {
    const scene = replaySceneOf({
      ...extraPoint('wide'),
      path: { segments: [{ kind: 'kick', from: 78, to: 85, team: 'offense', blocked: true }] },
      routine: { badge: ['XP BLOCKED'], team: null, posts: 'blocked' },
    });

    expect(scene.segments).toMatchObject([
      { kind: 'ground', from: { yard: 85 }, to: { yard: 78 } },
      { kind: 'kick', from: { yard: 78 }, to: { yard: 85, lane: 0.5 }, arc: 0.18 },
    ]);
    expect(scene.marks.map(({ kind }) => kind)).toEqual(['rays', 'x']);
    expect(scene.marks[1]!.at).toEqual({ yard: 85, lane: 0.5 });
    expect(scene.lights).toEqual([]);
    expect(scene.dimBall).toBe(true);
    expect(scene.badge).toMatchObject({ parts: ['XP BLOCKED'], team: null });
    expect(scene.word).toBeNull();
  });
});

describe('a blocked field goal replay', () => {
  const blocked = (holder: number): FieldHighlight => ({
    ...fieldGoal(holder),
    kind: 'missed_field_goal',
    label: `BLOCKED ${110 - holder}-YARD FG`,
    path: { segments: [{ kind: 'kick', from: holder, to: 70, team: 'offense', blocked: true }] },
  });

  it('stops the kick at the line, low and quick, with an X and the badge BLOCKED', () => {
    const scene = replaySceneOf(blocked(63));

    expect(scene.segments[1]).toMatchObject({
      kind: 'kick',
      to: { yard: 70, lane: 0.5 },
      end: 800,
    });
    expect(scene.segments[1]!.arc).toBeLessThan(0.3);
    expect(scene.marks.at(-1)).toMatchObject({ kind: 'x', at: { yard: 70 } });
    expect(scene.badge).toMatchObject({ label: 'BLOCKED' });
    expect(scene.dimBall).toBe(true);
  });

  it('still sends a miss to the posts, wide of the upright', () => {
    const scene = replaySceneOf(missed(68, 'left'));

    expect(scene.segments[1]).toMatchObject({ to: { yard: 110 } });
    expect(scene.badge).toMatchObject({ label: 'NO GOOD · WIDE LEFT' });
  });
});
