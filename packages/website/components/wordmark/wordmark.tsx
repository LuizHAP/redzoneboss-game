import type { WordmarkProps } from './types';

import { cn } from '@/lib/utils';

export function Wordmark({ size = 'header', className }: WordmarkProps) {
  const isHeader = size === 'header';

  return (
    <span
      role="img"
      aria-label="Redzone Boss"
      className={cn(
        'flex items-stretch font-display font-bold leading-none tracking-[0.06em] text-white',
        isHeader ? 'h-[34px] text-[22px]' : 'h-7 text-lg',
        className
      )}
    >
      <span className={cn('flex items-center', isHeader ? 'pr-[7px]' : 'pr-1.5')}>REDZONE</span>
      <span
        className={cn(
          'flex items-center rounded bg-site-red text-white',
          isHeader
            ? 'px-2 shadow-[inset_0_-4px_0_theme(colors.site.amber)]'
            : 'px-[7px] shadow-[inset_0_-3px_0_theme(colors.site.amber)]'
        )}
      >
        BOSS
      </span>
    </span>
  );
}
