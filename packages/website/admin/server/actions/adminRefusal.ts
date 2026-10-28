// Thrown by an admin change to turn the request down with an answer the screen shows.
export class AdminRefusal extends Error {
  constructor(
    readonly error: 'invalid_input' | 'not_allowed' | 'confirm_owner',
    message: string
  ) {
    super(message);
    this.name = 'AdminRefusal';
  }
}
