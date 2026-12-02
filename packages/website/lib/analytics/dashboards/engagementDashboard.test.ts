import { describe, expect, it } from 'vitest';

import { ENGAGEMENT_DASHBOARD } from './engagementDashboard';

const seriesOf = (key: string) =>
  ENGAGEMENT_DASHBOARD.charts.find((chart) => chart.key === key)?.query.source.series;

const filter = (key: string, value: string | boolean) => ({
  key,
  value,
  operator: 'exact',
  type: 'event',
});

describe('the playoff charts of the engagement dashboard', () => {
  it('counts only the advances of players whose team is out of the playoffs', () => {
    expect(seriesOf('playoff_advances_by_how')).toEqual([
      expect.objectContaining({
        event: 'week_advanced',
        properties: [filter('playoff', true), filter('out_of_playoffs', true)],
      }),
    ]);
  });

  it('counts how watched rounds end, leaving out the ends of single games', () => {
    expect(seriesOf('playoff_watches_ended_by_how')).toEqual([
      expect.objectContaining({
        event: 'playoff_watch_ended',
        properties: [filter('view', 'round')],
      }),
    ]);
  });
});

describe('the news charts of the engagement dashboard', () => {
  it('no longer charts the Central news follow, whose block is gone', () => {
    expect(seriesOf('news_central_follow')).toBeUndefined();
  });

  it('breaks the filter use down by type', () => {
    expect(seriesOf('news_filters_by_type')).toEqual([
      expect.objectContaining({ event: 'news_filtered' }),
    ]);
    expect(
      ENGAGEMENT_DASHBOARD.charts.find((chart) => chart.key === 'news_filters_by_type')?.query
        .source.breakdownFilter
    ).toMatchObject({ breakdowns: [{ property: 'type' }] });
  });
});

describe('the job security charts of the engagement dashboard', () => {
  const chartOf = (key: string) => ENGAGEMENT_DASHBOARD.charts.find((chart) => chart.key === key);

  it('breaks the dismissals down by reason and by week', () => {
    expect(seriesOf('coach_dismissals_by_reason')).toEqual([
      expect.objectContaining({ event: 'coach_dismissed' }),
    ]);
    expect(chartOf('coach_dismissals_by_reason')?.query.source.breakdownFilter).toMatchObject({
      breakdowns: [{ property: 'reason' }],
    });
    expect(chartOf('coach_dismissals_by_week')?.query.source.breakdownFilter).toMatchObject({
      breakdowns: [{ property: 'week' }],
    });
  });

  it('breaks the accepted offers down by the strength rank of the team', () => {
    expect(seriesOf('job_offers_by_strength_rank')).toEqual([
      expect.objectContaining({ event: 'job_offer_accepted' }),
    ]);
    expect(chartOf('job_offers_by_strength_rank')?.query.source.breakdownFilter).toMatchObject({
      breakdowns: [{ property: 'offer_strength_rank' }],
    });
  });

  it('counts how often the job status is shown, by status', () => {
    expect(seriesOf('job_status_viewed_daily')).toEqual([
      expect.objectContaining({ event: 'job_status_viewed' }),
    ]);
    expect(chartOf('job_status_viewed_daily')?.query.source.breakdownFilter).toMatchObject({
      breakdowns: [{ property: 'status' }],
    });
  });
});

describe('the press conference charts of the engagement dashboard', () => {
  const chartOf = (key: string) => ENGAGEMENT_DASHBOARD.charts.find((chart) => chart.key === key);

  it('breaks the answers down by tone', () => {
    expect(seriesOf('press_answers_by_tone')).toEqual([
      expect.objectContaining({ event: 'press_answered' }),
    ]);
    expect(chartOf('press_answers_by_tone')?.query.source.breakdownFilter).toMatchObject({
      breakdowns: [{ property: 'tone' }],
    });
  });

  it('counts the answered questions against the expired ones', () => {
    expect(seriesOf('press_answered_expired_daily')).toEqual([
      expect.objectContaining({ event: 'press_answered' }),
      expect.objectContaining({ event: 'press_question_expired' }),
    ]);
  });

  it('breaks the answers down by how often the tone was repeated', () => {
    expect(chartOf('press_answers_by_repeats')?.query.source.breakdownFilter).toMatchObject({
      breakdowns: [{ property: 'repeats' }],
    });
  });
});

describe('the coach ranking charts of the engagement dashboard', () => {
  const chartOf = (key: string) => ENGAGEMENT_DASHBOARD.charts.find((chart) => chart.key === key);

  it('counts the ranking views by board', () => {
    expect(seriesOf('ranking_views_by_board_daily')).toEqual([
      expect.objectContaining({ event: 'ranking_viewed' }),
    ]);
    expect(chartOf('ranking_views_by_board_daily')?.query.source.breakdownFilter).toMatchObject({
      breakdowns: [{ property: 'board' }],
    });
  });

  it('breaks the visibility changes down by the choice made', () => {
    expect(seriesOf('ranking_visibility_changes')).toEqual([
      expect.objectContaining({ event: 'ranking_visibility_changed' }),
    ]);
    expect(chartOf('ranking_visibility_changes')?.query.source.breakdownFilter).toMatchObject({
      breakdowns: [{ property: 'visible' }],
    });
  });
});

describe('the market charts of the engagement dashboard', () => {
  const chartOf = (key: string) => ENGAGEMENT_DASHBOARD.charts.find((chart) => chart.key === key);

  it('breaks the views down by tab and the offers by result', () => {
    expect(chartOf('market_views_by_tab_daily')?.query.source.breakdownFilter).toMatchObject({
      breakdowns: [{ property: 'tab' }],
    });
    expect(chartOf('free_agent_offers_by_result')?.query.source.breakdownFilter).toMatchObject({
      breakdowns: [{ property: 'result' }],
    });
  });

  it('breaks down by reason only the offers that were refused', () => {
    expect(seriesOf('free_agent_refusals_by_reason')).toEqual([
      expect.objectContaining({
        event: 'free_agent_offer_made',
        properties: [filter('result', 'refused')],
      }),
    ]);
    expect(chartOf('free_agent_refusals_by_reason')?.query.source.breakdownFilter).toMatchObject({
      breakdowns: [{ property: 'reason' }],
    });
  });

  it('counts the releases per day', () => {
    expect(seriesOf('player_releases_daily')).toEqual([
      expect.objectContaining({ event: 'player_released' }),
    ]);
  });

  it("counts the live field's replays by speed", () => {
    expect(seriesOf('live_replays_by_speed')).toEqual([
      expect.objectContaining({ event: 'live_play_replayed' }),
    ]);
    expect(chartOf('live_replays_by_speed')?.query.source.breakdownFilter).toMatchObject({
      breakdowns: [{ property: 'speed' }],
    });
  });

  it("counts the live field's replays by the play's type", () => {
    expect(seriesOf('live_replays_by_play_type')).toEqual([
      expect.objectContaining({ event: 'live_play_replayed' }),
    ]);
    expect(chartOf('live_replays_by_play_type')?.query.source.breakdownFilter).toMatchObject({
      breakdowns: [{ property: 'play_type' }],
    });
  });

  it('counts the renewal views, the offers by result and the players who left', () => {
    expect(seriesOf('renewal_views_by_state_daily')).toEqual([
      expect.objectContaining({ event: 'renewals_viewed' }),
    ]);
    expect(chartOf('renewal_offers_by_result')?.query.source.breakdownFilter).toMatchObject({
      breakdowns: [{ property: 'result' }],
    });
    expect(seriesOf('renewal_players_left_daily')).toEqual([
      expect.objectContaining({
        event: 'renewal_players_left',
        math: 'sum',
        math_property: 'count',
      }),
    ]);
  });

  it("counts the coach's trades by result and the AI's proposals by answer", () => {
    expect(seriesOf('trades_by_result')).toEqual([
      expect.objectContaining({ event: 'trade_proposed' }),
    ]);
    expect(chartOf('trades_by_result')?.query.source.breakdownFilter).toMatchObject({
      breakdowns: [{ property: 'result' }],
    });
    expect(seriesOf('trade_proposals_by_answer')).toEqual([
      expect.objectContaining({ event: 'trade_proposal_answered' }),
    ]);
    expect(chartOf('trade_proposals_by_answer')?.query.source.breakdownFilter).toMatchObject({
      breakdowns: [{ property: 'answer' }],
    });
  });

  it('counts the draft views by state, the picks by author and the simulations by mode', () => {
    expect(seriesOf('draft_views_by_state_daily')).toEqual([
      expect.objectContaining({ event: 'draft_viewed' }),
    ]);
    expect(chartOf('draft_views_by_state_daily')?.query.source.breakdownFilter).toMatchObject({
      breakdowns: [{ property: 'state' }],
    });
    expect(chartOf('draft_picks_by_maker')?.query.source.breakdownFilter).toMatchObject({
      breakdowns: [{ property: 'by' }],
    });
    expect(chartOf('draft_simulations_by_mode')?.query.source.breakdownFilter).toMatchObject({
      breakdowns: [{ property: 'mode' }],
    });
    expect(chartOf('draft_passes_by_reason')?.query.source.breakdownFilter).toMatchObject({
      breakdowns: [{ property: 'reason' }],
    });
    expect(seriesOf('drafts_completed_daily')).toEqual([
      expect.objectContaining({ event: 'draft_completed' }),
    ]);
  });
});

describe('the Central decisions strip chart of the engagement dashboard', () => {
  it('counts the clicks of each strip destination as a bar per feature', () => {
    const features = [
      ['central.trade_proposals', 'Ofertas de troca'],
      ['central.renewals', 'Renovações'],
      ['central.draft', 'Draft'],
      ['central.roster_cut', 'Corte do elenco'],
      ['central.job', 'Cargo'],
    ];
    expect(seriesOf('central_clicks_by_destination')).toEqual(
      features.map(([feature, label]) =>
        expect.objectContaining({
          event: 'feature_used',
          custom_name: label,
          math: 'total',
          properties: [filter('feature', feature!)],
        })
      )
    );
    expect(
      ENGAGEMENT_DASHBOARD.charts.find((chart) => chart.key === 'central_clicks_by_destination')
        ?.query.source.trendsFilter
    ).toMatchObject({ display: 'ActionsBarValue' });
  });
});
