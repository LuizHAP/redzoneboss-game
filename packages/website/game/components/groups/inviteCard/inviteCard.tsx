'use client';

import type { InviteCardProps } from './types';
import { CopyField } from '../copyField/copyField';
import { RotateCodeAction } from '../rotateCodeAction/rotateCodeAction';

import { useOrigin } from '@game/hooks/useOrigin/useOrigin';

import { groupInviteUrl } from '@/lib/groups/groupLinks';

export function InviteCard({ groupId, code, owner }: InviteCardProps) {
  const origin = useOrigin();
  return (
    <section
      aria-label="Convite"
      className="min-w-0 rounded-lg border bg-card p-4 text-card-foreground sm:p-5"
    >
      <p className="mb-3 text-xs font-bold uppercase tracking-wider text-muted-foreground">
        Convite
      </p>
      <CopyField label="Código" value={code} />
      <CopyField
        label="Link do convite"
        value={groupInviteUrl(origin, code, groupId)}
        variant="link"
      />
      {owner && <RotateCodeAction groupId={groupId} />}
    </section>
  );
}
