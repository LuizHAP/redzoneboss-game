interface SkillCandidate {
  id: string;
  position: string;
  overallRating: number;
}

// The quarterback and the top five backs and receivers a team's live plays choose among.
export function skillGroupsOf(players: SkillCandidate[]): {
  qb: string | undefined;
  rbs: string[];
  wrs: string[];
} {
  const quarterbacks = players.filter((p) => p.position === 'QB');
  const backs = players.filter((p) => p.position === 'RB' || p.position === 'FB');
  const receivers = players.filter((p) => p.position === 'WR' || p.position === 'TE');
  const best = quarterbacks.reduce<SkillCandidate | null>(
    (top, p) => (p.overallRating > (top?.overallRating ?? 0) ? p : top),
    null
  );
  const topFive = (list: SkillCandidate[]) =>
    list
      .sort((a, b) => b.overallRating - a.overallRating)
      .slice(0, 5)
      .map((p) => p.id);
  return { qb: best?.id, rbs: topFive(backs), wrs: topFive(receivers) };
}
