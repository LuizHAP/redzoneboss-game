import type { HubGame, HubWeekCard } from '@endzone/shared/types/hub';
import { describe, expect, it } from 'vitest';

import type { AgendaSource } from './types';
import { weekGameItem } from './weekGameItem';

import { makeHubSnapshot, weekSevenGame } from '@game/__tests__/mocks/hubSnapshot';
import { makeDraftBlock } from '@game/__tests__/mocks/pendingDecisions';

function sourceWith(
  weekCard: Partial<HubWeekCard> = {},
  overrides: Partial<AgendaSource> = {}
): AgendaSource {
  const snapshot = makeHubSnapshot();
  return {
    ...snapshot,
    weekCard: { ...snapshot.weekCard!, ...weekCard },
    firstGamePending: false,
    ...overrides,
  };
}

const inProgress: Partial<HubWeekCard> = {
  state: 'inProgress',
  game: { ...weekSevenGame, status: 'in_progress', live: { quarter: 3, clock: '8:12' } },
};

describe('the week game item', () => {
  it('names the week, the opponent and the kickoff on game day', () => {
    expect(weekGameItem(sourceWith())).toEqual({
      kind: 'link',
      type: 'game',
      title: 'Week 7 game',
      reason: 'Saints, 1:00 PM',
      tone: 'urgent',
      cta: 'Play',
      to: `/play/game/${weekSevenGame.id}`,
      feature: null,
    });
  });

  it('adds the stadium when the game has one', () => {
    const game: HubGame = {
      ...weekSevenGame,
      matchup: { division: null, stadium: 'Lambeau Field' },
    };
    expect(weekGameItem(sourceWith({ game }))?.reason).toBe('Saints at Lambeau Field, 1:00 PM');
  });

  it('reads the opponent from either side', () => {
    const snapshot = makeHubSnapshot();
    const away = { ...snapshot.team, id: weekSevenGame.away.team.id };
    expect(weekGameItem({ ...sourceWith(), team: away })?.reason).toBe('Packers, 1:00 PM');
  });

  it('resumes a game in progress with its clock', () => {
    expect(weekGameItem(sourceWith(inProgress))).toMatchObject({
      type: 'game',
      title: 'Week 7 game',
      reason: 'In progress · Q3 8:12',
      cta: 'Resume',
    });
  });

  it.each([
    ['wild_card', 'Wild Card game'],
    ['divisional', 'Divisional game'],
    ['conference', 'Conference Championship'],
    ['super_bowl', 'Super Bowl'],
  ] as const)('names the %s round', (playoffRound, title) => {
    const game: HubGame = { ...weekSevenGame, week: 19, playoffRound };
    expect(weekGameItem(sourceWith({ game }))?.title).toBe(title);
  });

  it.each([
    ['the week is done', { state: 'weekDone' }],
    ['the season has no game', { state: 'noGames', game: null }],
    ['the season is complete', { state: 'seasonComplete' }],
    ['it is a bye', { state: 'weekDone', game: null, offWeek: 'bye' }],
    ['game day has no game', { state: 'gameDay', game: null }],
  ] as const)('gives nothing when %s', (_name, weekCard) => {
    expect(weekGameItem(sourceWith(weekCard))).toBeNull();
  });

  it('gives nothing with no week card', () => {
    expect(weekGameItem({ ...sourceWith(), weekCard: null })).toBeNull();
  });

  it('gives nothing while the draft is open, and the game once it is complete', () => {
    expect(weekGameItem(sourceWith({}, { draft: makeDraftBlock() }))).toBeNull();
    expect(
      weekGameItem(sourceWith({}, { draft: makeDraftBlock({ state: 'on_clock' }) }))
    ).toBeNull();
    const complete = makeDraftBlock({ state: 'complete' });
    expect(weekGameItem(sourceWith({}, { draft: complete }))?.type).toBe('game');
  });
});

describe('the first game item', () => {
  it("takes the game's place for an account that never finished a game", () => {
    expect(weekGameItem(sourceWith({}, { firstGamePending: true }))).toEqual({
      kind: 'link',
      type: 'first_game',
      title: 'Play your first game',
      reason: 'Saints, 1:00 PM',
      tone: 'urgent',
      cta: 'Play',
      to: `/play/game/${weekSevenGame.id}`,
      feature: null,
    });
  });

  it('resumes the first game in progress', () => {
    expect(weekGameItem(sourceWith(inProgress, { firstGamePending: true }))).toMatchObject({
      type: 'first_game',
      title: 'Play your first game',
      reason: 'In progress · Q3 8:12',
      cta: 'Resume',
    });
  });

  it('gives nothing when the game cannot be played now', () => {
    const draft = makeDraftBlock();
    expect(weekGameItem(sourceWith({}, { firstGamePending: true, draft }))).toBeNull();
    expect(weekGameItem(sourceWith({ state: 'weekDone' }, { firstGamePending: true }))).toBeNull();
  });
});
