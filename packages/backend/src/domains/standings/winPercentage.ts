/** Share of games won, a tie counting as half a win as in the NFL: 0 to 1, and 0 before a game. */
export function winPercentage(wins: number, losses: number, ties: number): number {
  const games = wins + losses + ties;
  return games > 0 ? (wins + ties / 2) / games : 0;
}
