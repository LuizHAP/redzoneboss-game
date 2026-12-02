import { useOptionalCareer } from '@game/lib/career/careerProvider';

// The clubs of the friends league that a human coaches, by team id, other than the player's own.
// Empty outside a league and outside a career page.
export function useHumanClubs(): Record<string, string> {
  const league = useOptionalCareer()?.snapshot?.league;
  if (league === undefined || league === null) return {};
  return Object.fromEntries(
    league.seats.flatMap((seat) =>
      seat.teamId === null || seat.you ? [] : [[seat.teamId, seat.username] as const]
    )
  );
}
