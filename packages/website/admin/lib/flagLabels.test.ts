import { describe, expect, it } from 'vitest';

import { flagLabel } from './flagLabels';

describe('flagLabel', () => {
  it('names the demo flag in Portuguese, with its own question before turning it off', () => {
    expect(flagLabel('demo')).toEqual({
      title: 'Demo aberta',
      description:
        'Ligada, qualquer pessoa joga um quarto da demo em /demo, sem conta. Desligada, só admins abrem a página; os outros veem a página não encontrada. Não depende da flag do jogo.',
      confirmOff: {
        question:
          'Desligar a demo? Quem estiver jogando vê a mensagem de demo fechada na próxima jogada.',
        action: 'Desligar a demo',
      },
    });
  });

  it('shows the key of a flag it does not know', () => {
    expect(flagLabel('mystery')).toEqual({ title: 'mystery', description: '' });
  });
});
