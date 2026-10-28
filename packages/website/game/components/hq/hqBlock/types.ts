import type { ReactNode } from 'react';

import type { HqLinkProps } from '@game/components/hq/hqLink/types';

export interface HqBlockProps {
  title: string;
  link?: HqLinkProps;
  meta?: string;
  // Shown on the header's right in place of the link or the meta.
  headerAction?: ReactNode;
  className?: string;
  bodyClassName?: string;
  children: ReactNode;
}
