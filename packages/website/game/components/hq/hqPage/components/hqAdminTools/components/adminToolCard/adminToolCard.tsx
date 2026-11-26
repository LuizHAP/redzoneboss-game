import type { AdminTool } from '../../types';

import { Button } from '@game/components/ui/button/button';
import { cn } from '@game/lib/utils';

const BUTTON_VARIANT = {
  primary: { variant: 'destructive', className: '' },
  outline: { variant: 'outline', className: '' },
  destructiveOutline: {
    variant: 'outline',
    className: 'border-red-500/60 text-red-500 hover:text-red-400',
  },
} as const;

export function AdminToolCard({ tool, onOpen }: { tool: AdminTool; onOpen: () => void }) {
  const style = BUTTON_VARIANT[tool.variant];
  return (
    <div className="flex flex-col items-start gap-2 rounded-lg border bg-card p-4">
      <Button
        variant={style.variant}
        onClick={onOpen}
        className={cn('min-h-11 px-4 font-bold', style.className)}
      >
        {tool.label}
      </Button>
      <p className="text-sm text-muted-foreground">{tool.hint}</p>
    </div>
  );
}
