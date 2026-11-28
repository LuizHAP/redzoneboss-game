import type { BuiltNews } from '../../types';
import { marketImportance, marketRating } from '../marketRating/marketRating';
import { fullName, marketRow, nickname, playerList } from '../marketText/marketText';
import type { MarketPlayerFact, MarketTeam, TradeSide } from '../types';

export interface TradeNewsInput {
  seasonId: string;
  week: number;
  tradeId: string;
  coachTeamId: string;
  otherTeamId: string;
  coach: TradeSide;
  other: TradeSide;
  teams: Map<string, MarketTeam>;
}

function best(players: MarketPlayerFact[]): MarketPlayerFact | undefined {
  return [...players].sort(
    (a, b) =>
      marketRating(b.position, b.overall) - marketRating(a.position, a.overall) ||
      a.playerId.localeCompare(b.playerId)
  )[0];
}

export function tradeNews(input: TradeNewsInput): BuiltNews | null {
  const { teams, coach, other } = input;
  const coachNick = nickname(teams, input.coachTeamId);
  const otherNick = nickname(teams, input.otherTeamId);
  const coachFull = fullName(teams, input.coachTeamId);
  const otherFull = fullName(teams, input.otherTeamId);
  const coachBest = best(coach.received);
  const otherBest = best(other.received);
  if (coachNick === null || otherNick === null || coachFull === null || otherFull === null) {
    return null;
  }
  if (coachBest === undefined || otherBest === undefined) return null;

  const coachCity = teams.get(input.coachTeamId)!.city;
  const otherCity = teams.get(input.otherTeamId)!.city;
  const rest = [...coach.received, ...other.received].filter(
    (p) => p.playerId !== coachBest.playerId && p.playerId !== otherBest.playerId
  );
  const moved = [coachBest, otherBest, ...rest];
  const top = Math.max(...moved.map((p) => marketRating(p.position, p.overall)));
  return marketRow(input.seasonId, input.week, `trade:${input.tradeId}`, {
    importance: marketImportance(top),
    title: `${coachNick} and ${otherNick} swap stars: ${coachCity} gets ${coachBest.name}, ${otherCity} gets ${otherBest.name}`,
    body: `${coachFull} receive ${playerList([coachBest, ...coach.received.filter((p) => p !== coachBest)])}. ${otherFull} receive ${playerList([otherBest, ...other.received.filter((p) => p !== otherBest)])}.`,
    teamIds: [input.coachTeamId, input.otherTeamId],
    playerIds: moved.map((p) => p.playerId),
  });
}
