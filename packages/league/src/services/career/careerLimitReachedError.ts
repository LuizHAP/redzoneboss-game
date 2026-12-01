import type { CareerLimitScope } from './types';

export class CareerLimitReachedError extends Error {
  constructor(
    readonly scope: CareerLimitScope,
    readonly retryAt: Date
  ) {
    super(`Career start limit reached (${scope})`);
    this.name = 'CareerLimitReachedError';
  }
}
