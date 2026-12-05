import type { SceneBadge, WordPart } from './replayTypes';

export function badgeParts(badge: SceneBadge): WordPart[] {
  if (badge.parts) return badge.parts;
  if (badge.withAbbreviation && badge.team) return [{ team: badge.team }, ` ${badge.label}`];
  return [badge.label];
}
