import type { ReactNode } from 'react';

export interface PartnersFrameProps {
  counts: { prospects: number; applications: number };
  children: ReactNode;
}
