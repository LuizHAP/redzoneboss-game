const ENTRY = '/jogar';
const RESOLVE_BASE = 'http://game.invalid';

export const gamePaths = {
  site: '/',
  entry: ENTRY,
  login: `${ENTRY}/login`,
  signup: `${ENTRY}/signup`,
  dashboard: `${ENTRY}/dashboard`,
  franchise: `${ENTRY}/franchise`,
  franchiseChange: `${ENTRY}/franchise?change=true`,
  roster: `${ENTRY}/roster`,
  schedule: `${ENTRY}/schedule`,
  standings: `${ENTRY}/standings`,
  profile: `${ENTRY}/profile`,
  help: `${ENTRY}/help`,
  about: `${ENTRY}/about`,
  game: (gameId: string): string => `${ENTRY}/game/${encodeURIComponent(gameId)}`,
} as const;

function isUnderEntry(path: string): boolean {
  return path === ENTRY || path.startsWith(`${ENTRY}/`);
}

export function isGameReturnUrl(value: unknown): value is string {
  if (typeof value !== 'string' || !isUnderEntry(value)) return false;
  // Dot segments ("/jogar/../x", "/jogar\..\x") would resolve outside the game.
  return isUnderEntry(new URL(value, RESOLVE_BASE).pathname);
}

export function loginWithReturnUrl(returnUrl: string, loginPath: string = gamePaths.login): string {
  return `${loginPath}?${new URLSearchParams({ returnUrl }).toString()}`;
}
