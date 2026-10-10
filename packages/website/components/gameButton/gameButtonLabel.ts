import type { Language } from '@/lib/i18n';
import { getSiteCopy } from '@/lib/siteCopy/getSiteCopy';

export function gameButtonLabel(lang: Language, hasSession: boolean): string {
  const t = getSiteCopy(lang);
  return hasSession ? t.continueGame : t.playGame;
}
