import { toRgb } from './readableTeamColor';

/** The grass the replay draws on */
const GRASS = '#2b6631';
/** Closer to the grass than this, a color reads as part of it: GB's green, CHI's navy */
const FAINT_ON_GRASS = 70;
/** The second color replaces the first only when it stands out clearly more */
const BETTER_BY = 10;

function toLab(hex: string): [number, number, number] {
  const [r, g, b] = toRgb(hex).map((c) => {
    const s = c / 255;
    return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  }) as [number, number, number];
  const f = (t: number) => (t > 0.008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116);
  const x = f((0.4124 * r + 0.3576 * g + 0.1805 * b) / 0.95047);
  const y = f(0.2126 * r + 0.7152 * g + 0.0722 * b);
  const z = f((0.0193 * r + 0.1192 * g + 0.9505 * b) / 1.08883);
  return [116 * y - 16, 500 * (x - y), 200 * (y - z)];
}

/** How far a color stands from the grass, as the eye tells colors apart (CIE76). */
export function distanceFromGrass(hex: string): number {
  const [l, a, b] = toLab(hex);
  const [gl, ga, gb] = toLab(GRASS);
  return Math.hypot(l - gl, a - ga, b - gb);
}

/**
 * A team's color for what the replay draws on the grass: its main color, or its second when the
 * main one blends into the field and the second stands out more.
 */
export function fieldColor(primaryColor: string, secondaryColor: string): string {
  const main = distanceFromGrass(primaryColor);
  return main < FAINT_ON_GRASS && distanceFromGrass(secondaryColor) >= main + BETTER_BY
    ? secondaryColor
    : primaryColor;
}
