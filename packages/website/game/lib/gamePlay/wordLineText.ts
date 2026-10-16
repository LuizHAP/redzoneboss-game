import type { TeamSide, WordPart } from './replayTypes';

/** A big word's line as it reads, each team in its abbreviation. */
export function wordLineText(
  parts: WordPart[],
  abbreviationOf: (team: TeamSide) => string | undefined
): string {
  return parts
    .map((part) => (typeof part === 'string' ? part : (abbreviationOf(part.team) ?? '')))
    .join('');
}
