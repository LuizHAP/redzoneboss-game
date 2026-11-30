import { describe, expect, it } from 'vitest';

import { COACHING_CHARTS } from './coachingCharts';
import { ENGAGEMENT_DASHBOARD } from './engagementDashboard';
import { GROUP_CHARTS } from './groupCharts';

const chartOf = (key: string) => GROUP_CHARTS.find((chart) => chart.key === key);

describe("the friends groups' charts", () => {
  it('sit on the engagement dashboard right after the coaching charts', () => {
    const keys = ENGAGEMENT_DASHBOARD.charts.map((chart) => chart.key);
    const at = keys.indexOf('groups_created_joined_daily');

    expect(keys[at - 1]).toBe(COACHING_CHARTS[COACHING_CHARTS.length - 1]!.key);
    expect(keys.slice(at, at + GROUP_CHARTS.length)).toEqual([
      'groups_created_joined_daily',
      'group_joins_by_via',
      'group_invite_to_join_funnel',
      'group_size_at_join',
    ]);
  });

  it('count the groups created, the joins and the invites opened, per day', () => {
    const chart = chartOf('groups_created_joined_daily');
    const source = chart?.query.source;

    expect(chart?.events).toEqual(['group_created', 'group_joined', 'group_invite_opened']);
    expect(source?.series).toEqual([
      expect.objectContaining({ event: 'group_created', custom_name: 'Criados' }),
      expect.objectContaining({ event: 'group_joined', custom_name: 'Entradas' }),
      expect.objectContaining({ event: 'group_invite_opened', custom_name: 'Convites abertos' }),
    ]);
    expect(source?.interval).toBe('day');
    expect(source?.trendsFilter).toEqual({ display: 'ActionsLineGraph' });
    expect(source?.dateRange).toEqual({ date_from: '-30d' });
  });

  it('break the joins down by how the coach joined', () => {
    const source = chartOf('group_joins_by_via')?.query.source;

    expect(source?.series).toEqual([expect.objectContaining({ event: 'group_joined' })]);
    expect(source?.breakdownFilter).toEqual({ breakdowns: [{ property: 'via', type: 'event' }] });
    expect(source?.trendsFilter).toEqual({ display: 'ActionsBarValue' });
  });

  it('follow an invite opened to a join by link within 7 days', () => {
    const source = chartOf('group_invite_to_join_funnel')?.query.source;

    expect(source?.kind).toBe('FunnelsQuery');
    expect(source?.series).toEqual([
      expect.objectContaining({ event: 'group_invite_opened' }),
      expect.objectContaining({
        event: 'group_joined',
        properties: [{ key: 'via', value: 'link', operator: 'exact', type: 'event' }],
      }),
    ]);
    expect(source?.funnelsFilter).toEqual(
      expect.objectContaining({ funnelWindowInterval: 7, funnelWindowIntervalUnit: 'day' })
    );
  });

  it('break the joins down by the members the group had after each', () => {
    const source = chartOf('group_size_at_join')?.query.source;

    expect(source?.series).toEqual([expect.objectContaining({ event: 'group_joined' })]);
    expect(source?.breakdownFilter).toEqual({
      breakdowns: [{ property: 'member_count', type: 'event' }],
    });
    expect(source?.trendsFilter).toEqual({ display: 'ActionsBarValue' });
  });
});
