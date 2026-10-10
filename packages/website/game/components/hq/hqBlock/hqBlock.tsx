import type { HqBlockProps } from './types';

import { HqLink } from '@game/components/hq/hqLink/hqLink';
import { Card } from '@game/components/ui/card/card';
import { cn } from '@game/lib/utils';

export function HqBlock({ title, link, meta, className, bodyClassName, children }: HqBlockProps) {
  return (
    <Card className={cn('overflow-hidden', className)}>
      <div className="flex items-center justify-between gap-3 border-b px-4 py-3">
        <h3 className="text-sm font-semibold uppercase tracking-wider">{title}</h3>
        {link ? (
          <HqLink {...link} />
        ) : (
          meta !== undefined && <span className="text-xs text-muted-foreground">{meta}</span>
        )}
      </div>
      <div className={cn('p-4', bodyClassName)}>{children}</div>
    </Card>
  );
}
