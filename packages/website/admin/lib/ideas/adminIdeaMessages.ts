import { IDEA_TITLE_MAX, IDEA_TITLE_MIN } from '@endzone/shared/constants/ideas';

export const adminIdeaMessages = {
  heading: 'Ideias',
  explanation:
    'Nada aparece no mural antes de ser aprovado. O autor aparece aqui pelo nome de usuário, mesmo quando escolheu ser anônimo no mural. Nenhum e-mail é mostrado.',
  approve: 'Aprovar',
  decline: 'Recusar',
  editTitle: 'Editar título',
  confirmDecline: 'Confirmar recusa',
  saveTitle: 'Salvar título',
  cancel: 'Cancelar',
  declineLabel: 'Motivo da recusa',
  declineMissing: 'Escreva o motivo da recusa.',
  titleLabel: 'Título',
  titleInvalid: `Escreva um título de ${IDEA_TITLE_MIN} a ${IDEA_TITLE_MAX} caracteres.`,
  statusLabel: 'Status no mural',
  actionFailed: 'Não foi possível salvar. Tente de novo.',
  empty: {
    pending: 'Nenhuma ideia aguardando aprovação.',
    approved: 'Nenhuma ideia aprovada.',
    declined: 'Nenhuma ideia recusada.',
  },
  filters: { pending: 'Pendentes', approved: 'Aprovadas', declined: 'Recusadas' },
  states: { pending: 'Pendente', approved: 'Aprovada', declined: 'Recusada' },
  refusals: {
    approve: 'Só uma ideia pendente ou recusada pode ser aprovada.',
    decline: 'Só uma ideia pendente ou aprovada pode ser recusada.',
    missing: 'Esta ideia não existe mais.',
    status: 'Só uma ideia aprovada tem status.',
  },
} as const;

export function adminIdeaMeta(author: string, showUsername: boolean, date: string): string {
  return `por ${author} · ${showUsername ? 'mostra o nome no mural' : 'anônima no mural'} · enviada em ${date}`;
}
