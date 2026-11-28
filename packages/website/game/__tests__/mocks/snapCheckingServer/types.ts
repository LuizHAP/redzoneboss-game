export type ScriptedPlay = 'routine' | 'highlight' | 'score' | 'kick' | 'fourthDown' | 'failure';

export interface SnapRequestRecord {
  action: 'kickoff' | 'playSnap';
  snap: number | undefined;
  playType?: string;
  tacticalDecision?: string;
  at: number;
}

export interface SnapInput {
  snap?: number;
  playType?: string;
  tacticalDecision?: string;
  receivingTeam?: 'home' | 'away';
}

export interface Situation {
  homeScore: number;
  awayScore: number;
  possession: 'home' | 'away';
  down: number;
  distance: number;
  yardLine: number;
}

export type ServerAnswer =
  | { ok: true; data: object }
  | { ok: false; error: string; message?: string; currentSnap?: number };
