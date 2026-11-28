'use client';

import { useState } from 'react';

import type { DeleteCardActionProps } from './types';

import { DeleteCardDialog } from '@game/components/seasonCard/deleteCardDialog/deleteCardDialog';
import { useSeasonCardShare } from '@game/hooks/useSeasonCardShare/useSeasonCardShare';

export function DeleteCardAction({
  card,
  place,
  labels,
  buttonClassName,
  dialogClassNames,
  failureText = (failure) => failure.message ?? labels.failed,
}: DeleteCardActionProps) {
  const { deleteCard, isDeleting } = useSeasonCardShare(card, place);
  const [open, setOpen] = useState(false);
  const [failure, setFailure] = useState<string | null>(null);

  async function confirm() {
    setFailure(null);
    try {
      const result = await deleteCard();
      if (result.ok) setOpen(false);
      else setFailure(failureText(result));
    } catch {
      setFailure(labels.failed);
    }
  }

  return (
    <>
      <button type="button" className={buttonClassName} onClick={() => setOpen(true)}>
        {labels.open}
      </button>
      <DeleteCardDialog
        open={open}
        onOpenChange={setOpen}
        onConfirm={() => void confirm()}
        isDeleting={isDeleting}
        failure={failure}
        labels={labels}
        {...(dialogClassNames === undefined ? {} : { classNames: dialogClassNames })}
      />
    </>
  );
}
