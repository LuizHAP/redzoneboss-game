import type { GroupRefusalCode } from '@endzone/shared/types/groups';

export const GROUP_TEXTS = {
  alreadyMember: 'Você já está neste grupo.',
  invalidName: 'O nome deve ter de 3 a 30 caracteres.',
  rotated: 'Código trocado. O código antigo não vale mais.',
  failed: 'Não foi possível concluir. Tente de novo.',
} as const;

const REFUSALS: Record<Exclude<GroupRefusalCode, 'locked'>, string> = {
  wrong_code: 'Código não encontrado. Confira com quem te convidou.',
  group_full: 'Este grupo está cheio (20 de 20).',
  group_limit: 'Você já está em 3 grupos. Saia de um para criar ou entrar em outro.',
  username_not_chosen:
    'Escolha seu nome de usuário antes de entrar em um grupo, ele aparece para os membros.',
  not_found: 'Grupo não encontrado.',
  not_owner: 'Só o dono do grupo pode fazer isso.',
  is_owner: 'O dono sai do grupo pelo botão Sair do grupo.',
};

export function groupRefusalMessage(code: GroupRefusalCode, minutes = 1): string {
  if (code !== 'locked') return REFUSALS[code];
  return `Muitas tentativas. Tente de novo em ${minutes} ${minutes === 1 ? 'minuto' : 'minutos'}.`;
}
