import type { MarkKind } from '@game/lib/gamePlay/replayTypes';

const AMBER = '#fbbf24';
const CROSS = 'M-6,-6L6,6M6,-6L-6,6';

/** Short strokes around the center, `count` of them from `inner` to `outer` px out. */
function rays(count: number, inner: number, outer: number): string {
  return Array.from({ length: count }, (_, i) => {
    const angle = (i * 2 * Math.PI) / count;
    const [cos, sin] = [Math.cos(angle), Math.sin(angle)];
    return `M${(inner * cos).toFixed(1)},${(inner * sin).toFixed(1)}L${(outer * cos).toFixed(1)},${(outer * sin).toFixed(1)}`;
  }).join('');
}

const STAR = rays(8, 6, 13);
const KICK = rays(6, 4, 9);

export interface MarkShapeProps {
  kind: MarkKind;
  color: string;
  /** Milliseconds since the mark came in: the rays at a kick fade out */
  age: number;
}

/**
 * A mark on the path, centered on 0,0: the catch, a change of possession, a pass no one caught, a
 * sack, the kick, a ball at rest, a kick through the posts.
 */
export function MarkShape({ kind, color, age }: MarkShapeProps) {
  switch (kind) {
    case 'catch':
      return <circle r={5.5} fill="#ffffff" stroke={color} strokeWidth={2.5} />;
    case 'swap':
      return (
        <>
          <circle r={9} fill="none" stroke="#ffffff" strokeWidth={6} />
          <circle r={9} fill="none" stroke={color} strokeWidth={3} />
        </>
      );
    case 'x':
      return (
        <>
          <path d={CROSS} stroke="rgba(0,0,0,0.55)" strokeWidth={6} strokeLinecap="round" />
          <path d={CROSS} stroke="#ffffff" strokeWidth={2.8} strokeLinecap="round" />
        </>
      );
    case 'star':
      return (
        <>
          <path d={STAR} stroke="#ffffff" strokeWidth={5.5} strokeLinecap="round" />
          <path d={STAR} stroke={color} strokeWidth={2.6} strokeLinecap="round" />
        </>
      );
    case 'rays':
      return (
        <path
          d={KICK}
          stroke="#ffffff"
          strokeWidth={2.2}
          strokeLinecap="round"
          opacity={1 - Math.min(0.7, Math.max(0, age / 500))}
        />
      );
    case 'rest':
      return <circle r={9} fill="none" stroke="#ffffff" strokeWidth={2} strokeDasharray="3 3" />;
    case 'posts':
      return (
        <>
          <circle r={15} fill="none" stroke={AMBER} strokeWidth={3.5} />
          <circle r={15} fill="none" stroke="#ffffff" strokeWidth={1} opacity={0.8} />
        </>
      );
  }
}
