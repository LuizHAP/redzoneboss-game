import type { TeamPickRefusalProps } from './types';

import { Alert, AlertDescription } from '@game/components/ui/alert/alert';

export function TeamPickRefusal({ message }: TeamPickRefusalProps) {
  return (
    <Alert variant="destructive" className="mb-6">
      <AlertDescription>{message}</AlertDescription>
    </Alert>
  );
}
