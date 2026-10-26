export interface NextSeason {
  seasonId: string;
  year: number;
  seasonNumber: number;
  // False when the season already existed: a repeated request writes nothing.
  opened: boolean;
}
