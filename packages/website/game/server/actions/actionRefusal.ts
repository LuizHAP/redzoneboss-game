import type { ActionFailure, RefusalError } from './types';

// Thrown by a change to refuse with an answer the screen acts on, instead of a failure.
export class ActionRefusal extends Error {
  constructor(
    readonly error: RefusalError,
    readonly reason?: string
  ) {
    super(reason ?? error);
    this.name = 'ActionRefusal';
  }

  toFailure(): ActionFailure {
    return this.reason === undefined
      ? { ok: false, error: this.error }
      : { ok: false, error: this.error, message: this.reason };
  }
}
