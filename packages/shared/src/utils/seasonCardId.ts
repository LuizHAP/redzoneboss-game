const SEASON_CARD_ID = /^[A-Za-z0-9_-]{22}$/;

export function isSeasonCardId(value: string): boolean {
  return SEASON_CARD_ID.test(value);
}
