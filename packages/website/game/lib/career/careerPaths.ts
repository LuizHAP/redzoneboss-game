import { gamePaths } from '@game/navigation/gamePaths';

export const CAREER_PATHS = [
  gamePaths.dashboard,
  gamePaths.roster,
  gamePaths.schedule,
  gamePaths.standings,
  gamePaths.news,
  gamePaths.job,
  gamePaths.market,
  gamePaths.draft,
  gamePaths.renewals,
] as const;

const PLAYER_PAGES = gamePaths.player('');

export function isCareerPath(pathname: string): boolean {
  return (
    (CAREER_PATHS as readonly string[]).includes(pathname) ||
    (pathname.startsWith(PLAYER_PAGES) && pathname.length > PLAYER_PAGES.length)
  );
}
