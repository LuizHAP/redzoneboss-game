import { Check } from 'lucide-react';
import Link from 'next/link';

import type { CreatedGroupCardProps } from './types';
import { CopyField } from '../copyField/copyField';
import { OwnerPill } from '../ownerPill/ownerPill';

import { buttonVariants } from '@game/components/ui/button/button';
import { cn } from '@game/lib/utils';
import { gamePaths } from '@game/navigation/gamePaths';

import { groupInviteUrl } from '@/lib/groups/groupLinks';

// Rendered only after the browser created the group, so the page's origin is known.
export function CreatedGroupCard({ name, code, groupId }: CreatedGroupCardProps) {
  return (
    <section
      aria-label="Resultado"
      className="min-w-0 rounded-lg border bg-card p-4 text-card-foreground sm:p-5"
    >
      <p className="mb-3 text-xs font-bold uppercase tracking-wider text-muted-foreground">
        2. Resultado
      </p>
      <div className="mb-3.5 flex items-center gap-2">
        <span
          aria-hidden="true"
          className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-green-600/10 text-green-700 dark:text-green-400"
        >
          <Check className="h-3.5 w-3.5" strokeWidth={3} />
        </span>
        <h2 className="font-display text-xl font-semibold">{name}</h2>
        <OwnerPill />
      </div>
      <CopyField label="Código do grupo" value={code} />
      <CopyField
        label="Link do convite"
        value={groupInviteUrl(window.location.origin, code, groupId)}
        variant="link"
      />
      <p className="mb-3.5 mt-2.5 text-xs text-muted-foreground">
        Quem tiver o código entra no grupo. Máximo de 20 pessoas.
      </p>
      <Link
        href={gamePaths.group(groupId)}
        className={cn(buttonVariants({ size: 'lg' }), 'px-4 font-bold')}
      >
        Abrir o grupo
      </Link>
    </section>
  );
}
