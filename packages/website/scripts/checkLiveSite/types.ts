export interface LiveExpectation {
  path: string;
  expected: number;
}

export interface LiveResult extends LiveExpectation {
  ok: boolean;
  status?: number;
  error?: string;
}

export interface CheckLiveSiteOptions {
  fetch?: typeof fetch;
  wait?: (ms: number) => Promise<void>;
  attempts?: number;
}
