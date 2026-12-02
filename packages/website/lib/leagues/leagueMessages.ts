import type { LeagueRefusalCode } from '@endzone/shared/types/leagues';

import { groupRefusalMessage } from '@/lib/groups/groupMessages';

const REFUSALS: Record<LeagueRefusalCode, string> = {
  already_in_league:
    'Você já está em uma liga com amigos. Saia dela para criar ou entrar em outra.',
  club_taken: 'Este clube já tem técnico. Escolha outro.',
  not_enough_humans: 'É preciso pelo menos 2 técnicos para começar.',
  week_closed: 'A semana já fechou.',
  group_limit: groupRefusalMessage('group_limit'),
  username_not_chosen:
    'Escolha seu nome de usuário antes de entrar em uma liga, ele aparece para os membros.',
  not_found: 'Liga não encontrada.',
  not_owner: 'Só o dono da liga pode fazer isso.',
  not_seated: 'Escolha um clube antes de marcar pronto.',
  already_seated: 'Você já tem um clube nesta liga.',
  already_started: 'A liga já começou.',
  admin_account: 'Contas de administrador não assumem clubes em ligas.',
  no_solo_career: 'Você ainda não tem uma carreira própria.',
  solo_only: 'Não disponível em uma liga com amigos.',
  human_game_live: 'Jogos entre dois técnicos ainda não podem ser jogados ao vivo.',
  invalid_name: 'O nome deve ter de 3 a 30 caracteres.',
  invalid_time: 'Escolha um horário válido.',
  unknown_club: 'Escolha um clube da lista.',
};

export const LEAGUE_TEXTS = {
  confirmAiPlays: 'Seu jogo será jogado pela IA. Marcar como pronto?',
  confirmAiPlaysVsHuman:
    'O jogo contra outro técnico será jogado pela IA, para os dois. Marcar como pronto?',
  closedByOwner: 'Fechada pelo dono.',
  liveLost: 'Conexão ao vivo perdida.',
  seasonNextMissing: 'A próxima temporada ainda não está disponível nas ligas com amigos.',
  failed: 'Não foi possível concluir. Tente de novo.',
  notFound: 'Liga não encontrada.',
  groupAction: 'Criar liga com amigos',
  groupBadge: 'Liga',
  createTitle: 'Criar liga com amigos',
  nameLabel: 'Nome da liga',
  deadlineLabel: 'Horário-limite diário',
  deadlineHelp:
    'A semana fecha nesse horário, no seu fuso, se alguém ainda não estiver pronto. Pelo menos 6 horas depois de abrir.',
  clubLabel: 'Seu clube',
  submit: 'Criar liga',
  createdHeading: 'Liga criada',
  code: 'Código',
  inviteLink: 'Link de convite',
  copy: 'Copiar',
  copied: 'Copiado',
  lobbyHeading: 'Sala de espera',
  noClub: 'sem clube',
  start: 'Começar liga',
  startDisabled: 'Faltam técnicos: é preciso pelo menos 2 com clube.',
  waitingOwner: 'Aguardando o dono começar a liga.',
  pickerHeading: 'Escolha seu clube',
  pickerNote: 'Os clubes sem técnico são jogados pela IA.',
  ready: 'Pronto',
  undo: 'Desfazer',
  waiting: 'aguardando',
  readyState: 'pronto',
  outOfPlayoffs: 'Seu time está fora dos playoffs: você conta como pronto.',
  humans: 'Técnicos da liga',
  closing: 'Fechando a semana…',
  recapAllReady: 'Todos prontos.',
  recapDeadline: 'Prazo vencido.',
  switchLeague: 'Liga',
  switchSolo: 'Minha carreira',
  noSoloCareer: 'Você não tem uma carreira própria.',
  pickTeam: 'Escolher um time',
  joinInvite: 'Entrar na liga',
} as const;

export const leagueRefusalMessage = (code: LeagueRefusalCode): string => REFUSALS[code];
export const takenBy = (username: string): string => `Técnico: ${username}`;
export const weekLabel = (week: number): string => `Semana ${week}`;
export const championText = (club: string): string => `Campeão: ${club}.`;
export const inviteTitle = (name: string): string => `Você foi convidado para a liga ${name}.`;
export const aiPlayedFor = (usernames: string[]): string =>
  `A IA jogou por ${usernames.join(', ')}.`;
export function closesIn(minutes: number): string {
  if (minutes < 60) return `Fecha em ${minutes} min`;
  return `Fecha em ${Math.floor(minutes / 60)} h ${minutes % 60} min`;
}
