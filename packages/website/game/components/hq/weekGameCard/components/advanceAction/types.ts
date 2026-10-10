export interface AdvanceActionProps {
  nextWeek: number;
  isAdvancing: boolean;
  advanceMessage: string;
  failure: string | null;
  onAdvance: () => void;
}
