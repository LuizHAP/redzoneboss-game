import type {
  DeleteCardDialogClassNames,
  DeleteCardLabels,
} from '@game/components/seasonCard/deleteCardDialog/types';
import type { ActionFailure } from '@game/server/actions/types';

import type { SeasonCardPlace } from '@/lib/analytics/eventProperties';

export interface DeleteCardActionProps {
  card: { id: string; year: number };
  place: SeasonCardPlace;
  labels: DeleteCardLabels & { open: string; failed: string };
  buttonClassName: string;
  dialogClassNames?: DeleteCardDialogClassNames;
  /** The text of a refusal; by default the server's own message. */
  failureText?: (failure: ActionFailure) => string;
}
