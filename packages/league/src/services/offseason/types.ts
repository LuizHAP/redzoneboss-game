export interface NextSeason {
  seasonId: string;
  year: number;
  seasonNumber: number;
  // False when the season already existed: a repeated request writes nothing.
  opened: boolean;
  // The coach's players whose contract ended without a renewal and went to free agency.
  playersLeft: number;
}
