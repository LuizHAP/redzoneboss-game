export type ImpactTone = 'good' | 'bad' | 'neutral';

export interface ImpactRow {
  label: string;
  before: string;
  after: string;
  tone?: ImpactTone;
}

export interface CapImpactTableProps {
  rows: ImpactRow[];
}
