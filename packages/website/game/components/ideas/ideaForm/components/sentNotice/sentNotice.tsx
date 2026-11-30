import Link from 'next/link';

import { buttonVariants } from '@game/components/ui/button/button';
import { gamePaths } from '@game/navigation/gamePaths';

import { ideaMessages } from '@/lib/ideas/ideaMessages';

export function SentNotice() {
  return (
    <div className="flex flex-col gap-4">
      <p
        role="status"
        className="rounded-lg border border-green-600 bg-green-600/10 px-4 py-3 text-sm leading-snug dark:border-green-400 dark:bg-green-400/10"
      >
        {ideaMessages.sent}
      </p>
      <div className="flex flex-wrap gap-2">
        <Link
          href={gamePaths.ideas}
          className={`${buttonVariants({ variant: 'outline' })} min-h-11 font-bold`}
        >
          {ideaMessages.backToBoard}
        </Link>
        <Link
          href={gamePaths.ideasMine}
          className={`${buttonVariants({ variant: 'outline' })} min-h-11 font-bold`}
        >
          {ideaMessages.mine}
        </Link>
      </div>
    </div>
  );
}
