import type { FastForwardTarget } from '@endzone/league/services/fastForward/types';

export interface TargetPickerProps {
  target: FastForwardTarget;
  /** The last regular-season week a run may stop after */
  lastWeek: number;
  disabled: boolean;
  onChange: (target: FastForwardTarget) => void;
}
