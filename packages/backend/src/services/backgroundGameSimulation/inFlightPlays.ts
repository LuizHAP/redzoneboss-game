// A play outlasts the tick interval whenever its database writes are slow. Tracking the play each
// game is running lets the next tick skip instead of playing that game again from the same state,
// and lets a stop wait for it.
export class InFlightPlays {
  private plays = new Map<string, Promise<void>>();

  has(gameId: string): boolean {
    return this.plays.has(gameId);
  }

  track(gameId: string, play: Promise<void>): void {
    this.plays.set(
      gameId,
      play.finally(() => this.plays.delete(gameId))
    );
  }

  async settle(gameIds: string[]): Promise<void> {
    await Promise.all(gameIds.flatMap((gameId) => this.plays.get(gameId) ?? []));
  }
}
