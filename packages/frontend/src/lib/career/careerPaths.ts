export const CAREER_PATHS = ['/dashboard', '/roster', '/schedule', '/standings'] as const;

export function isCareerPath(pathname: string): boolean {
  return (CAREER_PATHS as readonly string[]).includes(pathname);
}
