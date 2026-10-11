import { getSiteCopy } from '@/lib/siteCopy/getSiteCopy';

export function gameButtonLabel(hasSession: boolean): string {
  const t = getSiteCopy();
  return hasSession ? t.continueGame : t.playGame;
}
