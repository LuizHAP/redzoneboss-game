import { authErrorCopyPtBr } from './authErrorCopyPtBr';
import type { AccountCopy } from './types';

export const accountCopyPtBr: AccountCopy = {
  common: {
    emailLabel: 'E-mail',
    emailPlaceholder: 'voce@exemplo.com',
    backHome: 'Voltar ao início',
    unavailableTitle: 'Entrada indisponível',
    unavailableBody: 'A entrada no jogo não está configurada neste ambiente.',
  },
  login: {
    title: 'Bem-vindo de volta',
    description: 'Entre na sua conta do Redzone Boss',
    passwordLabel: 'Senha',
    passwordPlaceholder: 'Digite sua senha',
    forgotLink: 'Esqueceu a senha?',
    submit: 'Entrar',
    submitting: 'Entrando...',
    noAccount: 'Não tem uma conta?',
    signupLink: 'Cadastre-se',
    emailConfirmed: 'E-mail confirmado. Entre com seu e-mail e senha para começar.',
  },
  signup: {
    title: 'Criar conta',
    description: 'Entre no Redzone Boss e comece sua franquia',
    passwordLabel: 'Senha',
    passwordPlaceholder: 'Pelo menos 6 caracteres',
    confirmLabel: 'Confirmar senha',
    confirmPlaceholder: 'Confirme sua senha',
    submit: 'Criar conta',
    submitting: 'Criando conta...',
    success:
      'Se o e-mail puder ser usado, enviamos um link de confirmação. Abra o link neste navegador para entrar direto no jogo.',
    haveAccount: 'Já tem uma conta?',
    loginLink: 'Entre',
  },
  forgotPassword: {
    title: 'Esqueci a senha',
    description: 'Enviaremos um link por e-mail para você escolher uma nova',
    submit: 'Enviar link',
    submitting: 'Enviando...',
    sent: 'Se houver uma conta com esse e-mail, o link para escolher uma nova senha está a caminho. Abra o link neste navegador.',
    backToLogin: 'Voltar para entrar',
  },
  resetPassword: {
    title: 'Escolha uma nova senha',
    description: 'Você vai entrar com ela daqui em diante',
    newPasswordLabel: 'Nova senha',
    confirmLabel: 'Confirmar senha',
    submit: 'Salvar senha',
    submitting: 'Salvando...',
    expiredLink: 'Este link expirou ou foi aberto em outro navegador. Peça um novo.',
    newLink: 'Enviar um novo link',
    opening: 'Abrindo seu link',
  },
  providers: {
    google: 'Continuar com Google',
    apple: 'Continuar com Apple',
    discord: 'Continuar com Discord',
    divider: 'ou',
  },
  errors: authErrorCopyPtBr,
};
