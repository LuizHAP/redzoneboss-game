import type { RankingBoardKind } from '@endzone/shared/types/ranking';

const ENTRY = '/play';
const RESOLVE_BASE = 'http://game.invalid';

export const WHATS_NEW_ANCHOR = 'whats-new';

export const gamePaths = {
  site: '/',
  demo: '/demo',
  maintenance: '/maintenance',
  entry: ENTRY,
  login: `${ENTRY}/login`,
  signup: `${ENTRY}/signup`,
  demoSignup: `${ENTRY}/signup?utm_source=demo`,
  forgotPassword: `${ENTRY}/forgot-password`,
  resetPassword: `${ENTRY}/reset-password`,
  authCallback: `${ENTRY}/auth/callback`,
  authConfirm: `${ENTRY}/auth/confirm`,
  username: `${ENTRY}/username`,
  dashboard: `${ENTRY}/dashboard`,
  dashboardRecap: (week: number, from?: 'game'): string =>
    `${ENTRY}/dashboard?${new URLSearchParams({ recap: String(week), ...(from && { from }) }).toString()}`,
  updating: `${ENTRY}/updating`,
  franchise: `${ENTRY}/franchise`,
  franchiseRestarted: `${ENTRY}/franchise?restarted=true`,
  roster: `${ENTRY}/roster`,
  schedule: `${ENTRY}/schedule`,
  standings: `${ENTRY}/standings`,
  standingsTeam: (teamId: string): string =>
    `${ENTRY}/standings?${new URLSearchParams({ teamId }).toString()}`,
  standingsLeaders: `${ENTRY}/standings?tab=players`,
  standingsLeadersOf: (category: string): string =>
    `${ENTRY}/standings?${new URLSearchParams({ tab: 'players', subTab: category }).toString()}`,
  news: `${ENTRY}/news`,
  job: `${ENTRY}/job`,
  market: `${ENTRY}/market`,
  renewals: `${ENTRY}/renewals`,
  draft: `${ENTRY}/draft`,
  groups: `${ENTRY}/groups`,
  groupsNew: `${ENTRY}/groups/new`,
  leagueNew: `${ENTRY}/groups/league/new`,
  groupsJoin: (code?: string): string =>
    `${ENTRY}/groups/join${code === undefined ? '' : `?${new URLSearchParams({ code }).toString()}`}`,
  group: (groupId: string, board: RankingBoardKind = 'week'): string =>
    `${ENTRY}/groups/${encodeURIComponent(groupId)}${board === 'week' ? '' : `?board=${board}`}`,
  fired: `${ENTRY}/fired`,
  jobOffer: `${ENTRY}/job-offer`,
  profile: `${ENTRY}/profile`,
  help: `${ENTRY}/help`,
  about: `${ENTRY}/about`,
  aboutWhatsNew: `${ENTRY}/about#${WHATS_NEW_ANCHOR}`,
  ideas: `${ENTRY}/ideas`,
  ideasNew: `${ENTRY}/ideas/new`,
  ideasMine: `${ENTRY}/ideas/mine`,
  player: (playerId: string, from?: 'news'): string =>
    `${ENTRY}/players/${encodeURIComponent(playerId)}${from ? `?from=${from}` : ''}`,
  playerFromLeaders: (playerId: string, category: string): string =>
    `${ENTRY}/players/${encodeURIComponent(playerId)}?${new URLSearchParams({ from: 'standings', category }).toString()}`,
  game: (gameId: string): string => `${ENTRY}/game/${encodeURIComponent(gameId)}`,
  watchRound: `${ENTRY}/watch`,
  watch: (gameId: string): string => `${ENTRY}/watch/${encodeURIComponent(gameId)}`,
} as const;

function isUnderEntry(path: string): boolean {
  return path === ENTRY || path.startsWith(`${ENTRY}/`);
}

export function isGameReturnUrl(value: unknown): value is string {
  if (typeof value !== 'string' || !isUnderEntry(value)) return false;
  // Dot segments ("/play/../x", "/play\..\x") would resolve outside the game.
  return isUnderEntry(new URL(value, RESOLVE_BASE).pathname);
}

export function loginWithReturnUrl(returnUrl: string, loginPath: string = gamePaths.login): string {
  return `${loginPath}?${new URLSearchParams({ returnUrl }).toString()}`;
}
