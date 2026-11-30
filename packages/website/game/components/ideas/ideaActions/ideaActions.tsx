import Link from 'next/link';

import { buttonVariants } from '@game/components/ui/button/button';
import { gamePaths } from '@game/navigation/gamePaths';

import { ideaMessages } from '@/lib/ideas/ideaMessages';

export function IdeaActions() {
  return (
    <div className="flex w-full flex-wrap gap-2 sm:w-auto">
      <Link
        href={gamePaths.ideasNew}
        className={`${buttonVariants()} min-h-11 flex-1 font-bold sm:flex-none`}
      >
        {ideaMessages.send}
      </Link>
      <Link
        href={gamePaths.ideasMine}
        className={`${buttonVariants({ variant: 'outline' })} min-h-11 flex-1 font-bold sm:flex-none`}
      >
        {ideaMessages.mine}
      </Link>
    </div>
  );
}
