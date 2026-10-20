export interface ActionAnswer {
  ok: boolean;
  error?: string;
  message?: string;
  data?: { nextSnap?: number; gameState?: { isCompleted?: boolean } };
}

export interface TimedAnswer {
  ms: number;
  answer: ActionAnswer;
}

export type ActionIds = Record<'kickoff' | 'playSnap' | 'finishGame', string>;
