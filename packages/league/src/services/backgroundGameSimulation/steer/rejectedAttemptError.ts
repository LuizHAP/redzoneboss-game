export class RejectedAttemptError extends Error {
  constructor() {
    super('The attempt did not end as needed');
  }
}
