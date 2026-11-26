import { Check } from 'lucide-react';

import { Alert } from '@game/components/ui/alert/alert';

export function CareerDeletedNotice() {
  return (
    <Alert
      variant="success"
      role="status"
      className="mx-auto mt-4 flex max-w-7xl items-center gap-2.5"
    >
      <Check aria-hidden="true" className="h-4 w-4 shrink-0" />
      <span className="text-sm font-semibold">
        Your career was deleted. Choose a team to start again.
      </span>
    </Alert>
  );
}
