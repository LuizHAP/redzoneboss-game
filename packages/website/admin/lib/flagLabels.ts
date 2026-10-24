import type { FlagLabel } from './types';

const FLAG_LABELS: Readonly<Record<string, FlagLabel>> = {
  game: {
    title: 'Jogo aberto',
    description:
      'Ligada, qualquer conta joga. Desligada, só convidados e admins jogam; os outros veem a página de manutenção.',
    confirmOff: {
      question:
        'Desligar o jogo? Quem estiver jogando e não for convidado nem admin cai na página de manutenção.',
      action: 'Desligar o jogo',
    },
  },
};

/** A flag the page does not know shows its key. */
export function flagLabel(key: string): FlagLabel {
  return FLAG_LABELS[key] ?? { title: key, description: '' };
}
