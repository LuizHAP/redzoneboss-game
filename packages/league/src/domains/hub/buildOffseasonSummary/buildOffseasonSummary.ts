import type { HubOffseasonSummary, HubRatingChange } from '@endzone/shared/types/hub';

import type { OffseasonRow } from './types';

const LIST_SIZE = 3;

function slotOf(rookie: NonNullable<OffseasonRow['rookie']>): string {
  return rookie.isStarter
    ? `starting ${rookie.position}`
    : `${rookie.position}${rookie.depth ?? ''}`;
}

function ratingChange(row: OffseasonRow): HubRatingChange {
  return { player: row.player, before: row.ratingBefore, after: row.ratingAfter };
}

// What the offseason did to the player's team, for the new season's Central.
export function buildOffseasonSummary(
  year: number,
  rows: OffseasonRow[]
): HubOffseasonSummary | null {
  if (rows.length === 0) return null;
  const stayed = rows.filter((row) => !row.retired);
  const delta = (row: OffseasonRow) => row.ratingAfter - row.ratingBefore;
  return {
    year,
    retirements: rows
      .filter((row) => row.retired && row.rookie !== null)
      .map((row) => ({
        player: row.player,
        seasons: row.seasons,
        replacedBy: row.rookie!,
        slot: slotOf(row.rookie!),
      })),
    risers: stayed
      .filter((row) => delta(row) > 0)
      .sort((a, b) => delta(b) - delta(a) || b.ratingAfter - a.ratingAfter)
      .slice(0, LIST_SIZE)
      .map(ratingChange),
    fallers: stayed
      .filter((row) => delta(row) < 0)
      .sort((a, b) => delta(a) - delta(b) || b.ratingBefore - a.ratingBefore)
      .slice(0, LIST_SIZE)
      .map(ratingChange),
  };
}
