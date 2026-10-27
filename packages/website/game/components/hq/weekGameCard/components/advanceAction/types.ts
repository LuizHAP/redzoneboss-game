export interface AdvanceActionProps {
  label: string;
  isAdvancing: boolean;
  advanceMessage: string;
  failure: string | null;
  onAdvance: () => void;
  /** Another action of the card is running. */
  disabled?: boolean;
}
