export type ConferenceCode = 'AFC' | 'NFC';

export interface LeagueIdentity {
  leagueName: string;
  leagueShortName: string;
  conferenceNames: Record<ConferenceCode, string>;
  conferenceFullNames: Record<ConferenceCode, string>;
  finalGameName: string;
}
