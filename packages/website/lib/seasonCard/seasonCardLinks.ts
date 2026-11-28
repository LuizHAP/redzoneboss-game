import type { SeasonCardFormat } from '@endzone/shared/types/seasonCard';

const FILE_SUFFIX: Record<SeasonCardFormat, string> = { square: 'quadrado', story: 'stories' };

export function seasonCardPath(id: string): string {
  return `/card/${id}`;
}

export function seasonCardImagePath(id: string, format: SeasonCardFormat): string {
  return `/card/${id}/image/${format}`;
}

export function seasonCardShareQuery(year: number): string {
  return `utm_source=card&utm_medium=share&utm_campaign=season-${year}`;
}

export function seasonCardShareUrl(origin: string, id: string, year: number): string {
  return `${origin}${seasonCardPath(id)}?${seasonCardShareQuery(year)}`;
}

export function seasonCardPlayHref(gameOpen: boolean, year: number): string {
  return `${gameOpen ? '/play' : '/'}?${seasonCardShareQuery(year)}`;
}

export function seasonCardFileName(year: number, format: SeasonCardFormat): string {
  return `redzone-boss-temporada-${year}-${FILE_SUFFIX[format]}.png`;
}
