import type { Player } from '@endzone/database/schema/players';

export interface TeamRoster {
  all: Player[];
  active: Player[];
  inactive: Player[];
  injuredReserve: Player[];
  practiceSquad: Player[];
}
