import 'server-only';

import teams from './data/demoTeams.json';

import type { DemoTeamsFile } from '@game/lib/demoGame/types';

export async function readDemoTeams(): Promise<DemoTeamsFile> {
  return teams;
}
