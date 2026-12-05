export interface DemoTeamEntry {
  id: string;
  name: string;
  city: string;
  abbreviation: string;
  primaryColor: string;
  secondaryColor: string;
}

export interface DemoTeamsFile {
  homeTeam: DemoTeamEntry;
  awayTeam: DemoTeamEntry;
  stadium: { id: string; name: string; city: string };
}
