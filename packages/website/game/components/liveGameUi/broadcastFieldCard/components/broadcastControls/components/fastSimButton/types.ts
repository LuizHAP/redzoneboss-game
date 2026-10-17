export interface FastSimButtonProps {
  className: string;
  disabled: boolean;
  /** The game is running, so asking pauses it and keeping on playing resumes it */
  running: boolean;
  onPause: () => void;
  onResume: () => void;
  onConfirm: () => void;
}
