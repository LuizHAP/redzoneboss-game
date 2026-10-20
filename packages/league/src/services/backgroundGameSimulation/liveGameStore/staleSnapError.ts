export class StaleSnapError extends Error {
  constructor(readonly currentSnap: number) {
    super(`Stale snap: the game is at snap ${currentSnap}`);
    this.name = 'StaleSnapError';
  }
}
