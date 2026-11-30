import { IDEAS_PER_WEEK, IDEAS_WINDOW_DAYS } from '@endzone/shared/constants/ideas';
import type { IdeaStatus } from '@endzone/shared/types/ideas';

import { formatIdeaDay } from './formatIdeaDate';

export const ideaMessages = {
  heading: 'Ideias',
  subtitle: 'O que a comunidade quer ver no jogo. Vote nas que você mais quer.',
  notice: 'Votar não garante que a ideia será feita.',
  send: 'Enviar ideia',
  mine: 'Minhas ideias',
  listLabel: 'Ideias ordenadas por votos',
  empty: 'Ainda não há ideias. Envie a primeira.',
  anonymous: 'Anônimo',
  vote: 'Votar',
  voted: 'Votado',
  closed: 'Encerrada',
  voteRefused: 'Esta ideia não está disponível para voto.',
  voteFailed: 'Não foi possível registrar seu voto. Tente de novo.',
  loading: 'Carregando ideias…',
  loadFailed: 'Não foi possível carregar as ideias.',
  retry: 'Tentar de novo',

  back: '← Ideias',
  sendSubtitle:
    'Ela passa por aprovação antes de aparecer no mural. Você pode enviar até 3 ideias a cada 7 dias.',
  titleLabel: 'Título',
  descriptionLabel: 'Descrição',
  titleError: 'Escreva um título de 3 a 80 caracteres.',
  descriptionTooLong: 'A descrição passa de 500 caracteres.',
  descriptionError: 'Escreva uma descrição de 10 a 500 caracteres.',
  authorGroup: 'Como aparecer no mural',
  showUsername: 'Mostrar meu nome de usuário',
  usernameNotChosen: 'Escolha seu nome de usuário para aparecer com ele.',
  chooseUsername: 'Escolher nome de usuário →',
  sent: 'Ideia enviada. Ela aparece no mural depois de aprovada.',
  backToBoard: 'Voltar ao mural',
  submitFailed: 'Não foi possível enviar sua ideia. Tente de novo em instantes.',

  mineEmpty: 'Você ainda não enviou nenhuma ideia.',
  pending: 'Aguardando aprovação',
  declined: 'Recusada',
  onBoard: 'No mural',

  menuItem: 'Ideias',
} as const;

export const ideaStatusLabels: Record<IdeaStatus, string> = {
  voting: 'Em votação',
  planned: 'Planejado',
  in_progress: 'Em andamento',
  done: 'Feito',
};

export function limitReachedMessage(nextSlotAt: string): string {
  return `Você já enviou ${IDEAS_PER_WEEK} ideias nos últimos ${IDEAS_WINDOW_DAYS} dias. Você poderá enviar outra em ${formatIdeaDay(nextSlotAt)}.`;
}

export function quotaLine(used: number): string {
  return `Só você vê esta página. ${used} de ${IDEAS_PER_WEEK} ideias nos últimos ${IDEAS_WINDOW_DAYS} dias.`;
}

export function counterText(length: number, max: number): string {
  const left = max - length;
  return left >= 0 ? `${left} restantes` : `${-left} a mais`;
}

export function votesLabel(votes: number): string {
  return `${votes} ${votes === 1 ? 'voto' : 'votos'}`;
}

export function voteButtonName(label: string, votes: number): string {
  return `${label}, ${votesLabel(votes)}`;
}

export function declinedLine(reason: string): string {
  return `Recusada: ${reason}`;
}

export function ownMeta(date: string, shownName: string | null): string {
  return `Enviada em ${date} · como ${shownName ?? ideaMessages.anonymous}`;
}
