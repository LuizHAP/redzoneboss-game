import { funnelChart, trendsChart } from './chartQueries';
import type { DashboardDefinition } from './types';

export const ACQUISITION_DASHBOARD: DashboardDefinition = {
  key: 'acquisition',
  name: 'Redzone · Aquisição',
  description: 'Quem chega ao jogo, como entra e até onde vai na primeira vez.',
  charts: [
    trendsChart(
      {
        key: 'accounts_created_by_method',
        name: 'Contas criadas por método',
        description: 'Contas novas por dia: email, Google, Apple ou Discord.',
      },
      { series: [{ event: 'account_created' }], breakdown: 'method', display: 'ActionsBar' }
    ),
    trendsChart(
      {
        key: 'mvd_conversions_sent',
        name: 'Cadastros avisados ao mamãe virei dev',
        description:
          'Cadastros que o navegador avisou ao mamãe virei dev, por dia, ao lado das contas criadas. A diferença é um bloqueador ou um cadastro em outro aparelho.',
      },
      {
        series: [
          { event: 'account_created', label: 'Contas criadas' },
          { event: 'mvd_conversion_sent', label: 'Avisados ao mamãe virei dev' },
        ],
      }
    ),
    funnelChart(
      {
        key: 'first_week_funnel',
        name: 'Da conta à segunda semana',
        description:
          'Quem cria a conta, escolhe a franquia, começa e termina um jogo e avança a semana, em até 14 dias.',
      },
      {
        steps: [
          'account_created',
          'franchise_chosen',
          'game_started',
          'game_finished',
          'week_advanced',
        ],
        windowDays: 14,
      }
    ),
    trendsChart(
      {
        key: 'logins_by_method',
        name: 'Jogadores que entraram, por método',
        description: 'Jogadores únicos por dia que entraram na conta, por método de entrada.',
      },
      { series: [{ event: 'game_login', math: 'dau' }], breakdown: 'method' }
    ),
    trendsChart(
      {
        key: 'usernames_chosen',
        name: 'Nomes de usuário escolhidos',
        description: 'Contas de provedor que passaram pela escolha do nome de usuário.',
      },
      { series: [{ event: 'username_chosen' }], display: 'ActionsBar' }
    ),
    trendsChart(
      {
        key: 'site_visitors_and_waitlist',
        name: 'Visitantes e lista de espera',
        description: 'Visitantes únicos por dia e cadastros na lista de espera do site.',
      },
      {
        series: [
          { event: '$pageview', math: 'dau', label: 'Visitantes' },
          { event: 'newsletter_signup', label: 'Cadastros na lista' },
        ],
      }
    ),
    trendsChart(
      {
        key: 'site_links_clicked',
        name: 'Links do site mais clicados',
        description: 'Cliques nos links do site (comunidade, redes), nos últimos 30 dias.',
      },
      { series: [{ event: 'link_clicked' }], breakdown: 'link_url', display: 'ActionsBarValue' }
    ),
    trendsChart(
      {
        key: 'auth_errors_by_code',
        name: 'Erros nas telas de conta, por código',
        description: 'Erros mostrados no login, cadastro e troca de senha, pelo código do erro.',
      },
      { series: [{ event: 'auth_error_shown' }], breakdown: 'code', display: 'ActionsBar' }
    ),
    trendsChart(
      {
        key: 'career_limit_refusals',
        name: 'Carreiras barradas pelo limite',
        description:
          'Escolhas de time recusadas pelo limite de carreiras, por conta ou do jogo todo.',
      },
      { series: [{ event: 'career_limit_reached' }], breakdown: 'scope' }
    ),
    trendsChart(
      {
        key: 'season_cards',
        name: 'Cards da temporada',
        description:
          'Cards criados, compartilhados e apagados por dia, e visitantes que abriram o link de um card.',
      },
      {
        series: [
          { event: 'card_generated', label: 'Criados' },
          { event: 'card_shared', label: 'Compartilhados' },
          { event: 'card_deleted', label: 'Apagados' },
          {
            event: 'card_link_opened',
            math: 'dau',
            label: 'Visitantes do link',
            properties: { is_owner: false },
          },
        ],
      }
    ),
    trendsChart(
      {
        key: 'season_cards_shared_by_method',
        name: 'Cards compartilhados por método',
        description: 'Downloads e links copiados dos cards da temporada, por dia.',
      },
      { series: [{ event: 'card_shared' }], breakdown: 'method', display: 'ActionsBar' }
    ),
    funnelChart(
      {
        key: 'season_card_to_account',
        name: 'Do card à conta',
        description: 'Visitantes que abriram o link de um card e criaram a conta em até 7 dias.',
      },
      {
        steps: [{ event: 'card_link_opened', properties: { is_owner: false } }, 'account_created'],
        windowDays: 7,
      }
    ),
  ],
};
