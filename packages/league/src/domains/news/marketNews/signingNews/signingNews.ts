import { startsAtPosition } from '../../../market/startsAtPosition/startsAtPosition';
import type { BuiltNews } from '../../types';
import { MAX_SIGNING_NEWS, SIGNING_MIN_RATING } from '../marketNewsThresholds';
import { marketImportance, marketRating } from '../marketRating/marketRating';
import { fullName, marketRow, nickname, yearsPhrase } from '../marketText/marketText';
import type { ActiveRatings, MarketTeam, SigningMove } from '../types';

export interface SigningNewsInput {
  seasonId: string;
  week: number;
  moves: SigningMove[];
  activeBefore: ActiveRatings;
  players: Map<string, string>;
  teams: Map<string, MarketTeam>;
}

// Each active signing raises the bar for the next one of the same team and position.
function relevantMoves(moves: SigningMove[], activeBefore: ActiveRatings): SigningMove[] {
  const ratings = new Map<string, number[]>();
  const relevant: SigningMove[] = [];
  for (const move of moves) {
    if (move.squad !== 'active') continue;
    const key = `${move.teamId}:${move.position}`;
    const teamRatings = ratings.get(key) ?? activeBefore.get(move.teamId)?.[move.position] ?? [];
    if (
      marketRating(move.position, move.overall) >= SIGNING_MIN_RATING &&
      startsAtPosition(move.position, move.overall, teamRatings)
    ) {
      relevant.push(move);
    }
    ratings.set(key, [...teamRatings, move.overall]);
  }
  return relevant;
}

export function signingNews(input: SigningNewsInput): BuiltNews[] {
  const ranked = relevantMoves(input.moves, input.activeBefore).sort(
    (a, b) =>
      marketRating(b.position, b.overall) - marketRating(a.position, a.overall) ||
      a.playerId.localeCompare(b.playerId)
  );
  const news: BuiltNews[] = [];
  for (const move of ranked) {
    const name = input.players.get(move.playerId);
    const nick = nickname(input.teams, move.teamId);
    if (name === undefined || nick === null || fullName(input.teams, move.teamId) === null)
      continue;
    news.push(
      marketRow(input.seasonId, input.week, `signing:${move.playerId}:${move.teamId}`, {
        importance: marketImportance(marketRating(move.position, move.overall)),
        title: `${nick} sign free agent ${name}`,
        body: `${move.position}, ${move.overall} OVR, signed for ${yearsPhrase(move.years)}.`,
        teamIds: [move.teamId],
        playerIds: [move.playerId],
      })
    );
    if (news.length === MAX_SIGNING_NEWS) break;
  }
  return news;
}
