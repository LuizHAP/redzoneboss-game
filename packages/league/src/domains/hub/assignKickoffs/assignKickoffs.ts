import type { HubKickoff } from '@endzone/shared/types/hub';

import { kickoffOf, slotsFor } from './kickoffSlots';

interface KickoffGame {
  id: string;
  week: number;
  scheduledDate: string;
}

export function assignKickoffs(games: KickoffGame[]): Map<string, HubKickoff> {
  const byWeek = new Map<number, KickoffGame[]>();
  for (const game of games) {
    byWeek.set(game.week, [...(byWeek.get(game.week) ?? []), game]);
  }
  const kickoffs = new Map<string, HubKickoff>();
  for (const weekGames of byWeek.values()) {
    const slots = slotsFor(weekGames.length);
    [...weekGames]
      .sort((a, b) => a.id.localeCompare(b.id))
      .forEach((game, index) => {
        const slot = slots[index];
        if (slot) kickoffs.set(game.id, kickoffOf(game.scheduledDate, slot));
      });
  }
  return kickoffs;
}
