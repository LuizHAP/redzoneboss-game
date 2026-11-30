import { GUIDED_GAME_ID, GUIDED_GAME_STEPS } from './guidedGameSteps';

import { trackEvent } from '@/lib/analytics/trackEvent';

const stepAt = (stepNumber: number) => GUIDED_GAME_STEPS[stepNumber - 1]!.id;

export function sendGuidedGameShown(replay: boolean): void {
  trackEvent('tutorial_shown', { tutorial: GUIDED_GAME_ID, replay });
}

export function sendGuidedGameStepCompleted(stepNumber: number, replay: boolean): void {
  trackEvent('tutorial_step_completed', {
    tutorial: GUIDED_GAME_ID,
    step: stepAt(stepNumber),
    step_number: stepNumber,
    steps_total: GUIDED_GAME_STEPS.length,
    replay,
  });
}

export function sendGuidedGameSkipped(stepNumber: number, replay: boolean): void {
  trackEvent('tutorial_skipped', {
    tutorial: GUIDED_GAME_ID,
    step: stepAt(stepNumber),
    step_number: stepNumber,
    replay,
  });
}
