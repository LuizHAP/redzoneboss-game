import type { SimulationGameState } from '@endzone/shared/types/simulation';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import { GameControls, TacticalPrompts } from './tacticalPrompts';

import type { TeamInfo } from '@game/lib/gamePlay/types';

const team = (abbreviation: string): TeamInfo => ({
  id: abbreviation,
  name: abbreviation,
  city: abbreviation,
  abbreviation,
  primaryColor: '#123456',
  secondaryColor: '#654321',
});

const fourthDownAt = (lineOfScrimmage: number): SimulationGameState => ({
  gameId: 'g1',
  homeTeamId: 'GB',
  awayTeamId: 'TEN',
  receivingTeamId: 'GB',
  phase: 'normal_play',
  score: { home: 7, away: 0, homeByQuarter: [7, 0, 0, 0, 0], awayByQuarter: [0, 0, 0, 0, 0] },
  possession: {
    teamId: 'GB',
    isHome: true,
    driveNumber: 3,
    drivePlays: 5,
    driveYards: 40,
    driveStartTime: 300,
    driveStartYardLine: 13,
  },
  downAndDistance: {
    down: 4,
    distance: 4,
    lineOfScrimmage,
    firstDownMarker: lineOfScrimmage + 4,
  },
  clock: { quarter: 1, timeRemaining: 101, playClockRemaining: 40, isRunning: false },
  homeTimeouts: 3,
  awayTimeouts: 3,
  homeChallenges: 2,
  awayChallenges: 2,
  isKickoff: false,
});

const decisionAt = (
  lineOfScrimmage: number,
  handlers: { onDecision?: (id: string) => void; toggleAiDecisionMaker?: () => void } = {}
) =>
  render(
    <TacticalPrompts
      prompt={{
        type: 'fourth_down',
        message: '4th Down Decision',
        options: [{ id: 'punt', label: 'Punt', description: 'Punt the ball' }],
      }}
      isAwaitingDecision
      onDecision={handlers.onDecision ?? (() => {})}
      {...(handlers.toggleAiDecisionMaker
        ? { toggleAiDecisionMaker: handlers.toggleAiDecisionMaker }
        : {})}
      currentTeam={team('GB')}
      homeTeam={team('GB')}
      awayTeam={team('TEN')}
      gameState={fourthDownAt(lineOfScrimmage)}
    />
  );

// The 4th-down panel showed "Ball On 53" and "Ball On 87": the offense's own yard line from
// 0 to 100 instead of a spot on the field.
describe('TacticalPrompts', () => {
  // RED-50: on the light theme the 4th down card's score, down, distance, spot and option titles were
  // white on a light background.
  it("writes the 4th down card's values in the theme's text color, never fixed white", () => {
    const { container } = decisionAt(53);

    expect(container.querySelectorAll('.text-white')).toHaveLength(0);
    expect(screen.getByText('Opp 47')).toHaveClass('text-foreground');
  });

  it('shows the ball on the side of the field it is on', () => {
    decisionAt(53);
    expect(screen.getByText('Opp 47')).toBeInTheDocument();
  });

  it("shows a ball in the offense's half on its own side", () => {
    decisionAt(31);
    expect(screen.getByText('Own 31')).toBeInTheDocument();
  });

  // The button turned the AI on and then sent a random option of the prompt as the decision.
  it('hands the decision to the AI without picking an option itself', async () => {
    const onDecision = vi.fn();
    const toggleAiDecisionMaker = vi.fn();
    decisionAt(53, { onDecision, toggleAiDecisionMaker });

    await userEvent.click(screen.getByRole('button', { name: /Let AI decide for me/i }));

    expect(toggleAiDecisionMaker).toHaveBeenCalledOnce();
    expect(onDecision).not.toHaveBeenCalled();
  });
});

// The engine could play the rest of the game on the server, but no control ever offered it.
describe('GameControls', () => {
  const controls = (overrides: Partial<React.ComponentProps<typeof GameControls>> = {}) => {
    const onSimulateInstantly = vi.fn();
    render(
      <GameControls
        isPlaying
        isPaused={false}
        isLoading={false}
        speed="fast"
        phase="normal_play"
        onStart={() => {}}
        onPause={() => {}}
        onResume={() => {}}
        onNextPlay={() => {}}
        onSpeedChange={() => {}}
        onSimulateInstantly={onSimulateInstantly}
        {...overrides}
      />
    );
    return onSimulateInstantly;
  };

  it('simulates the rest of the game once the user confirms', async () => {
    vi.spyOn(window, 'confirm').mockReturnValue(true);
    const onSimulateInstantly = controls();

    await userEvent.click(screen.getByRole('button', { name: /Sim to End/i }));

    expect(onSimulateInstantly).toHaveBeenCalledOnce();
  });

  it('keeps playing when the user cancels', async () => {
    vi.spyOn(window, 'confirm').mockReturnValue(false);
    const onSimulateInstantly = controls();

    await userEvent.click(screen.getByRole('button', { name: /Sim to End/i }));

    expect(onSimulateInstantly).not.toHaveBeenCalled();
  });

  it('offers it only while a game is being played', () => {
    controls({ isPlaying: false });
    expect(screen.queryByRole('button', { name: /Sim to End/i })).not.toBeInTheDocument();
  });
});
