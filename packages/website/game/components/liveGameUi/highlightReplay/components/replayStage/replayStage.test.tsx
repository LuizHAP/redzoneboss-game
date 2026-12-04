import type { PathSegment } from '@endzone/shared/types/playPath';
import { act, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { ReplayStage } from './replayStage';

import type { FieldHighlight, TeamInfo } from '@game/lib/gamePlay/types';

const team = (abbreviation: string, primaryColor: string): TeamInfo => ({
  id: abbreviation,
  name: abbreviation,
  city: abbreviation,
  abbreviation,
  primaryColor,
  secondaryColor: '#000000',
});

const HOME = team('TB', '#d50a0a');
const AWAY = team('CHI', '#0b162a');

const play = (segments: PathSegment[], extra: Partial<FieldHighlight> = {}): FieldHighlight => ({
  kind: 'big_play',
  label: '+20 YARDS',
  quarter: 1,
  offenseIsHome: true,
  teamIsHome: true,
  path: { segments },
  ...extra,
});
const pass: PathSegment = { kind: 'air', from: 30, to: 50, team: 'offense' };
const final: FieldHighlight = {
  kind: 'final',
  label: 'FINAL',
  quarter: 4,
  offenseIsHome: true,
  teamIsHome: true,
  score: { home: 17, away: 21 },
};

const stage = (highlight: FieldHighlight) =>
  render(<ReplayStage highlight={highlight} homeTeam={HOME} awayTeam={AWAY} />);
const advance = (ms: number) =>
  act(() => {
    vi.advanceTimersByTime(ms);
  });
const pointsOf = (element: Element) =>
  (element.getAttribute('points') ?? '').split(' ').map((p) => p.split(',').map(Number));
const ballTransform = () => screen.getByTestId('highlight-ball').getAttribute('transform') ?? '';
const ballScale = () => /scale\(([\d.]+),([\d.]+)\)/.exec(ballTransform())!.slice(1).map(Number);

beforeEach(() => {
  vi.useFakeTimers();
});

afterEach(() => {
  vi.useRealTimers();
});

describe('ReplayStage, the trail', () => {
  // GB's green trail read as part of the grass, only its white edge showing
  it("draws on the grass in a team's second color when its first blends in, the badge in its first", () => {
    const greenBay = { ...team('GB', '#203731'), secondaryColor: '#FFB612' };
    render(
      <ReplayStage
        highlight={play([{ kind: 'ground', from: 30, to: 55, team: 'offense' }])}
        homeTeam={greenBay}
        awayTeam={AWAY}
      />
    );
    advance(1500);

    expect(screen.getAllByTestId('replay-segment')[0]).toHaveAttribute('stroke', '#FFB612');
    expect(screen.getByTestId('replay-badge').style.backgroundColor).toBe('rgb(32, 55, 49)');
  });

  it('flies a pass in an arc bowing up the screen, its shadow dashed on the ground', () => {
    stage(play([pass]));
    advance(1000);
    const [segment] = screen.getAllByTestId('replay-segment');
    const shadow = screen.getByTestId('replay-arc-shadow');

    expect(segment).toHaveAttribute('data-kind', 'air');
    expect(segment).toHaveAttribute('stroke', HOME.primaryColor);
    expect(segment).toHaveAttribute('stroke-width', '3');
    expect(Math.min(...pointsOf(segment!).map(([, y]) => y!))).toBeLessThan(130 - 50);
    expect(shadow).toHaveAttribute('stroke-dasharray', '4 5');
    expect(pointsOf(shadow).every(([, y]) => y === 130)).toBe(true);
  });

  it('keeps the ground flat and 4 px wide, with no shadow', () => {
    stage(play([{ kind: 'ground', from: 30, to: 45, team: 'offense' }]));
    advance(1000);
    const [segment] = screen.getAllByTestId('replay-segment');

    expect(segment).toHaveAttribute('stroke-width', '4');
    expect(pointsOf(segment!).every(([, y]) => y === 130)).toBe(true);
    expect(screen.queryByTestId('replay-arc-shadow')).not.toBeInTheDocument();
  });

  it('edges the trail in white 3 px wider, under a drop shadow', () => {
    stage(play([pass]));
    advance(1000);
    const lines = screen.getByTestId('replay-trail-lines');
    const filterId = /url\(#(.+)\)/.exec(lines.getAttribute('filter') ?? '')?.[1];

    expect(screen.getByTestId('replay-casing')).toHaveAttribute('stroke', '#ffffff');
    expect(screen.getByTestId('replay-casing')).toHaveAttribute('stroke-width', '6');
    expect(document.getElementById(filterId!)?.querySelector('feDropShadow')).not.toBeNull();
  });

  // A filter sized to its element's box drew nothing for a flat line, whose box has no height:
  // a run straight up the field vanished.
  it('sizes the shadow to the whole field, so a flat trail still shows', () => {
    stage(play([{ kind: 'ground', from: 30, to: 45, team: 'offense' }]));
    const lines = screen.getByTestId('replay-trail-lines');
    const filterId = /url\(#(.+)\)/.exec(lines.getAttribute('filter') ?? '')?.[1];

    expect(document.getElementById(filterId!)).toHaveAttribute('filterUnits', 'userSpaceOnUse');
  });

  it('draws each stretch in the color of the team with the ball', () => {
    stage(play([pass, { kind: 'ground', from: 50, to: 30, team: 'defense' }]));
    advance(2000);

    expect(screen.getAllByTestId('replay-segment').map((s) => s.getAttribute('stroke'))).toEqual([
      HOME.primaryColor,
      AWAY.primaryColor,
    ]);
  });

  it('draws the same play mirrored when the offense attacks the other way', () => {
    stage(play([pass], { quarter: 2 }));
    advance(2000);
    const points = pointsOf(screen.getAllByTestId('replay-segment')[0]!);

    expect(points[0]).toEqual([800, 130]);
    expect(points.at(-1)).toEqual([600, 130]);
  });

  it('draws 75% as wide on a phone', () => {
    const phone = vi
      .spyOn(HTMLElement.prototype, 'getBoundingClientRect')
      .mockReturnValue({ width: 360, height: 190 } as DOMRect);
    stage(play([{ kind: 'ground', from: 30, to: 45, team: 'offense' }]));
    advance(1000);
    phone.mockRestore();

    expect(screen.getByTestId('replay-segment')).toHaveAttribute('stroke-width', '3');
    expect(screen.getByTestId('replay-casing')).toHaveAttribute('stroke-width', '5.25');
  });
});

describe('ReplayStage, the ball', () => {
  it('grows to 160% at the top of an arc, its shadow on the ground under it', () => {
    stage(play([pass]));
    advance(200 + 225);

    expect(ballScale()[1]).toBeCloseTo(1.6, 1);
    expect(screen.getByTestId('ball-shadow')).toHaveAttribute('cy', '130');
  });

  it('turns a kick end over end', () => {
    stage(play([{ kind: 'kick', from: 35, to: 95, team: 'offense' }]));
    advance(200 + 100);
    const [x, y] = ballScale();

    expect(x).toBeLessThan(y! * 0.9);
  });

  it('points the way it travels', () => {
    stage(play([{ kind: 'ground', from: 30, to: 45, team: 'offense' }], { quarter: 2 }));
    advance(400);

    expect(ballTransform()).toMatch(/rotate\((-?180)\.0\)/);
  });
});

describe('ReplayStage, the badge', () => {
  it("comes in when the ball stops, in the team's color", () => {
    stage(play([pass]));
    advance(600);
    expect(screen.queryByTestId('replay-badge')).not.toBeInTheDocument();

    advance(400);
    const badge = screen.getByTestId('replay-badge');
    expect(badge).toHaveTextContent('TB +20 YARDS');
    expect(badge.style.backgroundColor).toBe('rgb(213, 10, 10)');
    expect(badge.style.color).toBe('rgb(255, 255, 255)');
  });

  it("draws the team's logo in place of its abbreviation, and still reads the abbreviation out", () => {
    render(
      <ReplayStage
        highlight={play([pass])}
        homeTeam={{ ...HOME, logoUrl: 'https://cdn.example/tb.png' }}
        awayTeam={AWAY}
      />
    );
    advance(1000);
    const badge = screen.getByTestId('replay-badge');
    expect(badge.querySelector('img')).toHaveAttribute('alt', 'TB');
    expect(badge).toHaveTextContent('+20 YARDS');
    expect(badge).not.toHaveTextContent('TB');
    expect(screen.getByRole('status')).toHaveTextContent('TB +20 YARDS');
  });

  it('tells a screen reader what happened from the start', () => {
    stage(play([pass]));

    expect(screen.getByRole('status')).toHaveTextContent('TB +20 YARDS');
  });
});

describe('ReplayStage, field goals', () => {
  const kick = (side?: 'left' | 'right'): PathSegment => ({
    kind: 'kick',
    from: 68,
    to: 110,
    team: 'offense',
    ...(side ? { side } : {}),
  });
  const missed = (side: 'left' | 'right', quarter: number) =>
    play([kick(side)], { kind: 'missed_field_goal', label: 'MISSED 42-YARD FG', quarter });

  it("lights the posts' end zone and badges the kick without the team's name", () => {
    stage(play([kick()], { kind: 'field_goal', label: '42-YARD FIELD GOAL' }));
    advance(1300);

    expect(screen.getByTestId('end-zone-light')).toHaveAttribute('x', '1100');
    expect(screen.getByTestId('replay-badge')).toHaveTextContent(/^FG GOOD · 42 YDS$/);
  });

  // The kicker faces the posts: attacking right, his left is the top of the screen
  it("misses on the kicker's side whichever way he kicks, the ball dimmed under a neutral badge", () => {
    stage(missed('left', 1));
    advance(1300);
    const ballY = () => Number(/translate\([-\d.]+,([-\d.]+)\)/.exec(ballTransform())?.[1]);

    expect(ballY()).toBeCloseTo(0.36 * 260);
    expect(screen.getByTestId('highlight-ball')).toHaveAttribute('opacity', '0.65');
    expect(screen.getByTestId('replay-badge').style.backgroundColor).toBe('rgb(15, 5, 5)');
    expect(screen.getByTestId('replay-badge')).toHaveTextContent('NO GOOD · WIDE LEFT');
  });

  it("misses to the kicker's left at the bottom of the screen when he kicks to the left", () => {
    stage(missed('left', 2));
    advance(1300);

    expect(screen.getByTestId('replay-mark-x').getAttribute('transform')).toMatch(
      /^translate\(0\.0,166\.4\)/
    );
  });
});

describe('ReplayStage, plays', () => {
  it('bends a run to its side, 5 px wide', () => {
    stage(play([{ kind: 'ground', from: 30, to: 50, team: 'offense', side: 'right' }]));
    advance(1500);
    const segment = screen.getByTestId('replay-segment');
    const ys = pointsOf(segment).map(([, y]) => y!);

    expect(segment).toHaveAttribute('stroke-width', '5');
    expect(ys.at(-1)).toBeCloseTo(0.64 * 260, 0);
    expect(Math.max(...ys)).toBeGreaterThan(Math.min(...ys) + 20);
  });

  it('crosses out an incomplete pass and dims the ball where it fell', () => {
    stage(play([{ ...pass, caught: false }], { kind: 'turnover_on_downs' }));
    advance(1500);

    expect(screen.getByTestId('replay-mark-x')).toBeInTheDocument();
    expect(screen.getByTestId('highlight-ball')).toHaveAttribute('opacity', '0.65');
  });
});

// The ball looked the same whoever had it: a pick showed only in the return's color
describe('ReplayStage, who has the ball', () => {
  const ring = () => screen.getByTestId('replay-possession-ring');

  it("rings the ball in the passer's color until the pick, then in the defense's", () => {
    stage(
      play([pass, { kind: 'ground', from: 50, to: 35, team: 'defense' }], {
        kind: 'interception',
        label: 'INTERCEPTION',
      })
    );
    advance(600);
    const [thrown] = screen.getAllByTestId('replay-segment');
    expect(ring()).toHaveAttribute('stroke', thrown!.getAttribute('stroke')!);

    // Picked off at 650 ms; the return's trail starts after the beat at the catch
    advance(100);
    const afterPick = ring().getAttribute('stroke');
    advance(200);
    const [, returned] = screen.getAllByTestId('replay-segment');
    expect(afterPick).toBe(returned!.getAttribute('stroke'));
    expect(afterPick).not.toBe(thrown!.getAttribute('stroke'));
  });

  it("switches a punt's ring to the returner as he catches it", () => {
    stage(
      play(
        [
          { kind: 'kick', from: 22, to: 80, team: 'offense' },
          { kind: 'ground', from: 80, to: 73, team: 'defense' },
        ],
        { kind: 'return_touchdown', label: 'PUNT RETURN TD' }
      )
    );
    // The word squeezes the play: the punt comes down at 1150 × 1020 / 1480 ≈ 793 ms
    advance(750);
    expect(ring()).toHaveAttribute('stroke', '#d50a0a');
    advance(100);
    expect(ring()).not.toHaveAttribute('stroke', '#d50a0a');
  });
});

describe('ReplayStage, a bounce', () => {
  it('dots the hops of an incomplete pass, with no shadow of an arc and no swelling ball', () => {
    stage(play([{ ...pass, caught: false }], { kind: 'turnover_on_downs' }));
    advance(1000);

    const [, bounce] = screen.getAllByTestId('replay-segment');
    expect(bounce).toHaveAttribute('data-kind', 'bounce');
    expect(bounce).toHaveAttribute('stroke-dasharray', '0.1 7');
    expect(screen.getAllByTestId('replay-arc-shadow')).toHaveLength(1);
    expect(ballScale()).toEqual([1, 1]);
  });
});

describe('ReplayStage, the big word', () => {
  it('puts the word over the field in place of the badge, and the badge back at rest', () => {
    stage(
      play([{ kind: 'ground', from: 90, to: 100, team: 'offense' }], {
        kind: 'touchdown',
        label: 'TOUCHDOWN',
      })
    );
    advance(500);
    expect(screen.getByTestId('replay-badge')).toBeInTheDocument();

    advance(500);
    expect(screen.getByTestId('big-word')).toHaveTextContent('TOUCHDOWN');
    expect(screen.queryByTestId('replay-badge')).not.toBeInTheDocument();

    advance(2000);
    expect(screen.queryByTestId('big-word')).not.toBeInTheDocument();
    expect(screen.getByTestId('replay-badge')).toHaveTextContent('TB TOUCHDOWN');
  });

  it("names both teams under a decisive kick's word, and reads the badge again at rest", () => {
    stage(
      play([{ kind: 'kick', from: 63, to: 110, team: 'offense' }], {
        kind: 'field_goal',
        label: '47-YARD FIELD GOAL',
        decisive: { endedGameAt: '0:00' },
        score: { home: 20, away: 17 },
      })
    );
    advance(1600);

    expect(screen.getByTestId('big-word')).toHaveTextContent("IT'S GOOD");
    expect(screen.getByTestId('big-word-line')).toHaveTextContent(
      'GAME-WINNING 47-YD FG · TB 20–17 CHI · 0:00'
    );
    expect(screen.getByTestId('big-word-band').style.backgroundColor).toBe('rgb(213, 10, 10)');
    expect(screen.queryByTestId('replay-badge')).not.toBeInTheDocument();

    advance(1400);
    expect(screen.getByTestId('replay-badge')).toHaveTextContent('FG GOOD · 47 YDS');
  });

  it("shows the quarter's end with no badge, and reads it out", () => {
    stage({
      kind: 'end_of_quarter',
      label: 'END OF Q1',
      quarter: 1,
      offenseIsHome: true,
      teamIsHome: true,
    });
    advance(1000);

    expect(screen.getByTestId('big-word')).toHaveTextContent('END OF Q1');
    expect(screen.getByRole('status')).toHaveTextContent('END OF Q1');
    advance(2000);
    expect(screen.queryByTestId('replay-badge')).not.toBeInTheDocument();
  });
});

// Nothing in the game followed the system's "reduce motion": the ball flew and the words slid in.
describe('ReplayStage, with less motion', () => {
  const original = window.matchMedia;
  beforeEach(() => {
    window.matchMedia = vi.fn((query: string) => ({
      matches: query === '(prefers-reduced-motion: reduce)',
      media: query,
      onchange: null,
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
      addListener: vi.fn(),
      removeListener: vi.fn(),
      dispatchEvent: vi.fn(),
    })) as unknown as typeof window.matchMedia;
  });
  afterEach(() => {
    window.matchMedia = original;
  });

  it('shows the whole path at once, the ball at its end and the badge in', () => {
    stage(play([pass]));

    expect(ballTransform()).toMatch(/^translate\(600\.0,130\.0\)/);
    expect(screen.getByTestId('replay-badge').style.opacity).toBe('1');
    expect(screen.getByTestId('replay-trail')).toHaveAttribute('opacity', '1');
  });

  it("shows a routine play's last frame at once, and rests after its short replay", () => {
    stage(
      play(
        [
          { kind: 'air', from: 30, to: 36, team: 'offense' },
          { kind: 'ground', from: 36, to: 39, team: 'offense' },
        ],
        {
          kind: 'routine',
          label: '',
          routine: { badge: [{ team: 'home' }, ' +9 YARDS'], team: 'home' },
        }
      )
    );

    // The home team attacks right in the 1st quarter: its 39 is drawn at 490 px
    expect(ballTransform()).toMatch(/^translate\(490\.0,130\.0\)/);
    expect(screen.getByTestId('replay-badge')).toHaveTextContent('TB +9 YARDS');
    expect(screen.getByTestId('replay-badge').style.opacity).toBe('1');

    advance(1199);
    expect(screen.getByTestId('replay-trail')).toHaveAttribute('opacity', '1');
    advance(1);
    expect(screen.getByTestId('replay-trail')).toHaveAttribute('opacity', '0.6');
  });

  it('shows the word without moving it, no flash, and rests when the replay is over', () => {
    stage(
      play([{ kind: 'ground', from: 90, to: 100, team: 'offense' }], {
        kind: 'touchdown',
        label: 'TOUCHDOWN',
      })
    );

    expect(screen.getByTestId('big-word-band').style.transform).toBe('scaleX(1.000)');
    expect(screen.getByTestId('big-word-text').style.opacity).toBe('1');
    expect(screen.getByTestId('big-word').style.opacity).toBe('1');
    expect(screen.queryByTestId('end-zone-light')).not.toBeInTheDocument();

    advance(1900);
    expect(screen.getByTestId('big-word').style.opacity).toBe('1');

    advance(100);
    expect(screen.queryByTestId('big-word')).not.toBeInTheDocument();
    expect(screen.getByTestId('replay-trail')).toHaveAttribute('opacity', '0.6');
  });

  it('shows FINAL at once, without moving', () => {
    stage(final);

    expect(screen.getByTestId('big-word-band').style.transform).toBe('scaleX(1.000)');
    expect(screen.getByTestId('big-word-text').style.opacity).toBe('1');
    expect(screen.getByTestId('big-word')).toHaveTextContent('FINAL');
  });
});

// The game ended with the last play's replay and nothing on the field said it was over
describe('ReplayStage, the end of the game', () => {
  it('writes FINAL over the score, the team ahead first, in the neutral band', () => {
    stage(final);
    advance(600);

    expect(screen.getByTestId('big-word')).toHaveTextContent('FINAL');
    expect(screen.getByTestId('big-word-line')).toHaveTextContent('CHI 21 – 17 TB');
    expect(screen.getByTestId('big-word-band').style.backgroundColor).toBe('rgba(15, 5, 5, 0.9)');
    expect(screen.queryByTestId('replay-badge')).not.toBeInTheDocument();
  });

  it('keeps FINAL on the field once its replay is over', () => {
    stage(final);
    advance(10_000);

    expect(screen.getByTestId('big-word').style.opacity).toBe('1');
    expect(screen.getByTestId('big-word')).toHaveTextContent('FINAL');
  });
});
