import { funnelChart, trendsChart } from './chartQueries';
import type { ChartDefinition } from './types';

export const LEAGUE_CHARTS: ChartDefinition[] = [
  trendsChart(
    {
      key: 'league_activity_daily',
      name: 'Ligas com amigos: criadas, iniciadas e semanas fechadas por dia',
      description: 'Ligas criadas, ligas iniciadas e semanas fechadas, por dia.',
    },
    {
      series: [
        { event: 'league_created', label: 'Criadas' },
        { event: 'league_started', label: 'Iniciadas' },
        { event: 'league_week_closed', label: 'Semanas fechadas' },
      ],
    }
  ),
  trendsChart(
    {
      key: 'league_week_close_via',
      name: 'Como a semana fecha',
      description:
        'Semanas fechadas por todos prontos, pelo prazo ou pelo dono: mostra se os amigos marcam pronto ou o prazo faz o trabalho.',
    },
    { series: [{ event: 'league_week_closed' }], breakdown: 'via', display: 'ActionsBarValue' }
  ),
  funnelChart(
    {
      key: 'league_creation_funnel',
      name: 'Da liga criada à primeira semana fechada',
      description:
        'Liga criada, segundo técnico com clube, liga iniciada e primeira semana fechada, em até 14 dias.',
    },
    {
      steps: [
        'league_created',
        { event: 'league_club_taken', properties: { humans: { regex: '^([2-9]|[1-9][0-9]+)$' } } },
        'league_started',
        'league_week_closed',
      ],
      windowDays: 14,
    }
  ),
  trendsChart(
    {
      key: 'league_humans_ready',
      name: 'Prontos por semana',
      description:
        'Técnicos na liga contra técnicos prontos em cada fechamento, e quantos a IA jogou: mostra com que frequência um amigo falta.',
    },
    {
      series: [
        { event: 'league_week_closed', math: 'avg', mathProperty: 'humans', label: 'Técnicos' },
        {
          event: 'league_week_closed',
          math: 'avg',
          mathProperty: 'humans_ready',
          label: 'Prontos',
        },
        { event: 'league_week_closed', math: 'avg', mathProperty: 'ai_played', label: 'IA jogou' },
        { event: 'league_ready_set', label: 'Marcações de pronto' },
      ],
    }
  ),
];
