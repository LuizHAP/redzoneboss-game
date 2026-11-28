import type { DeleteCardDialogProps } from './types';

import { Button } from '@game/components/ui/button/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from '@game/components/ui/dialog/dialog';
import { cn } from '@game/lib/utils';

export function DeleteCardDialog({
  open,
  onOpenChange,
  onConfirm,
  isDeleting,
  failure,
  labels,
  classNames = {},
}: DeleteCardDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className={cn('max-w-[400px] gap-3 p-5', classNames.content)}>
        <DialogTitle className={cn('font-display text-xl font-bold uppercase', classNames.title)}>
          {labels.title}
        </DialogTitle>
        <DialogDescription className={cn('text-sm leading-relaxed', classNames.body)}>
          {labels.body}
        </DialogDescription>
        {failure !== null && (
          <p role="alert" className="text-sm text-destructive">
            {failure}
          </p>
        )}
        <div className="flex justify-end gap-2">
          <Button
            variant="outline"
            className={classNames.cancel}
            onClick={() => onOpenChange(false)}
          >
            {labels.cancel}
          </Button>
          <Button
            className={cn('font-bold', classNames.confirm)}
            onClick={onConfirm}
            disabled={isDeleting}
          >
            {labels.confirm}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
