import type { ReactNode } from 'react';

import type { HqLinkProps } from '@/components/hq/hqLink/types';

export interface HqBlockProps {
  title: string;
  link?: HqLinkProps;
  meta?: string;
  className?: string;
  bodyClassName?: string;
  children: ReactNode;
}
