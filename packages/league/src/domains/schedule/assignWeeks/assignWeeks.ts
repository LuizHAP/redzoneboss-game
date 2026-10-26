import type { Random } from '../../offseason/types';
import { BYE_WEEKS, REGULAR_SEASON_WEEKS, type Matchup } from '../types';

interface Edge {
  a: string;
  b: string;
  matchup: Matchup | null;
}

const BYE_WEEK_PAIRS = [2, 2, 1, 2, 1, 2, 2, 1, 2, 1];

function shuffled<T>(items: T[], random: Random): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = random.nextInt(0, i);
    [copy[i], copy[j]] = [copy[j]!, copy[i]!];
  }
  return copy;
}

// A perfect matching of the week from the edges left, most constrained team first.
function matchWeek(teams: string[], edges: Edge[], forced: Edge[], random: Random): Edge[] | null {
  const taken = new Set(forced.flatMap((e) => [e.a, e.b]));
  const chosen: Edge[] = [...forced];
  const open = (e: Edge) => !taken.has(e.a) && !taken.has(e.b);
  const search = (): boolean => {
    const left = teams.filter((t) => !taken.has(t));
    if (left.length === 0) return true;
    let best: { team: string; options: Edge[] } | null = null;
    for (const team of left) {
      const options = edges.filter((e) => (e.a === team || e.b === team) && open(e));
      if (best === null || options.length < best.options.length) best = { team, options };
      if (options.length === 0) return false;
    }
    for (const edge of shuffled(best!.options, random).slice(0, 4)) {
      taken.add(edge.a).add(edge.b);
      chosen.push(edge);
      if (search()) return true;
      chosen.pop();
      taken.delete(edge.a);
      taken.delete(edge.b);
    }
    return false;
  };
  return search() ? chosen : null;
}

// Spreads the games over 18 weeks, one bye per team in weeks 5-14, or null when this draw got
// stuck; the caller draws again.
export function assignWeeks(
  teams: string[],
  matchups: Matchup[],
  random: Random
): Map<Matchup, number> | null {
  const order = shuffled(teams, random);
  const byes = new Map<number, Edge[]>();
  let next = 0;
  BYE_WEEK_PAIRS.forEach((pairs, i) => {
    const week = BYE_WEEKS.first + i;
    byes.set(
      week,
      Array.from({ length: pairs }, () => ({ a: order[next++]!, b: order[next++]!, matchup: null }))
    );
  });

  let edges: Edge[] = matchups.map((m) => ({ a: m.homeTeamId, b: m.awayTeamId, matchup: m }));
  const weeks = new Map<Matchup, number>();
  for (const week of shuffled(
    Array.from({ length: REGULAR_SEASON_WEEKS }, (_, i) => i + 1),
    random
  )) {
    const matching = matchWeek(teams, edges, byes.get(week) ?? [], random);
    if (matching === null) return null;
    for (const edge of matching) if (edge.matchup) weeks.set(edge.matchup, week);
    const used = new Set(matching);
    edges = edges.filter((e) => !used.has(e));
  }
  return weeks;
}
