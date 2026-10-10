import type { Language } from '@/lib/i18n';

export interface GameButtonState {
  hasSession: boolean;
}

export interface GameButtonProps extends GameButtonState {
  lang: Language;
  placement: 'header' | 'top';
}
