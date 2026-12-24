import type { FlagLabel } from './types';

function providerFlag(name: string): FlagLabel {
  return {
    title: `Entrar com ${name}`,
    description: `Mostra o botão "Continuar com ${name}" no login e no cadastro do jogo, se o ${name} estiver conectado na Supabase (Authentication → Providers). Desligar só esconde o botão.`,
  };
}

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
  demo: {
    title: 'Demo aberta',
    description:
      'Ligada, qualquer pessoa joga um quarto da demo em /demo, sem conta. Desligada, só admins abrem a página; os outros veem a página não encontrada. Não depende da flag do jogo.',
    confirmOff: {
      question:
        'Desligar a demo? Quem estiver jogando vê a mensagem de demo fechada na próxima jogada.',
      action: 'Desligar a demo',
    },
  },
  auth_google: providerFlag('Google'),
  auth_apple: providerFlag('Apple'),
  auth_discord: providerFlag('Discord'),
};

/** A flag the page does not know shows its key. */
export function flagLabel(key: string): FlagLabel {
  return FLAG_LABELS[key] ?? { title: key, description: '' };
}
