import type { AdminTool } from '../../types';

import type { ActionResult } from '@game/server/actions/types';

export interface TypedConfirmDialogProps {
  tool: AdminTool;
  username: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  run: () => Promise<ActionResult<unknown>>;
  onDone: () => void;
}
