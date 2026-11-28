import type { NewsPlayer } from '@endzone/shared/types/news';

export type TitleSegment =
  | { kind: 'text'; text: string }
  | { kind: 'player'; text: string; playerId: string };

export function splitTitleByPlayers(title: string, players: NewsPlayer[]): TitleSegment[] {
  const segments: TitleSegment[] = [];
  let cursor = 0;
  for (const player of players) {
    const at = title.indexOf(player.name, cursor);
    if (at < 0) continue;
    if (at > cursor) segments.push({ kind: 'text', text: title.slice(cursor, at) });
    segments.push({ kind: 'player', text: player.name, playerId: player.id });
    cursor = at + player.name.length;
  }
  const first = players[0];
  if (segments.length === 0 && first) {
    return [{ kind: 'player', text: title, playerId: first.id }];
  }
  if (cursor < title.length) segments.push({ kind: 'text', text: title.slice(cursor) });
  return segments;
}
