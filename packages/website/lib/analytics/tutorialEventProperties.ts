export interface TutorialEventProperties {
  tutorial_shown: { tutorial: string; replay: boolean };
  /** `step_number` counts from 1. */
  tutorial_step_completed: {
    tutorial: string;
    step: string;
    step_number: number;
    steps_total: number;
    replay: boolean;
  };
  tutorial_skipped: { tutorial: string; step: string; step_number: number; replay: boolean };
}
