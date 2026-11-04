import type { RosterEntry } from '../realRosters/types';

import { formatSqlValue } from '@/db/referenceData/formatSqlValue';

export interface PlayerPhoto {
  id: string;
  photoUrl: string;
}

export function playerPhotosOf(entries: RosterEntry[]): PlayerPhoto[] {
  const photos = new Map<string, string>();
  for (const entry of entries) {
    const link = entry.source.headshot_url;
    if (link !== undefined && link.trim() !== '') photos.set(entry.id, link.trim());
  }
  return [...photos]
    .map(([id, photoUrl]) => ({ id, photoUrl }))
    .sort((a, b) => a.id.localeCompare(b.id));
}

export function buildPlayerPhotosSql(photos: PlayerPhoto[]): string {
  const values = photos
    .map((photo) => `  (${formatSqlValue(photo.id)}, ${formatSqlValue(photo.photoUrl)})`)
    .join(',\n');
  return [
    'UPDATE "players" SET "photo_url" = "photos"."photo_url", "updated_at" = now()::text',
    `FROM (VALUES\n${values}\n) AS "photos" ("id", "photo_url")`,
    'WHERE "players"."id" = "photos"."id";',
    '',
  ].join('\n');
}
