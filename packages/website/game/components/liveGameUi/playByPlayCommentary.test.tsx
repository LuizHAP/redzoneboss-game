import type { SimulationEvent } from '@endzone/shared/types/simulation';
import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { PlayByPlayCommentary } from './playByPlayCommentary';

import type { TeamInfo } from '@game/lib/gamePlay/types';

const kick = (result: string, description: string): SimulationEvent => ({
  timestamp: 1,
  gameId: 'g1',
  quarter: 2,
  time: 'Q2 0:04 TB',
  eventType: result === 'field_goal' ? 'scoring' : 'play',
  description,
  details: { playType: 'field_goal', result, points: result === 'field_goal' ? 3 : 0 },
});

// A missed field goal reads "is NO GOOD", which contains "GOOD", so it got the FG badge too.
describe('PlayByPlayCommentary', () => {
  // RED-50: on the light theme the play's description was white on a light background.
  it("writes each row in the theme's text colors, never fixed white", () => {
    const { container } = render(
      <PlayByPlayCommentary plays={[kick('missed', 'TB 52-yard field goal is NO GOOD')]} />
    );

    expect(container.querySelectorAll('.text-white, [class*="text-white/"]')).toHaveLength(0);
    expect(screen.getByText('TB 52-yard field goal is NO GOOD')).toHaveClass('text-foreground');
  });

  it('badges a made field goal, not a missed one', () => {
    render(
      <PlayByPlayCommentary
        plays={[
          kick('field_goal', 'TB 44-yard field goal is GOOD'),
          kick('missed', 'TB 52-yard field goal is NO GOOD'),
        ]}
      />
    );

    expect(screen.getAllByText('FG!')).toHaveLength(1);
  });

  // An Indianapolis play on its own 17 read "at Packers 17" in a Packers home game
  it("names the spot from the side of the team with the ball, the away team's too", () => {
    const { container } = render(
      <PlayByPlayCommentary
        homeTeamName="Packers"
        awayTeamName="Colts"
        plays={[
          {
            timestamp: 1,
            gameId: 'g1',
            quarter: 2,
            time: 'Q2 9:00 IND',
            eventType: 'play',
            description: 'Taylor runs up the middle for 4 yards',
            details: {
              down: 1,
              distance: 10,
              fieldPosition: 'Own 17',
              outcome: {
                playType: 'run',
                result: 'rush',
                yardsGained: 4,
                isFirstDown: false,
                isTurnover: false,
                isScoring: false,
                description: 'Taylor runs up the middle for 4 yards',
                timeElapsed: 0,
                offenseTeamId: 'team-ind',
                offenseTeamAbbreviation: 'IND',
              },
            },
          },
        ]}
      />
    );

    expect(container.textContent).toContain('at Own 17');
    expect(container.textContent).not.toContain('Packers 17');
  });

  // team-gb always read as the home team and team-min as the away team, whatever teams played
  it('names a team id in a description after that team', () => {
    render(
      <PlayByPlayCommentary
        homeTeamName="Browns"
        awayTeamName="Packers"
        plays={[
          {
            timestamp: 1,
            gameId: 'g1',
            quarter: 1,
            time: 'Q1 12:00 GB',
            eventType: 'play',
            description: 'Flag on team-gb, team-min and team-nep',
            details: {},
          },
        ]}
      />
    );

    expect(screen.getByText('Flag on Packers, Vikings and Patriots')).toBeTruthy();
  });

  it("shows the offense's logo next to each play, from the team it belongs to", () => {
    const colts: TeamInfo = {
      id: 'team-ind',
      city: 'Indianapolis',
      name: 'Colts',
      abbreviation: 'IND',
      primaryColor: '#002c5f',
      secondaryColor: '#a2aaad',
      logoUrl: '/logos/ind.png',
    };
    render(
      <PlayByPlayCommentary
        homeTeam={colts}
        plays={[
          {
            timestamp: 1,
            gameId: 'g1',
            quarter: 2,
            time: 'Q2 9:00 IND',
            eventType: 'play',
            description: 'Taylor runs up the middle for 4 yards',
            details: {
              outcome: {
                playType: 'run',
                result: 'rush',
                yardsGained: 4,
                isFirstDown: false,
                isTurnover: false,
                isScoring: false,
                description: 'Taylor runs up the middle for 4 yards',
                timeElapsed: 0,
                offenseTeamId: 'team-ind',
                offenseTeamAbbreviation: 'IND',
              },
            },
          },
        ]}
      />
    );

    expect(screen.getByRole('img', { name: 'Indianapolis Colts' }).tagName).toBe('IMG');
  });
});
