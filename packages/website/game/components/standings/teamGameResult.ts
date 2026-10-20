interface TeamGameScore {
  status: string;
  teamScore: number;
  opponentScore: number;
}

const UNPLAYED_LABELS: Record<string, string> = {
  scheduled: 'Scheduled',
  postponed: 'Postponed',
};

// An unplayed game's scores are the table's zero defaults, not a tie.
export function teamGameScore(game: TeamGameScore): string | null {
  return game.status in UNPLAYED_LABELS ? null : `${game.teamScore}-${game.opponentScore}`;
}

export function teamGameResult(game: TeamGameScore): string {
  const score = teamGameScore(game);
  if (score === null) {
    return UNPLAYED_LABELS[game.status]!;
  }
  if (game.status === 'in_progress') {
    return `${score} Live`;
  }
  const outcome =
    game.teamScore > game.opponentScore ? 'W' : game.teamScore < game.opponentScore ? 'L' : 'T';
  return `${score} ${outcome}`;
}
