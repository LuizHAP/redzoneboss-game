export interface ReplayControlsProps {
  slow: boolean;
  /** A replay is running */
  replaying: boolean;
  onReplay: () => void;
  onToggleSlow: () => void;
}
