import type { LeagueIdentity } from './types';

// The values the league_identity migration inserts.
export const REAL_LEAGUE_IDENTITY: LeagueIdentity = {
  leagueName: 'NFL',
  leagueShortName: 'NFL',
  conferenceNames: { AFC: 'AFC', NFC: 'NFC' },
  conferenceFullNames: {
    AFC: 'American Football Conference',
    NFC: 'National Football Conference',
  },
  finalGameName: 'Super Bowl',
};
