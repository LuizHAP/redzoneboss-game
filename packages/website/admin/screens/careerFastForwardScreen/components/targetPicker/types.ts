import type { FastForwardTarget } from '@endzone/league/services/fastForward/types';

export interface TargetPickerProps {
  target: FastForwardTarget;
  /** The last regular-season week a run may stop after */
  lastWeek: number;
  disabled: boolean;
  /** Scenarios run only on careers whose owner is an admin */
  scenariosAllowed: boolean;
  onChange: (target: FastForwardTarget) => void;
}
