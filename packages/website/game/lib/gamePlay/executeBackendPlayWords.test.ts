import { afterEach, describe, expect, it, vi } from 'vitest';

import { executeBackendPlay } from './executeBackendPlay';
import type { LivePlay, TeamInfo } from './types';

const team = (id: string, abbreviation: string): TeamInfo => ({
  id,
  name: abbreviation,
  city: abbreviation,
  abbreviation,
  primaryColor: '#111111',
  secondaryColor: '#222222',
});

const respond = (play: Partial<LivePlay>, gameState: object) =>
  vi.stubGlobal(
    'fetch',
    vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({
        success: true,
        data: {
          play: {
            down: 1,
            distance: 10,
            yardLine: 30,
            offense: 'home',
            playType: 'run',
            result: 'rush',
            yardsGained: 4,
            description: '',
            points: 0,
            isFirstDown: false,
            isTurnover: false,
            isSack: false,
            highlight: null,
            ...play,
          },
          gameState: { possession: 'home', isCompleted: false, ...gameState },
          nextDown: { down: 2, distance: 6, yardLine: 34 },
        },
      }),
    })
  );

const highlightsOf = async () => {
  const result = await executeBackendPlay(
    'game-1',
    'auto',
    undefined,
    team('home-1', 'TB'),
    team('away-1', 'ATL'),
    { teamId: 'home-1', isHome: true },
    null
  );
  if (result.kind !== 'played') throw new Error(`expected a play, got ${result.kind}`);
  return result.highlights;
};

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('executeBackendPlay, the moments between plays', () => {
  it("brings the quarter's end when the server's clock moved to the next one", async () => {
    respond(
      { quarter: 1, time: '0:05' },
      { quarter: 2, timeRemaining: '15:00', homeScore: 0, awayScore: 0 }
    );

    expect((await highlightsOf()).map(({ kind }) => kind)).toEqual(['routine', 'end_of_quarter']);
  });

  it('weighs a field goal against the score before it, and keeps the clock it ended the game at', async () => {
    respond(
      {
        quarter: 4,
        time: '0:04',
        playType: 'field_goal',
        result: 'field_goal',
        points: 3,
        scoringTeam: 'home',
        highlight: { kind: 'field_goal', label: '45-YARD FIELD GOAL' },
      },
      { quarter: 4, timeRemaining: '0:00', homeScore: 20, awayScore: 17, isCompleted: true }
    );

    const [kick] = await highlightsOf();
    expect(kick?.decisive).toEqual({ endedGameAt: '0:00' });
    expect(kick?.score).toEqual({ home: 20, away: 17 });
  });
});

// The play-by-play's "RET 30" needs the return, which a kickoff after a score carried only in its path
describe('executeBackendPlay, the follow-ups in the log', () => {
  it("logs a kickoff's return yards, read from its path", async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({
        ok: true,
        json: async () => ({
          success: true,
          data: {
            play: {
              quarter: 4,
              time: '0:38',
              down: 1,
              distance: 10,
              yardLine: 82,
              offense: 'home',
              playType: 'pass',
              result: 'touchdown',
              yardsGained: 18,
              description: '',
              points: 6,
              isFirstDown: false,
              isTurnover: false,
              isSack: false,
              scoringTeam: 'home',
              highlight: { kind: 'touchdown', label: 'TOUCHDOWN' },
            },
            followUps: [
              {
                playType: 'kickoff',
                result: 'kickoff',
                description: '',
                team: 'home',
                points: 0,
                highlight: null,
                quarter: 4,
                path: {
                  segments: [
                    { kind: 'kick', from: 35, to: 103, team: 'offense' },
                    { kind: 'ground', from: 103, to: 70, team: 'defense' },
                  ],
                },
              },
            ],
            gameState: {
              possession: 'away',
              isCompleted: false,
              quarter: 4,
              timeRemaining: '0:38',
              homeScore: 6,
              awayScore: 0,
            },
            nextDown: { down: 1, distance: 10, yardLine: 30 },
          },
        }),
      })
    );

    const result = await executeBackendPlay(
      'game-1',
      'auto',
      undefined,
      team('home-1', 'TB'),
      team('away-1', 'ATL'),
      {
        teamId: 'home-1',
        isHome: true,
      },
      null
    );
    if (result.kind !== 'played') throw new Error(`expected a play, got ${result.kind}`);

    expect(result.followUpEvents[0]?.details).toMatchObject({
      playType: 'kickoff',
      returnYards: 33,
    });
  });
});
