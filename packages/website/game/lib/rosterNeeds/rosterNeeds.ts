import type { RosterNeed, RosterNeedKind, WeekOneRoster } from '@endzone/shared/types/rosterNeeds';

export const NEED_ORDER: Record<RosterNeedKind, number> = { week1: 0, starter: 1, backup: 2 };

export const NEED_CLASS: Record<RosterNeedKind, string> = {
  week1: 'bg-red-500/15 text-red-500',
  starter: 'bg-amber-500/15 text-amber-500',
  backup: 'bg-blue-500/15 text-blue-500',
};

const BADGE: Record<RosterNeedKind, (position: string) => string> = {
  week1: (position) => `Fills ${position}`,
  starter: (position) => `Starter ${position}`,
  backup: (position) => `Backup ${position}`,
};

const CHIP: Record<RosterNeedKind, string> = {
  week1: 'week 1',
  starter: 'starter',
  backup: 'backup',
};

export function needBadgeText(need: RosterNeed): string {
  return BADGE[need.kind](need.position);
}

export function needChipText(need: RosterNeed): string {
  return `${need.position} · ${CHIP[need.kind]}`;
}

export function needsByPosition(needs: RosterNeed[]): Map<string, RosterNeed> {
  return new Map(needs.map((need) => [need.position, need]));
}

export function weekOneText({ active, minimum, missing }: WeekOneRoster): string {
  const parts = [
    ...(active < minimum ? [`${minimum} active players (you have ${active})`] : []),
    ...(missing.length > 0 ? [`a ${missing.join(' and a ')}`] : []),
  ];
  return `Week 1 needs ${parts.join(' and ')}. Kickoff and Advance week wait until the roster has them.`;
}
