import { render, screen } from '@testing-library/react';
import { useTheme } from 'next-themes';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { BroadcastScoreboard } from './broadcastScoreboard/broadcastScoreboard';
import { CoinTossScene } from './coinTossScene/coinTossScene';

import { contrastRatio } from '@game/lib/teamColor/readableTeamColor';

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

function inlineBackground(element: HTMLElement): string {
  const [r, g, b] = (element.style.backgroundColor.match(/\d+/g) ?? []).map(Number) as [
    number,
    number,
    number,
  ];
  return `#${[r, g, b].map((c) => c.toString(16).padStart(2, '0')).join('')}`;
}

function renderScoreboard() {
  return render(
    <BroadcastScoreboard
      homeTeam={PACKERS}
      awayTeam={RAIDERS}
      homeScore={21}
      awayScore={14}
      homeTimeouts={3}
      awayTimeouts={3}
      quarter={2}
      secondsLeft={300}
      possession="home"
      down={{ down: 1, distance: 10, firstDownMarker: 35 }}
      isFinal={false}
    />
  );
}

beforeEach(() => {
  vi.mocked(useTheme).mockReturnValue({ resolvedTheme: 'dark' } as ReturnType<typeof useTheme>);
});

// In the dark theme, Green Bay's green score and abbreviations nearly vanished on the scoreboard and
// the kickoff: team colors were used as text straight.
describe('team-colored text in the live game, dark theme', () => {
  it("reads each scoreboard box's abbreviation at 4.5:1 or more on the box, and the scores in the theme's ink", () => {
    renderScoreboard();

    for (const box of screen.getAllByTestId('team-box')) {
      expect(contrastRatio(inlineColor(box), inlineBackground(box))).toBeGreaterThanOrEqual(4.5);
    }
    for (const score of screen.getAllByTestId('team-score')) {
      expect(score.style.color).toBe('');
    }
  });

  it("reads each coin face's abbreviation at 4.5:1 or more on its team's color", () => {
    render(<CoinTossScene homeTeam={PACKERS} awayTeam={RAIDERS} result={null} />);

    for (const side of ['home', 'away']) {
      const face = screen.getByTestId(`coin-face-${side}`);
      const abbreviation = face.querySelector('span') as HTMLElement;
      expect(
        contrastRatio(inlineColor(abbreviation), inlineBackground(face))
      ).toBeGreaterThanOrEqual(4.5);
    }
  });
});
