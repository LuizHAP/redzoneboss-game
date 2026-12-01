import type { AuthErrorCopy } from './types';

const INVITE_REFUSED =
  'Este e-mail ainda não tem convite para o Redzone Boss. Cadastre-se com o e-mail que recebeu o convite.';
const EXPIRED_LINK =
  'Este link expirou ou já foi usado. Entre com seu e-mail e senha ou peça um novo link.';
const SESSION_EXPIRED = 'Sua sessão expirou. Peça um novo link e tente de novo.';
const NOT_A_ROBOT = 'Confirme que você não é um robô.';
const ACCOUNT_EXISTS = 'Já existe uma conta com esse e-mail. Entre ou peça uma nova senha.';

export const authErrorCopyPtBr: AuthErrorCopy = {
  local: {
    emailRequired: 'Informe seu e-mail.',
    passwordRequired: 'Informe sua senha.',
    passwordTooShort: 'A senha precisa ter pelo menos 6 caracteres.',
    passwordsDiffer: 'As senhas não são iguais.',
    captchaIncomplete: NOT_A_ROBOT,
  },
  byCode: {
    invalid_credentials: 'E-mail ou senha incorretos.',
    email_not_confirmed:
      'Confirme seu e-mail antes de entrar: abra o link que enviamos para a sua caixa de entrada.',
    user_banned: 'Esta conta está bloqueada.',
    weak_password: 'Essa senha é fraca. Use pelo menos 6 caracteres e misture letras e números.',
    email_address_invalid: 'Esse e-mail não é válido. Confira e tente de novo.',
    email_exists: ACCOUNT_EXISTS,
    user_already_exists: ACCOUNT_EXISTS,
    signup_disabled: 'Os cadastros estão fechados no momento.',
    email_provider_disabled: 'A entrada com e-mail está desligada no momento.',
    provider_disabled: 'Essa forma de entrar está desligada no momento. Use seu e-mail e senha.',
    over_request_rate_limit: 'Muitas tentativas seguidas. Espere alguns minutos e tente de novo.',
    over_email_send_rate_limit:
      'Enviamos muitos e-mails agora há pouco. Espere alguns minutos e tente de novo.',
    captcha_failed: NOT_A_ROBOT,
    same_password: 'A nova senha precisa ser diferente da atual.',
    session_not_found: SESSION_EXPIRED,
    session_expired: SESSION_EXPIRED,
    validation_failed: 'Confira o e-mail e a senha e tente de novo.',
    otp_expired: EXPIRED_LINK,
    flow_state_expired: EXPIRED_LINK,
    bad_code_verifier: 'Este link foi aberto em outro navegador. Entre com seu e-mail e senha.',
  },
  inviteRefused: INVITE_REFUSED,
  providerReturn: {
    no_invite: INVITE_REFUSED,
    no_invite_apple:
      'A Apple compartilhou um endereço privado, que não tem convite. Entre de novo e escolha Compartilhar meu e-mail, ou cadastre-se com o e-mail que recebeu o convite.',
    cancelled: 'A entrada foi cancelada. Tente de novo ou entre com seu e-mail e senha.',
    failed: 'A entrada não foi concluída. Tente de novo.',
  },
  general: 'Não foi possível concluir agora. Tente de novo em instantes.',
};
