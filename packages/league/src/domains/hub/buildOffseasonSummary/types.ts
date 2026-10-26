import type { HubOffseasonPlayer } from '@endzone/shared/types/hub';

export interface OffseasonRow {
  player: HubOffseasonPlayer;
  ratingBefore: number;
  ratingAfter: number;
  retired: boolean;
  // Years in the league, for a retiree's line.
  seasons: number;
  rookie: (HubOffseasonPlayer & { isStarter: boolean; depth: number | null }) | null;
}
