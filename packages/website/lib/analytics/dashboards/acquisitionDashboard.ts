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
  ],
};
