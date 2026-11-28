import { readFile } from 'node:fs/promises';
import { join } from 'node:path';

import type { SeasonCardFont, SeasonCardFontWeight } from './types';

const FILES: [SeasonCardFont['name'], SeasonCardFontWeight, string][] = [
  ['Oswald', 500, 'oswald/Oswald-Medium.ttf'],
  ['Oswald', 600, 'oswald/Oswald-SemiBold.ttf'],
  ['Oswald', 700, 'oswald/Oswald-Bold.ttf'],
  ['Barlow', 400, 'barlow/Barlow-Regular.ttf'],
  ['Barlow', 500, 'barlow/Barlow-Medium.ttf'],
  ['Barlow', 600, 'barlow/Barlow-SemiBold.ttf'],
  ['Barlow', 700, 'barlow/Barlow-Bold.ttf'],
];

let loaded: Promise<SeasonCardFont[]> | null = null;

// The path is joined from the working directory so Next's output tracing ships the files with the
// route (next.config.ts lists them too). A failed load is not kept, so the next request reads again.
export function loadSeasonCardFonts(): Promise<SeasonCardFont[]> {
  loaded ??= Promise.all(
    FILES.map(async ([name, weight, file]) => ({
      name,
      weight,
      style: 'normal' as const,
      data: await readFile(join(process.cwd(), 'assets/fonts', file)),
    }))
  ).catch((error: unknown) => {
    loaded = null;
    throw error;
  });
  return loaded;
}
