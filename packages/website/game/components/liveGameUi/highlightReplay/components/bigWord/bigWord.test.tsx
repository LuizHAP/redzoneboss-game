import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { BigWord } from './bigWord';

import type { SceneWord, WordPart } from '@game/lib/gamePlay/replayTypes';
import type { TeamInfo } from '@game/lib/gamePlay/types';

const ATL: TeamInfo = {
  id: 'atl',
  name: 'Falcons',
  city: 'Atlanta',
  abbreviation: 'ATL',
  primaryColor: '#a71930',
  secondaryColor: '#000000',
};

const touchdown: SceneWord = {
  text: 'TOUCHDOWN',
  tone: 'team',
  team: 'home',
  start: 1000,
  end: 2800,
  size: 1,
  origin: 'left',
};

const word = (
  time: number,
  extra: Partial<SceneWord> = {},
  width = 1200,
  height = 260,
  line: WordPart[] | null = null
) =>
  render(
    <BigWord
      word={{ ...touchdown, ...extra }}
      time={time}
      size={{ width, height }}
      scale={width < 560 ? 0.75 : 1}
      team={ATL}
      teamOf={() => ATL}
      line={line}
    />
  );

const band = () => screen.getByTestId('big-word-band');
const text = () => screen.getByText(/TOUCHDOWN|FUMBLE|END OF Q1/);

describe('BigWord', () => {
  it("lays a band across the field in the team's main color, edged 4 px in its second", () => {
    word(1500);

    expect(band().style.backgroundColor).toBe('rgb(167, 25, 48)');
    expect(band().style.borderTop).toBe('4px solid rgb(0, 0, 0)');
    expect(band().style.borderBottom).toBe('4px solid rgb(0, 0, 0)');
    expect(text().style.color).toBe('rgb(255, 255, 255)');
  });

  it('writes the word in Oswald 700, slanted 8°, at the smaller of 34% high, 11.5% wide and 88 px', () => {
    word(1500);
    expect(text().className).toContain('font-display');
    expect(text().className).toContain('font-bold');
    expect(text().style.transform).toBe('skewX(-8deg)');
    expect(text().style.fontSize).toBe('88px');
  });

  it("is smaller on a phone, and 72% for the quarter's end", () => {
    const phone = word(1500, {}, 360, 190);
    expect(text().style.fontSize).toBe('41px');
    phone.unmount();
    word(1500, { text: 'END OF Q1', tone: 'neutral', team: null, size: 0.72, origin: 'center' });
    expect(screen.getByText('END OF Q1').style.fontSize).toBe('63px');
  });

  it('opens the band from its side in 180 ms, then slides the word 30 px in over 240 ms', () => {
    const before = word(1080);
    expect(screen.getByTestId('big-word-text').style.opacity).toBe('0');
    before.unmount();

    const opening = word(1090);
    expect(band().style.transformOrigin).toBe('left');
    expect(band().style.transform).toBe('scaleX(0.875)');
    opening.unmount();

    word(1200);
    expect(screen.getByTestId('big-word-text').style.transform).toBe('translateX(-3.8px)');
  });

  it('goes out in its last 200 ms, and is gone after', () => {
    const { unmount } = word(2700);
    expect(screen.getByTestId('big-word').style.opacity).toBe('0.5');
    unmount();

    word(2800);
    expect(screen.queryByTestId('big-word')).not.toBeInTheDocument();
  });

  it('shows a fumble in amber, the loose ball no team has yet', () => {
    word(1500, { text: 'FUMBLE', tone: 'amber', team: null, origin: 'center' });

    expect(band().style.backgroundColor).toBe('rgb(251, 191, 36)');
    expect(text().style.color).toBe('rgb(15, 5, 5)');
    expect(band().style.transformOrigin).toBe('center');
  });

  it("shows the quarter's end on a near black band with an amber edge", () => {
    word(1500, { text: 'END OF Q1', tone: 'neutral', team: null, origin: 'center' });

    expect(band().style.backgroundColor).toBe('rgba(15, 5, 5, 0.9)');
    expect(band().style.borderTop).toBe('4px solid rgb(251, 191, 36)');
  });

  it('writes its line under it in 14 px caps spaced out, 11 on a phone, and the band makes room', () => {
    const wide = word(1500, { text: "IT'S GOOD" }, 1200, 260, [
      'GAME-WINNING 47-YD FG · ',
      { team: 'home' },
      ' 20–17 CHI',
    ]);
    const line = screen.getByTestId('big-word-line');
    expect(line).toHaveTextContent('GAME-WINNING 47-YD FG · ATL 20–17 CHI');
    expect(line.className).toContain('uppercase');
    expect(line.className).toContain('tracking-[0.12em]');
    expect(line.style.fontSize).toBe('14px');
    expect(band().style.height).toBe('142px');
    wide.unmount();

    word(1500, { text: "IT'S GOOD" }, 360, 190, ['GAME-WINNING']);
    expect(screen.getByTestId('big-word-line').style.fontSize).toBe('11px');
  });

  it("puts the team's logo in its line when it has one", () => {
    const withLogo = { ...ATL, logoUrl: 'https://cdn.example/atl.png' };
    render(
      <BigWord
        word={{ ...touchdown, text: "IT'S GOOD" }}
        time={1500}
        size={{ width: 1200, height: 260 }}
        scale={1}
        team={withLogo}
        teamOf={() => withLogo}
        line={[{ team: 'home' }, ' · 2-YD RUN']}
      />
    );
    expect(screen.getByAltText('Atlanta Falcons')).toBeInTheDocument();
    expect(screen.getByTestId('big-word-line')).toHaveTextContent('· 2-YD RUN');
    expect(screen.getByTestId('big-word-line')).not.toHaveTextContent('ATL');
  });

  it('writes no line when it has none', () => {
    word(1500);
    expect(screen.queryByTestId('big-word-line')).not.toBeInTheDocument();
  });
});
