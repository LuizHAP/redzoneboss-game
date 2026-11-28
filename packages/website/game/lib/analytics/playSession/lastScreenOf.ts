import { PLAY_SCREENS, type PlayScreen } from '@/lib/analytics/playScreens';

const SCREENS: ReadonlySet<string> = new Set(PLAY_SCREENS);

export function lastScreenOf(pathname: string): PlayScreen {
  const [path = ''] = pathname.split(/[?#]/);
  const segments = path.split('/').filter((segment) => segment !== '');
  if (segments[0] !== 'play') return 'other';
  const screen = segments[1];
  if (screen === undefined) return 'entry';
  return SCREENS.has(screen) ? (screen as PlayScreen) : 'other';
}
