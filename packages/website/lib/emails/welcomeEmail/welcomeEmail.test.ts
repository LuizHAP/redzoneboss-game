import { describe, expect, it } from 'vitest';

import { renderWelcomeEmail } from './welcomeEmail';

describe('the welcome email an invite gets', () => {
  it('carries the approved subject and pt-BR text', async () => {
    const email = await renderWelcomeEmail();

    expect(email.subject).toBe('Seu acesso ao Redzone Boss está liberado');
    expect(email.html).toMatch(/<html [^>]*lang="pt-BR"/);
    expect(email.text).toContain('BEM-VINDO AO REDZONE BOSS');
    expect(email.text).toContain(
      'Obrigado por apoiar o Redzone Boss desde o começo. Seu acesso ao beta do jogo está liberado.'
    );
    expect(email.text).toContain('Use este mesmo email no cadastro: o acesso está ligado a ele.');
    expect(email.text).toContain('Você recebeu este email porque é parceiro do Redzone Boss.');
  });

  it('sends the button and the spelled-out link to the sign-up screen', async () => {
    const { html, text } = await renderWelcomeEmail();

    expect(html.match(/href="https:\/\/redzoneboss\.com\/play\/signup"/g)).toHaveLength(2);
    expect(text).toContain('Criar minha conta');
    expect(text).toContain('O botão não funcionou? Copie este link no navegador:');
  });
});
