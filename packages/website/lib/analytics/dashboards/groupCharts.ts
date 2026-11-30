import { funnelChart, trendsChart } from './chartQueries';
import type { ChartDefinition } from './types';

export const GROUP_CHARTS: ChartDefinition[] = [
  trendsChart(
    {
      key: 'groups_created_joined_daily',
      name: 'Grupos: criados, entradas e convites abertos por dia',
      description: 'Grupos criados, entradas em grupos e convites abertos, por dia.',
    },
    {
      series: [
        { event: 'group_created', label: 'Criados' },
        { event: 'group_joined', label: 'Entradas' },
        { event: 'group_invite_opened', label: 'Convites abertos' },
      ],
    }
  ),
  trendsChart(
    {
      key: 'group_joins_by_via',
      name: 'Entradas em grupos por forma',
      description: 'Entradas digitando o código contra entradas pelo link do convite.',
    },
    { series: [{ event: 'group_joined' }], breakdown: 'via', display: 'ActionsBarValue' }
  ),
  funnelChart(
    {
      key: 'group_invite_to_join_funnel',
      name: 'Do convite à entrada no grupo',
      description: 'Quem abriu um link de convite e entrou no grupo pelo link em até 7 dias.',
    },
    {
      steps: ['group_invite_opened', { event: 'group_joined', properties: { via: 'link' } }],
      windowDays: 7,
    }
  ),
  trendsChart(
    {
      key: 'group_size_at_join',
      name: 'Tamanho dos grupos ao entrar',
      description:
        'Quantos membros o grupo tinha depois de cada entrada: mostra se os grupos enchem.',
    },
    { series: [{ event: 'group_joined' }], breakdown: 'member_count', display: 'ActionsBarValue' }
  ),
];
