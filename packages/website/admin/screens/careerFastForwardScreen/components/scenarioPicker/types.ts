import type { FastForwardTarget } from '@endzone/league/services/fastForward/types';

export interface ScenarioPickerProps {
  target: FastForwardTarget;
  onChange: (target: FastForwardTarget) => void;
}
