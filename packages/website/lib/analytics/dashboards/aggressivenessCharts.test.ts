import { describe, expect, it } from 'vitest';

import { AGGRESSIVENESS_CHARTS } from './aggressivenessCharts';
import { ENGAGEMENT_DASHBOARD } from './engagementDashboard';

const chartOf = (key: string) => AGGRESSIVENESS_CHARTS.find((chart) => chart.key === key);

describe("the team aggressiveness's charts", () => {
  it('sit on the engagement dashboard', () => {
    const keys = ENGAGEMENT_DASHBOARD.charts.map((chart) => chart.key);

    for (const chart of AGGRESSIVENESS_CHARTS) expect(keys).toContain(chart.key);
    expect(AGGRESSIVENESS_CHARTS.map((chart) => chart.key)).toEqual([
      'live_pause_menu_opened_by_trigger',
      'coach_aggressiveness_choices',
      'plays_by_aggressiveness',
    ]);
  });

  it('count the menu openings per day by trigger', () => {
    const chart = chartOf('live_pause_menu_opened_by_trigger');
    const source = chart?.query.source;

    expect(chart?.name).toBe('Menu de pausa abertos');
    expect(chart?.events).toEqual(['live_pause_menu_opened']);
    expect(source?.series).toEqual([
      expect.objectContaining({ event: 'live_pause_menu_opened', math: 'total' }),
    ]);
    expect(source?.interval).toBe('day');
    expect(source?.breakdownFilter).toEqual({
      breakdowns: [{ property: 'trigger', type: 'event' }],
    });
  });

  it('count the coaches choosing a level, by the level chosen, as a bar value', () => {
    const chart = chartOf('coach_aggressiveness_choices');
    const source = chart?.query.source;

    expect(chart?.name).toBe('Agressividade escolhida pelo técnico');
    expect(source?.series).toEqual([
      expect.objectContaining({ event: 'live_aggressiveness_changed', math: 'dau' }),
    ]);
    expect(source?.breakdownFilter).toEqual({ breakdowns: [{ property: 'to', type: 'event' }] });
    expect(source?.trendsFilter).toEqual({ display: 'ActionsBarValue' });
  });

  it('split the plays called by the level the offense played at, as a pie', () => {
    const chart = chartOf('plays_by_aggressiveness');
    const source = chart?.query.source;

    expect(chart?.name).toBe('Jogadas por nível de agressividade');
    expect(chart?.events).toEqual(['play_called']);
    expect(source?.breakdownFilter).toEqual({
      breakdowns: [{ property: 'aggressiveness', type: 'event' }],
    });
    expect(source?.trendsFilter).toEqual({ display: 'ActionsPie' });
  });
});
