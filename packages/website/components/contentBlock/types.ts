import type { ReactNode } from 'react';

export interface ContentBlockProps {
  title: string;
  items?: ReactNode[];
  children?: ReactNode;
}
