import { pretty, render, toPlainText } from '@react-email/render';

import type { RenderedEmail } from './types';
import { AuthEmail } from '../authEmail/authEmail';

export const WELCOME_SUBJECT = 'Seu acesso ao Redzone Boss está liberado';
export const SIGNUP_URL = 'https://redzoneboss.com/play/signup';

// The text the owner approved and sent to the first partners on 2026-10-24.
const welcomeEmail = (
  <AuthEmail
    lang="pt-BR"
    preview="Seu acesso ao beta do Redzone Boss está liberado."
    heading="Bem-vindo ao Redzone Boss"
    paragraphs={[
      'Obrigado por apoiar o Redzone Boss desde o começo. Seu acesso ao beta do jogo está liberado.',
      'Crie sua conta, escolha sua franquia e comande a temporada: chame os 4th downs, acompanhe o jogo ao vivo e leve seu time até o fim.',
      'É um beta: se algo der errado ou você tiver uma ideia, conta pra gente.',
    ]}
    buttonLabel="Criar minha conta"
    url={SIGNUP_URL}
    note="Use este mesmo email no cadastro: o acesso está ligado a ele."
    fallbackText="O botão não funcionou? Copie este link no navegador:"
    footer="Você recebeu este email porque é parceiro do Redzone Boss."
  />
);

/** The welcome email an invite gets, as HTML and as plain text. */
export async function renderWelcomeEmail(): Promise<RenderedEmail> {
  const html = await render(welcomeEmail);
  return { subject: WELCOME_SUBJECT, html: await pretty(html), text: toPlainText(html) };
}
