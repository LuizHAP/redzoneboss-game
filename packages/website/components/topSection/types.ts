import type { GameButtonState } from '@/components/gameButton/types';
import type { Language } from '@/lib/i18n';

export interface TopSectionProps {
  lang: Language;
  game: GameButtonState | null;
}
