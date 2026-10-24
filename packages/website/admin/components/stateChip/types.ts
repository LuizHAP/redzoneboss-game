export type ChipTone = 'good' | 'pending' | 'neutral' | 'info' | 'bad';

export interface StateChipProps {
  tone: ChipTone;
  children: React.ReactNode;
  /** The full detail, shown on hover (a failed email's error) */
  title?: string;
}
