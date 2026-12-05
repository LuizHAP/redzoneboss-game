import { trendsChart } from './chartQueries';
import type { ChartDefinition } from './types';

export const AGGRESSIVENESS_CHARTS: ChartDefinition[] = [
  trendsChart(
    {
      key: 'live_pause_menu_opened_by_trigger',
      name: 'Menu de pausa abertos',
      description:
        'Aberturas do menu de pausa por dia, pela tecla ESC, pelo botão Menu ou sozinho numa decisão de 4ª descida.',
    },
    { series: [{ event: 'live_pause_menu_opened' }], breakdown: 'trigger' }
  ),
  trendsChart(
    {
      key: 'coach_aggressiveness_choices',
      name: 'Agressividade escolhida pelo técnico',
      description:
        'Técnicos únicos que mudaram a agressividade do time numa partida ao vivo, pela escolha feita: Automático, Conservador, Equilibrado ou Agressivo.',
    },
    {
      series: [{ event: 'live_aggressiveness_changed', math: 'dau' }],
      breakdown: 'to',
      display: 'ActionsBarValue',
    }
  ),
  trendsChart(
    {
      key: 'plays_by_aggressiveness',
      name: 'Jogadas por nível de agressividade',
      description: 'Jogadas das partidas ao vivo pelo nível em que o ataque jogou.',
    },
    { series: [{ event: 'play_called' }], breakdown: 'aggressiveness', display: 'ActionsPie' }
  ),
];
