import type { ActionFailure, RefusalError } from './types';

// Thrown by a change to refuse with an answer the screen acts on, instead of a failure.
export class ActionRefusal extends Error {
  constructor(
    readonly error: RefusalError,
    readonly reason?: string,
    readonly currentSnap?: number,
    readonly code?: string
  ) {
    super(reason ?? error);
    this.name = 'ActionRefusal';
  }

  toFailure(): ActionFailure {
    return {
      ok: false,
      error: this.error,
      ...(this.reason === undefined ? {} : { message: this.reason }),
      ...(this.currentSnap === undefined ? {} : { currentSnap: this.currentSnap }),
      ...(this.code === undefined ? {} : { code: this.code }),
    };
  }
}
