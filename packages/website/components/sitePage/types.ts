import type { GameButtonState } from '@/components/gameButton/types';
import type { Language } from '@/lib/i18n';

export interface SitePageProps {
  lang: Language;
  game: GameButtonState | null;
}
