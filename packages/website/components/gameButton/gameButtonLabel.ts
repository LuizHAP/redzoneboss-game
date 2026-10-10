import { getTranslations, type Language } from '@/lib/i18n';

export function gameButtonLabel(lang: Language, hasSession: boolean): string {
  const t = getTranslations(lang);
  return hasSession ? t.continueGame : t.playGame;
}
