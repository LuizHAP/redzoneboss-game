/** WCAG AA for normal text */
const MIN_CONTRAST = 4.5;

/** The hardest surface of each theme: the light theme's muted panel, the dark theme's */
export const THEME_SURFACES = { light: '#f0f0f0', dark: '#262626' } as const;

type Rgb = [number, number, number];

export function toRgb(hex: string): Rgb {
  const value = hex.replace('#', '');
  const full = value.length === 3 ? [...value].map((c) => c + c).join('') : value;
  return [0, 2, 4].map((i) => parseInt(full.slice(i, i + 2), 16)) as Rgb;
}

function toHex([r, g, b]: Rgb): string {
  return `#${[r, g, b].map((c) => Math.round(c).toString(16).padStart(2, '0')).join('')}`.toUpperCase();
}

function luminance(hex: string): number {
  const [r, g, b] = toRgb(hex).map((c) => {
    const s = c / 255;
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  }) as Rgb;
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

export function contrastRatio(a: string, b: string): number {
  const [light, dark] = [luminance(a), luminance(b)].sort((x, y) => y - x) as [number, number];
  return (light + 0.05) / (dark + 0.05);
}

function toHsl([r, g, b]: Rgb): [number, number, number] {
  const [rs, gs, bs] = [r / 255, g / 255, b / 255];
  const max = Math.max(rs, gs, bs);
  const min = Math.min(rs, gs, bs);
  const l = (max + min) / 2;
  if (max === min) return [0, 0, l];
  const d = max - min;
  const s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
  const h =
    max === rs
      ? ((gs - bs) / d + (gs < bs ? 6 : 0)) / 6
      : max === gs
        ? ((bs - rs) / d + 2) / 6
        : ((rs - gs) / d + 4) / 6;
  return [h, s, l];
}

function fromHsl([h, s, l]: [number, number, number]): Rgb {
  if (s === 0) return [l * 255, l * 255, l * 255];
  const q = l < 0.5 ? l * (1 + s) : l + s - l * s;
  const p = 2 * l - q;
  const channel = (t: number) => {
    const u = t < 0 ? t + 1 : t > 1 ? t - 1 : t;
    if (u < 1 / 6) return p + (q - p) * 6 * u;
    if (u < 1 / 2) return q;
    if (u < 2 / 3) return p + (q - p) * (2 / 3 - u) * 6;
    return p;
  };
  return [channel(h + 1 / 3) * 255, channel(h) * 255, channel(h - 1 / 3) * 255];
}

/** `top` laid over `bottom` at `alpha` opacity */
export function mixColors(top: string, bottom: string, alpha: number): string {
  const [t, b] = [toRgb(top), toRgb(bottom)];
  return toHex(t.map((c, i) => c * alpha + b[i]! * (1 - alpha)) as Rgb);
}

/**
 * A team's color as a text color that reads at 4.5:1 on the surface behind it: the team's own hue,
 * lightened on a dark surface or darkened on a light one only as far as needed. `tint` is the
 * opacity at which the team's own color is laid over that surface behind the text.
 */
export function readableTeamColor(
  color: string,
  surface: 'light' | 'dark' | string,
  tint = 0,
  minContrast = MIN_CONTRAST
): string {
  const base = surface === 'light' || surface === 'dark' ? THEME_SURFACES[surface] : surface;
  const background = tint > 0 ? mixColors(color, base, tint) : base;
  if (contrastRatio(color, background) >= minContrast) return color;

  const [h, s, l] = toHsl(toRgb(color));
  const lighten = luminance(background) < 0.18;
  for (let step = 1; step <= 100; step++) {
    const lightness = lighten ? Math.min(1, l + step / 100) : Math.max(0, l - step / 100);
    const candidate = toHex(fromHsl([h, s, lightness]));
    if (contrastRatio(candidate, background) >= minContrast) return candidate;
  }
  return lighten ? '#FFFFFF' : '#000000';
}
