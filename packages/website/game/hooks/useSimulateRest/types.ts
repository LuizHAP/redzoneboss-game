export interface UseSimulateRestParams {
  totalWeeks: number;
  /** The season reached its end, or another tab moved it on: the Central reads it again. */
  onFinished: () => void;
}

export interface UseSimulateRestResult {
  simulateRest: (week: number) => Promise<void>;
  retry: () => Promise<void>;
  isSimulating: boolean;
  /** The round being played, while it runs. */
  progress: string;
  failure: string | null;
}

export type SimulateRestOutcome =
  | { kind: 'finished' }
  | { kind: 'failed'; week: number; message: string };
