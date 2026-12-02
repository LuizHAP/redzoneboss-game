import { describe, expect, it } from 'vitest';

import { ENGAGEMENT_DASHBOARD } from './engagementDashboard';
import { IDEA_CHARTS } from './ideaCharts';
import { LEAGUE_CHARTS } from './leagueCharts';

const chartOf = (key: string) => LEAGUE_CHARTS.find((chart) => chart.key === key);

describe("the friends leagues' charts", () => {
  it('sit on the engagement dashboard right after the ideas charts', () => {
    const keys = ENGAGEMENT_DASHBOARD.charts.map((chart) => chart.key);
    const at = keys.indexOf('league_activity_daily');

    expect(keys[at - 1]).toBe(IDEA_CHARTS[IDEA_CHARTS.length - 1]!.key);
    expect(keys.slice(at, at + LEAGUE_CHARTS.length)).toEqual([
      'league_activity_daily',
      'league_week_close_via',
      'league_creation_funnel',
      'league_humans_ready',
    ]);
  });

  it('count leagues created, started and weeks closed per day, over 30 days', () => {
    const chart = chartOf('league_activity_daily');
    const source = chart?.query.source;

    expect(chart?.events).toEqual(['league_created', 'league_started', 'league_week_closed']);
    expect(source?.series).toEqual([
      expect.objectContaining({ event: 'league_created', custom_name: 'Criadas' }),
      expect.objectContaining({ event: 'league_started', custom_name: 'Iniciadas' }),
      expect.objectContaining({ event: 'league_week_closed', custom_name: 'Semanas fechadas' }),
    ]);
    expect(source?.interval).toBe('day');
    expect(source?.trendsFilter).toEqual({ display: 'ActionsLineGraph' });
    expect(source?.dateRange).toEqual({ date_from: '-30d' });
  });

  it('break the closed weeks down by how they closed', () => {
    const source = chartOf('league_week_close_via')?.query.source;

    expect(source?.series).toEqual([expect.objectContaining({ event: 'league_week_closed' })]);
    expect(source?.breakdownFilter).toEqual({ breakdowns: [{ property: 'via', type: 'event' }] });
    expect(source?.trendsFilter).toEqual({ display: 'ActionsBarValue' });
  });

  it('follow a league from creation to its first closed week within 14 days', () => {
    const source = chartOf('league_creation_funnel')?.query.source;

    expect(source?.kind).toBe('FunnelsQuery');
    expect(source?.series).toEqual([
      expect.objectContaining({ event: 'league_created' }),
      expect.objectContaining({
        event: 'league_club_taken',
        properties: [
          { key: 'humans', value: '^([2-9]|[1-9][0-9]+)$', operator: 'regex', type: 'event' },
        ],
      }),
      expect.objectContaining({ event: 'league_started' }),
      expect.objectContaining({ event: 'league_week_closed' }),
    ]);
    expect(source?.funnelsFilter).toEqual(
      expect.objectContaining({ funnelWindowInterval: 14, funnelWindowIntervalUnit: 'day' })
    );
  });

  it('average the humans, the ready humans and the AI plays of each close', () => {
    const chart = chartOf('league_humans_ready');
    const source = chart?.query.source;

    expect(chart?.events).toEqual(['league_week_closed', 'league_ready_set']);
    expect(source?.series).toEqual([
      expect.objectContaining({ math: 'avg', math_property: 'humans', custom_name: 'Técnicos' }),
      expect.objectContaining({
        math: 'avg',
        math_property: 'humans_ready',
        custom_name: 'Prontos',
      }),
      expect.objectContaining({ math: 'avg', math_property: 'ai_played', custom_name: 'IA jogou' }),
      expect.objectContaining({ event: 'league_ready_set', custom_name: 'Marcações de pronto' }),
    ]);
    expect(source?.dateRange).toEqual({ date_from: '-30d' });
  });
});
