export type SignupAnswer = { ok: true } | { ok: false; code: string };

export interface SignupBurstTally {
  attempted: number;
  accepted: number;
  refusedByCode: Record<string, number>;
  /** 1-based attempt number of the first refusal. */
  firstRefusalAt: number | null;
  /** Counted in auth.users by the run's email prefix. */
  accountsCreated: number;
}

export interface SignupBurstOptions {
  count: number;
  expectRefusal: boolean;
  keep: boolean;
}
