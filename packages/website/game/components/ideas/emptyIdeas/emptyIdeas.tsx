import Link from 'next/link';

import { buttonVariants } from '@game/components/ui/button/button';
import { gamePaths } from '@game/navigation/gamePaths';

import { ideaMessages } from '@/lib/ideas/ideaMessages';

export function EmptyIdeas() {
  return (
    <section aria-label={ideaMessages.empty} className="rounded-lg border bg-card p-4 sm:p-5">
      <p className="mb-3.5 text-base">{ideaMessages.empty}</p>
      <Link href={gamePaths.ideasNew} className={`${buttonVariants()} min-h-11 font-bold`}>
        {ideaMessages.send}
      </Link>
    </section>
  );
}
