import type { SiteSectionProps } from './types';

import { cn } from '@/lib/utils';

const WIDTHS = {
  wide: 'max-w-[1200px]',
  faq: 'max-w-[880px]',
  narrow: 'max-w-[760px]',
} as const;

export function SiteSection({
  id,
  width = 'wide',
  bordered = true,
  className,
  innerClassName,
  style,
  children,
}: SiteSectionProps) {
  return (
    <section
      id={id}
      style={style}
      className={cn(
        'px-5 py-16 min-[760px]:py-[104px]',
        bordered && 'border-b border-site-rule',
        className
      )}
    >
      <div className={cn('mx-auto', WIDTHS[width], innerClassName)}>{children}</div>
    </section>
  );
}
