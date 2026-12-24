import { funnelChart, retentionChart, trendsChart } from './chartQueries';
import type { DashboardDefinition } from './types';

const FIRST_SHOWING = { tutorial: 'first_game', replay: false };

export const RETENTION_FUNNEL_DASHBOARD: DashboardDefinition = {
  key: 'retention_funnel',
  name: 'Redzone · Funil de retenção',
  description: 'De onde vêm os jogadores novos, até onde vão e se voltam.',
  charts: [
    funnelChart(
      {
        key: 'funnel_by_source',
        name: 'Do visitante ao primeiro jogo, por fonte',
        description:
          'Visitantes que criam conta, escolhem o time, recebem a primeira jogada e terminam um jogo em até 7 dias, pela fonte da primeira página.',
      },
      {
        steps: [
          '$pageview',
          'account_created',
          'franchise_chosen',
          { event: 'play_called', properties: { first_of_game: true } },
          'game_finished',
        ],
        windowDays: 7,
        breakdown: { property: '$session_entry_utm_source', type: 'event' },
      }
    ),
    retentionChart(
      {
        key: 'return_by_day_by_source',
        name: 'Voltam ao jogo nos 7 dias seguintes, por fonte',
        description:
          'Das contas criadas, quantas abriram o jogo em cada um dos 7 dias seguintes, pela fonte da primeira visita.',
      },
      {
        start: 'account_created',
        back: { event: '$pageview', properties: { $pathname: { regex: '^/play(/|$)' } } },
        days: 7,
        breakdown: { property: '$initial_utm_source', type: 'person' },
      }
    ),
    trendsChart(
      {
        key: 'session_duration_median',
        name: 'Duração mediana da visita ao jogo',
        description: 'Mediana, em segundos, das visitas ao jogo que terminaram em cada dia.',
      },
      {
        series: [{ event: 'session_ended', math: 'median', mathProperty: 'duration_seconds' }],
      }
    ),
    trendsChart(
      {
        key: 'sessions_by_last_screen',
        name: 'Onde as visitas param',
        description: 'Visitas ao jogo pela última tela vista.',
      },
      {
        series: [{ event: 'session_ended' }],
        breakdown: 'last_screen',
        display: 'ActionsBarValue',
      }
    ),
    trendsChart(
      {
        key: 'accounts_by_stored_source',
        name: 'Contas criadas pela origem guardada',
        description:
          'Contas novas pela fonte da primeira visita guardada na conta; enquanto a origem estiver desligada, todas aparecem numa só barra, sem fonte.',
      },
      { series: [{ event: 'account_created' }], breakdown: 'utm_source', display: 'ActionsBar' }
    ),
    funnelChart(
      {
        key: 'guided_game_steps',
        name: 'Primeira partida guiada: até onde vão',
        description:
          'Contas que viram a primeira partida guiada pela primeira vez e quantas passaram de cada passo, no mesmo dia.',
      },
      {
        steps: [
          { event: 'tutorial_shown', properties: FIRST_SHOWING },
          { event: 'tutorial_step_completed', properties: { ...FIRST_SHOWING, step: 'snap' } },
          { event: 'tutorial_step_completed', properties: { ...FIRST_SHOWING, step: 'play_call' } },
          {
            event: 'tutorial_step_completed',
            properties: { ...FIRST_SHOWING, step: 'fourth_down' },
          },
          { event: 'tutorial_step_completed', properties: { ...FIRST_SHOWING, step: 'speed' } },
        ],
        windowDays: 1,
      }
    ),
    trendsChart(
      {
        key: 'guided_game_skips',
        name: 'Onde pulam a trilha',
        description: 'Vezes que a primeira partida guiada foi pulada, pelo passo em que estava.',
      },
      {
        series: [{ event: 'tutorial_skipped', properties: FIRST_SHOWING }],
        breakdown: 'step',
        display: 'ActionsBarValue',
      }
    ),
    funnelChart(
      {
        key: 'guided_game_to_finish',
        name: 'Da trilha ao jogo terminado',
        description:
          'Contas que viram a primeira partida guiada pela primeira vez e terminaram um jogo no mesmo dia.',
      },
      {
        steps: [{ event: 'tutorial_shown', properties: FIRST_SHOWING }, 'game_finished'],
        windowDays: 1,
      }
    ),
    funnelChart(
      {
        key: 'demo_to_account',
        name: 'Da demo à conta criada',
        description:
          'Visitantes que abrem a demo, começam, terminam o quarto, tocam em criar conta e criam a conta em até 7 dias, pela fonte da primeira página.',
      },
      {
        steps: [
          { event: '$pageview', properties: { $pathname: '/demo' } },
          'demo_started',
          'demo_finished',
          'demo_signup_clicked',
          'account_created',
        ],
        windowDays: 7,
        breakdown: { property: '$session_entry_utm_source', type: 'event' },
      }
    ),
    trendsChart(
      {
        key: 'demo_how_it_ends',
        name: 'Como a demo termina',
        description: 'Demos terminadas, por jogadas até o fim ou simulação até o fim.',
      },
      { series: [{ event: 'demo_finished' }], breakdown: 'how', display: 'ActionsBarValue' }
    ),
  ],
};
