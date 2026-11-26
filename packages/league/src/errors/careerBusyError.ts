export class CareerBusyError extends Error {
  constructor() {
    super('An admin is fast-forwarding this career');
    this.name = 'CareerBusyError';
  }
}
