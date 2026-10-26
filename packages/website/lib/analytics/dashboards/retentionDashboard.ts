import { funnelChart, lifecycleChart, retentionChart, stickinessChart } from './chartQueries';
import type { DashboardDefinition } from './types';

export const RETENTION_DASHBOARD: DashboardDefinition = {
  key: 'retention',
  name: 'Redzone · Retenção',
  description: 'Quem volta para jogar, e com que frequência.',
  charts: [
    retentionChart(
      {
        key: 'weekly_retention',
        name: 'Voltam para jogar, por semana',
        description: 'De quem criou a conta numa semana, quantos terminaram um jogo nas seguintes.',
      },
      { start: 'account_created', back: 'game_finished', weeks: 8 }
    ),
    lifecycleChart(
      {
        key: 'players_lifecycle',
        name: 'Novos, que voltam e que somem',
        description: 'Jogadores que começam jogos: novos, recorrentes, que voltaram e inativos.',
      },
      { event: 'game_started' }
    ),
    stickinessChart(
      {
        key: 'days_playing',
        name: 'Dias de jogo no mês',
        description: 'Em quantos dias dos últimos 30 cada jogador terminou um jogo.',
      },
      { event: 'game_finished' }
    ),
    funnelChart(
      {
        key: 'season_funnel',
        name: 'Chegam ao fim da temporada',
        description:
          'De quem terminou um jogo, quantos chegaram aos playoffs, ao fim da temporada e abriram a seguinte.',
      },
      {
        steps: ['game_finished', 'playoffs_started', 'season_completed', 'season_started'],
        windowDays: 30,
      }
    ),
  ],
};
