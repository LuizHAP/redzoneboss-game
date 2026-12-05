import 'server-only';

import { DemoGameFacade } from '@endzone/league/services/demoGame/demoGameFacade';
import { demoRostersSchema } from '@endzone/league/services/demoGame/demoRostersSchema';

import rostersFile from './data/demoRosters.json';

export const demoRosters = demoRostersSchema.parse(rostersFile);

export function demoFacade(): DemoGameFacade {
  return new DemoGameFacade(demoRosters);
}
