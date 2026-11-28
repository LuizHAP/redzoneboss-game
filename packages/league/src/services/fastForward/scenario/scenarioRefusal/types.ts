export type ScenarioRefusal =
  | { kind: 'unreachable'; reason: string }
  | { kind: 'reached'; message: string };
