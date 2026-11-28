import 'server-only';

import type { Database } from '@endzone/database/types';
import type { AdminCareer } from '@endzone/league/services/fastForward/listCareers/types';
import { scenarioRefusal } from '@endzone/league/services/fastForward/scenario/scenarioRefusal/scenarioRefusal';
import { readScenarioStanding } from '@endzone/league/services/fastForward/scenario/scenarioStanding/readScenarioStanding';
import type { FastForwardScenario } from '@endzone/league/services/fastForward/types';

import { AdminRefusal } from '../adminRefusal';

import { positionLabel } from '@admin/lib/careerLabels';

export const SCENARIOS_ADMIN_ONLY = 'Cenários só rodam em carreiras de teste, de contas admin.';

// Scenarios steer a season's results, so they never reach a real player's career.
export async function refuseScenarioStart(
  db: Database,
  career: Pick<AdminCareer, 'careerId' | 'ownerIsAdmin' | 'position'>,
  scenario: FastForwardScenario
): Promise<void> {
  if (!career.ownerIsAdmin) throw new AdminRefusal('not_allowed', SCENARIOS_ADMIN_ONLY);
  const refusal = scenarioRefusal(scenario, await readScenarioStanding(db, career.careerId));
  if (refusal === null) return;
  const message =
    refusal.kind === 'reached'
      ? refusal.message
      : `Este cenário não é possível: ${refusal.reason}. A carreira está em ${positionLabel(career.position)}.`;
  throw new AdminRefusal('invalid_input', message);
}
