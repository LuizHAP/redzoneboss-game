import { funnelChart, trendsChart } from './chartQueries';
import type { ChartDefinition } from './types';

export const IDEA_CHARTS: ChartDefinition[] = [
  trendsChart(
    {
      key: 'ideas_viewed_sent_voted_daily',
      name: 'Mural de ideias: visitas, ideias enviadas e votos por dia',
      description: 'Visitas ao mural, ideias enviadas e votos dados, por dia.',
    },
    {
      series: [
        { event: 'ideas_viewed', label: 'Visitas' },
        { event: 'idea_submitted', label: 'Ideias enviadas' },
        { event: 'idea_voted', label: 'Votos', properties: { voted: true } },
      ],
    }
  ),
  trendsChart(
    {
      key: 'idea_votes_added_removed',
      name: 'Votos e votos desfeitos',
      description: 'Votos dados contra votos desfeitos, por dia.',
    },
    { series: [{ event: 'idea_voted' }], breakdown: 'voted' }
  ),
  trendsChart(
    {
      key: 'idea_votes_by_status',
      name: 'Votos por status da ideia',
      description: 'Votos nas ideias por status: mostra o que os jogadores acompanham.',
    },
    {
      series: [{ event: 'idea_voted', properties: { voted: true } }],
      breakdown: 'status',
      display: 'ActionsBarValue',
    }
  ),
  funnelChart(
    {
      key: 'ideas_board_to_vote_funnel',
      name: 'Do mural ao voto',
      description: 'Quem abriu o mural e deu um voto em até 7 dias.',
    },
    {
      steps: ['ideas_viewed', { event: 'idea_voted', properties: { voted: true } }],
      windowDays: 7,
    }
  ),
];
