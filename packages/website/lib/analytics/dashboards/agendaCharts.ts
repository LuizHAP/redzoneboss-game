import { funnelChart, trendsChart } from './chartQueries';
import type { ChartDefinition } from './types';

export const AGENDA_CHARTS: ChartDefinition[] = [
  trendsChart(
    {
      key: 'agenda_seen_and_followed',
      name: 'Pauta da semana vista e seguida',
      description:
        'Técnicos que viram a pauta da Central e técnicos que abriram um item dela, por dia.',
    },
    {
      series: [
        { event: 'agenda_shown', math: 'dau', label: 'Viram' },
        { event: 'agenda_item_opened', math: 'dau', label: 'Abriram um item' },
      ],
    }
  ),
  trendsChart(
    {
      key: 'agenda_items_opened',
      name: 'Itens da pauta abertos',
      description: 'Itens da pauta abertos por tipo, nos últimos 90 dias.',
    },
    {
      series: [{ event: 'agenda_item_opened' }],
      breakdown: 'item',
      display: 'ActionsBarValue',
      dateFrom: '-90d',
    }
  ),
  funnelChart(
    {
      key: 'agenda_first_game_funnel',
      name: 'Pauta: da primeira partida ao jogo terminado',
      description:
        'Quem viu "Play your first game", abriu o item e terminou um jogo em até 7 dias.',
    },
    {
      steps: [
        { event: 'agenda_shown', properties: { first_game: true } },
        { event: 'agenda_item_opened', properties: { item: 'first_game' } },
        'game_finished',
      ],
      windowDays: 7,
    }
  ),
  trendsChart(
    {
      key: 'agenda_by_pending_count',
      name: 'Pautas por número de pendências',
      description:
        'Pautas mostradas por número de pendências antes do corte de cinco: acima de 5, itens ficaram de fora.',
    },
    { series: [{ event: 'agenda_shown' }], breakdown: 'pending_count', display: 'ActionsBarValue' }
  ),
];
