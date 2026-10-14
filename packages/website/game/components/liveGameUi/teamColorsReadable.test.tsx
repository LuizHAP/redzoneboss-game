import { render, screen } from '@testing-library/react';
import { useTheme } from 'next-themes';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { KickoffModal } from './kickoffModal/kickoffModal';
import { ScoreDisplay } from './scoreDisplay';

import { contrastRatio, mixColors } from '@game/lib/teamColor/readableTeamColor';

vi.mock('next-themes', () => ({ useTheme: vi.fn() }));

const PACKERS = {
  id: 'team-gb',
  name: 'Packers',
  city: 'Green Bay',
  abbreviation: 'GB',
  primaryColor: '#203731',
  secondaryColor: '#FFB612',
};
const RAIDERS = {
  id: 'team-lv',
  name: 'Raiders',
  city: 'Las Vegas',
  abbreviation: 'LV',
  primaryColor: '#000000',
  secondaryColor: '#A5ACAF',
};

function inlineColor(element: HTMLElement): string {
  const [r, g, b] = (element.style.color.match(/\d+/g) ?? []).map(Number) as [
    number,
    number,
    number,
  ];
  return `#${[r, g, b].map((c) => c.toString(16).padStart(2, '0')).join('')}`;
}

function renderScoreboard() {
  return render(
    <ScoreDisplay
      homeTeam={PACKERS}
      awayTeam={RAIDERS}
      score={{
        home: 21,
        away: 14,
        homeByQuarter: [7, 14, 0, 0, 0],
        awayByQuarter: [7, 7, 0, 0, 0],
      }}
      clock={{ quarter: 2, timeRemaining: 300, playClockRemaining: 40, isRunning: true }}
      homeTimeouts={3}
      awayTimeouts={3}
      isHomePossession
    />
  );
}

function scoreboardTeamColors(): string[] {
  return ['21', '14', 'GB', 'LV'].flatMap((text) =>
    screen
      .getAllByText(text)
      .filter((element) => element.style.color !== '')
      .map(inlineColor)
  );
}

beforeEach(() => {
  vi.mocked(useTheme).mockReturnValue({ resolvedTheme: 'dark' } as ReturnType<typeof useTheme>);
});

// In the dark theme, Green Bay's green score and abbreviations nearly vanished on the scoreboard and
// the kickoff: team colors were used as text straight.
describe('team-colored text in the live game, dark theme', () => {
  it("reads the scoreboard's score and abbreviation at 4.5:1 or more", () => {
    renderScoreboard();

    // The abbreviation sits on the team's own 19% tint over the panel, the score on the panel
    const backgrounds: Record<string, string> = {
      '21': '#0a0a0a',
      '14': '#0a0a0a',
      GB: mixColors(PACKERS.primaryColor, '#0a0a0a', 0.19),
      LV: mixColors(RAIDERS.primaryColor, '#0a0a0a', 0.19),
    };
    for (const [text, background] of Object.entries(backgrounds)) {
      const colored = screen.getAllByText(text).filter((element) => element.style.color !== '');
      expect(colored.length).toBeGreaterThan(0);
      for (const element of colored) {
        expect(contrastRatio(inlineColor(element), background)).toBeGreaterThanOrEqual(4.5);
      }
    }
  });

  it("reads the kickoff's abbreviations at 4.5:1 or more", () => {
    render(
      <KickoffModal
        isOpen
        homeTeam={PACKERS}
        awayTeam={RAIDERS}
        result={{
          kickingTeamId: 'team-gb',
          receivingTeamId: 'team-lv',
          kickDistance: 65,
          ballCaughtAt: 5,
          returnYards: 20,
          startingYardLine: 25,
          isTouchback: false,
        }}
        onContinue={vi.fn()}
      />
    );

    for (const element of [...screen.getAllByText('GB'), ...screen.getAllByText('LV')]) {
      expect(contrastRatio(inlineColor(element), '#262626')).toBeGreaterThanOrEqual(4.5);
    }
  });
});

// The broadcast page is black in both themes, but the light theme lifted Green Bay's score to a
// near white as if the scoreboard sat on a grey panel.
describe('team-colored text in the live game, light theme', () => {
  it('shows the scoreboard in the same team shades as the dark theme', () => {
    const { unmount } = renderScoreboard();
    const darkColors = scoreboardTeamColors();
    unmount();

    vi.mocked(useTheme).mockReturnValue({ resolvedTheme: 'light' } as ReturnType<typeof useTheme>);
    renderScoreboard();

    expect(scoreboardTeamColors()).toEqual(darkColors);
  });
});
