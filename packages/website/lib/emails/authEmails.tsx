import type { ReactElement } from 'react';

import { AuthEmail } from './authEmail/authEmail';

/** One of Supabase's account emails: the template it fills in, and its subject. */
export interface AuthEmailTemplate {
  /** The file name in supabase/templates, the template's name in supabase/config.toml */
  name: 'confirmation' | 'recovery' | 'email_change' | 'invite';
  subject: string;
  email: ReactElement;
}

// Supabase fills these in when it sends the email (Go templates)
const LINK = '{{ .ConfirmationURL }}';
const strong = (value: string) => <strong style={{ color: '#ffffff' }}>{value}</strong>;

export const AUTH_EMAILS: AuthEmailTemplate[] = [
  {
    name: 'confirmation',
    subject: 'Confirme sua conta no Redzone Boss',
    email: (
      <AuthEmail
        preview="Um clique e sua primeira temporada começa."
        heading="Confirme seu e-mail"
        paragraphs={[
          'Falta um passo para a sua primeira temporada. Confirme este e-mail para terminar de criar sua conta no Redzone Boss.',
        ]}
        buttonLabel="Confirmar e-mail"
        url={LINK}
        note="Abra o link neste navegador para entrar direto no jogo. Se você não criou uma conta, ignore este e-mail."
      />
    ),
  },
  {
    name: 'recovery',
    subject: 'Redefina sua senha do Redzone Boss',
    email: (
      <AuthEmail
        preview="Escolha uma nova senha e volte para a beira do campo."
        heading="Redefina sua senha"
        paragraphs={[
          <>Recebemos um pedido para redefinir a senha de {strong('{{ .Email }}')}.</>,
          'Escolha uma nova e volte para a beira do campo.',
        ]}
        buttonLabel="Escolher nova senha"
        url={LINK}
        note="O link funciona uma vez e expira em 1 hora. Abra o link neste navegador. Se você não pediu, ignore este e-mail: sua senha continua a mesma."
      />
    ),
  },
  {
    name: 'email_change',
    subject: 'Confirme seu novo e-mail',
    email: (
      <AuthEmail
        preview="Confirme o novo e-mail da sua conta no Redzone Boss."
        heading="Confirme seu novo e-mail"
        paragraphs={[
          <>
            Confirme que {strong('{{ .NewEmail }}')} é o novo e-mail da sua conta no Redzone Boss,
            que usava {strong('{{ .Email }}')} até agora.
          </>,
        ]}
        buttonLabel="Confirmar novo e-mail"
        url={LINK}
        note="Se você não pediu essa troca, ignore este e-mail e sua conta continua com o e-mail atual."
      />
    ),
  },
  {
    name: 'invite',
    subject: 'Você foi convidado para o Redzone Boss',
    email: (
      <AuthEmail
        preview="Sua franquia está esperando o head coach."
        heading="Sua franquia está esperando"
        paragraphs={[
          'Você foi convidado para comandar um time no Redzone Boss, o simulador de gestão de futebol americano: escolha uma franquia, chame os 4th downs decisivos e leve o time até o fim da temporada.',
          'Aceite o convite para criar sua conta.',
        ]}
        buttonLabel="Aceitar convite"
        url={LINK}
        note="Se você não esperava este convite, ignore este e-mail."
      />
    ),
  },
];
