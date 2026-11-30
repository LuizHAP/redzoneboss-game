import * as React from 'react';

import type { GuidedFirstGame, UseGuidedFirstGameParams } from './types';

import {
  sendGuidedGameShown,
  sendGuidedGameSkipped,
  sendGuidedGameStepCompleted,
} from '@game/lib/guidedGame/guidedGameEvents';
import { GUIDED_GAME_STEPS } from '@game/lib/guidedGame/guidedGameSteps';
import { finishGuidedGame } from '@game/server/actions/me/finishGuidedGame';

const STEPS = GUIDED_GAME_STEPS.length;

/** The guided first game's showing on this page: whether it holds the game, its step, its close. */
export function useGuidedFirstGame({
  guidedGame,
  startsWithCeremony,
  ceremonyPhase,
  isPlaying,
  isGameOver,
  openedFinished,
  resumeGame,
}: UseGuidedFirstGameParams): GuidedFirstGame {
  const [pending, setPending] = React.useState(
    () => guidedGame === 'due' || guidedGame === 'replay'
  );
  const [stepNumber, setStepNumber] = React.useState(1);
  const shownRef = React.useRef(false);
  const completedRef = React.useRef(new Set<number>());
  const replay = guidedGame === 'replay';
  const open = pending && ceremonyPhase === 'none' && isPlaying && !isGameOver && !openedFinished;

  React.useEffect(() => {
    if (!open || shownRef.current) return;
    shownRef.current = true;
    sendGuidedGameShown(replay);
  }, [open, replay]);

  const close = () => {
    setPending(false);
    if (startsWithCeremony) resumeGame();
    // The game never waits on the save; a failed one only means the trail may show again.
    finishGuidedGame().catch(() => undefined);
  };

  return {
    holdFirstSnap: pending,
    open,
    stepNumber,
    next: () => {
      if (!completedRef.current.has(stepNumber)) {
        completedRef.current.add(stepNumber);
        sendGuidedGameStepCompleted(stepNumber, replay);
      }
      if (stepNumber === STEPS) close();
      else setStepNumber(stepNumber + 1);
    },
    back: () => setStepNumber(Math.max(1, stepNumber - 1)),
    skip: () => {
      sendGuidedGameSkipped(stepNumber, replay);
      close();
    },
  };
}
