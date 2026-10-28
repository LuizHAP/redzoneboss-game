import * as React from 'react';

import { TabsList, TabsTrigger } from '@game/components/ui/tabs/tabs';
import { cn } from '@game/lib/utils';

// The career bar's tab look, for the tabs inside the career's screens.
const UnderlineTabsList = React.forwardRef<
  React.ElementRef<typeof TabsList>,
  React.ComponentPropsWithoutRef<typeof TabsList>
>(({ className, ...props }, ref) => (
  <TabsList
    ref={ref}
    className={cn(
      'flex h-auto w-full justify-start gap-1 overflow-x-auto rounded-none border-b bg-transparent p-0',
      className
    )}
    {...props}
  />
));
UnderlineTabsList.displayName = 'UnderlineTabsList';

const UnderlineTabsTrigger = React.forwardRef<
  React.ElementRef<typeof TabsTrigger>,
  React.ComponentPropsWithoutRef<typeof TabsTrigger>
>(({ className, ...props }, ref) => (
  <TabsTrigger
    ref={ref}
    className={cn(
      'h-11 gap-1.5 rounded-none border-b-2 border-transparent px-3 py-0 font-display text-sm font-semibold uppercase tracking-wider text-muted-foreground hover:text-foreground data-[state=active]:border-primary data-[state=active]:bg-transparent data-[state=active]:text-foreground data-[state=active]:shadow-none',
      className
    )}
    {...props}
  />
));
UnderlineTabsTrigger.displayName = 'UnderlineTabsTrigger';

export { UnderlineTabsList, UnderlineTabsTrigger };
