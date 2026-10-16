import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { ReplayMarks } from './replayMarks';

import type { MarkKind, ReplayScene } from '@game/lib/gamePlay/replayTypes';

const KINDS: MarkKind[] = ['catch', 'swap', 'x', 'star', 'rays', 'rest', 'posts'];

const scene: ReplayScene = {
  attacksRight: true,
  segments: [],
  marks: KINDS.map((kind) => ({ kind, at: { yard: 40, lane: 0.5 }, time: 500, team: 'away' })),
  stop: 500,
  badge: { label: '', team: null, withAbbreviation: false },
  dimBall: false,
  lights: [],
  word: null,
};

const marksAt = (time: number) =>
  render(
    <svg>
      <ReplayMarks
        scene={scene}
        time={time}
        size={{ width: 1200, height: 260 }}
        scale={1}
        colorOf={() => '#ffffff'}
        fieldColorOf={(team) => (team === 'away' ? '#0b162a' : '#d50a0a')}
      />
    </svg>
  );

describe('ReplayMarks', () => {
  it('shows no mark before the ball reaches it', () => {
    marksAt(499);
    expect(screen.queryByTestId(/replay-mark/)).not.toBeInTheDocument();
  });

  it('brings each mark in over 160 ms, at its spot', () => {
    marksAt(580);

    for (const kind of KINDS) {
      const mark = screen.getByTestId(`replay-mark-${kind}`);
      expect(Number(mark.getAttribute('opacity'))).toBeCloseTo(0.875);
      expect(mark.getAttribute('transform')).toMatch(/^translate\(500\.0,130\.0\)/);
    }
  });

  it('closes the ring at the posts in, and grows the others up to full size', () => {
    marksAt(700);

    expect(screen.getByTestId('replay-mark-posts').getAttribute('transform')).toContain(
      'scale(1.000)'
    );
    expect(screen.getByTestId('replay-mark-catch').getAttribute('transform')).toContain(
      'scale(1.000)'
    );
    marksAt(500);
    expect(screen.getAllByTestId('replay-mark-posts')[1]!.getAttribute('transform')).toContain(
      'scale(1.600)'
    );
  });

  it("draws the catch, the change of possession and the sack in the team's color", () => {
    const { container } = marksAt(700);
    const strokes = (kind: MarkKind) =>
      [...screen.getByTestId(`replay-mark-${kind}`).children].map((c) => c.getAttribute('stroke'));

    expect(strokes('catch')).toEqual(['#0b162a']);
    expect(strokes('swap')).toEqual(['#ffffff', '#0b162a']);
    expect(strokes('star')).toEqual(['#ffffff', '#0b162a']);
    expect(strokes('posts')[0]).toBe('#fbbf24');
    expect(container.querySelector('[data-testid="replay-mark-rest"] circle')).toHaveAttribute(
      'stroke-dasharray',
      '3 3'
    );
  });
});
