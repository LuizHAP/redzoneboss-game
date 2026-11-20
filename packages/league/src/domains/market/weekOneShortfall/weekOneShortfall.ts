import { MINIMUM_ACTIVE } from '../marketThresholds/marketThresholds';

const REQUIRED_POSITIONS = ['QB', 'K', 'P'];

export interface WeekOneShortfall {
  missing: string[];
  active: number;
}

// The release rule keeps these during the season; unrenewed contracts can break them in the offseason.
export function weekOneShortfall(activePositions: string[]): WeekOneShortfall | null {
  const missing = REQUIRED_POSITIONS.filter((position) => !activePositions.includes(position));
  if (missing.length === 0 && activePositions.length >= MINIMUM_ACTIVE) return null;
  return { missing, active: activePositions.length };
}

export function shortfallMessage({ missing, active }: WeekOneShortfall): string {
  const needs = [
    ...(active < MINIMUM_ACTIVE ? [`${MINIMUM_ACTIVE} active players (you have ${active})`] : []),
    ...(missing.length > 0 ? [`a ${missing.join(', a ')}`] : []),
  ];
  return `Your roster is not ready for week 1: it needs ${needs.join(' and ')}. Sign free agents in the Market.`;
}
