export class CareerAlreadyActiveError extends Error {
  constructor() {
    super('The player already has an active career');
  }
}
