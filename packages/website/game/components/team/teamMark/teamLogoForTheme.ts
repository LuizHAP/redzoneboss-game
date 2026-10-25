const TEAM_LOGOS = '/teamLogos/';

// Every logo the site serves has a version drawn for dark backgrounds beside it, in dark/.
export function teamLogoForTheme(logoUrl: string, dark: boolean): string {
  return dark && logoUrl.startsWith(TEAM_LOGOS)
    ? `${TEAM_LOGOS}dark/${logoUrl.slice(TEAM_LOGOS.length)}`
    : logoUrl;
}
