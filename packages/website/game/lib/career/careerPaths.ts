import { gamePaths } from '@game/navigation/gamePaths';

export const CAREER_PATHS = [
  gamePaths.dashboard,
  gamePaths.roster,
  gamePaths.schedule,
  gamePaths.standings,
  gamePaths.news,
  gamePaths.job,
] as const;

export function isCareerPath(pathname: string): boolean {
  return (CAREER_PATHS as readonly string[]).includes(pathname);
}
