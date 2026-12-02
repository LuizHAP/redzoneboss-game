export interface CreatedLeague {
  groupId: string;
  code: string;
  name: string;
}

export interface TakenClub {
  leagueStatus: 'lobby' | 'running';
}

export interface StartedLeague {
  week: 1;
  deadlineAt: string;
}

export type ReadySet =
  | { ready: boolean; closed: boolean }
  | { needsConfirmation: true; againstHuman: boolean };

export interface SwitchedWorld {
  world: 'league' | 'solo';
}
