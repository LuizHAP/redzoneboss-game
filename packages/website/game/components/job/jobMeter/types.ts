export interface JobMeterProps {
  label: string;
  value: number;
  delta: number;
  size: 'small' | 'large';
  note?: string;
}
