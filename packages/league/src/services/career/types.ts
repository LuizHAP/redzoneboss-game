export interface ActiveCareer {
  id: string;
  teamId: string;
  seasonId: string;
}

export interface BaseSeason {
  id: string;
  year: number;
  name: string;
  totalWeeks: number;
}
