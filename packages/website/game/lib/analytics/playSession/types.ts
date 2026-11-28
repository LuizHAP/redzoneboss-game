export interface PlaySession {
  startedAt: number;
  lastActivityAt: number;
  gamesStarted: Set<string>;
  gamesFinished: Set<string>;
}

export type PlaySessionEnd = 'leave' | 'idle';
