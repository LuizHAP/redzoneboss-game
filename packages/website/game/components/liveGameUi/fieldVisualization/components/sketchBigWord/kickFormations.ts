import type { FieldHighlight } from '@game/lib/gamePlay/types';

type Formation = NonNullable<FieldHighlight['sketch']>['formation'];

export const KICK_FORMATIONS: readonly Formation[] = ['field_goal', 'punt', 'kickoff'];
