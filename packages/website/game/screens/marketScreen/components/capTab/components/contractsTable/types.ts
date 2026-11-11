import type { CapContract } from '@endzone/shared/types/market';
import type { ReactNode } from 'react';

export interface ContractsTableProps {
  id: string;
  title: string;
  note?: string;
  contracts: CapContract[];
  column: 'age' | 'years';
  empty: string;
  footer: ReactNode;
}
