import type { HubGame, HubSeason } from '@endzone/shared/types/hub';
import type { PlayoffFinish } from '@endzone/shared/types/season';

export interface PlayoffChoicesInput {
  season: Pick<HubSeason, 'status'>;
  teamId: string;
  /** The team's game of the current week, if it has one. */
  game: HubGame | null;
  playoff: { seed: number | null; finish: PlayoffFinish | null };
}
