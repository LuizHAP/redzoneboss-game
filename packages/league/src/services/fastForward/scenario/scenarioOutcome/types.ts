export type ScenarioOutcome =
  | { kind: 'continue' }
  | { kind: 'reached' }
  | { kind: 'failed'; reason: string };
