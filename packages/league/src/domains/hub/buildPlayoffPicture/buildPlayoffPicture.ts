import type { HubPlayoffSeed, HubPlayoffs } from '@endzone/shared/types/hub';

import type { PlayoffPictureInput } from './types';
import { toHubTeamSummary } from '../toHubGame/toHubTeamSummary';

export function buildPlayoffPicture(input: PlayoffPictureInput): HubPlayoffs {
  const seeds: HubPlayoffs['seeds'] = { AFC: [], NFC: [] };
  for (const row of input.teamStats) {
    const team = input.teamsById.get(row.teamId);
    if (!team || row.playoffSeed == null) continue;
    const seed: HubPlayoffSeed = {
      seed: row.playoffSeed,
      team: toHubTeamSummary(team),
      wins: row.wins,
      losses: row.losses,
      ties: row.ties,
      finish: row.playoffFinish ?? null,
    };
    seeds[team.conference].push(seed);
  }
  seeds.AFC.sort((a, b) => a.seed - b.seed);
  seeds.NFC.sort((a, b) => a.seed - b.seed);

  const own = input.teamStats.find((row) => row.teamId === input.teamId);
  return {
    round: input.round,
    seeds,
    teamSeed: own?.playoffSeed ?? null,
    teamFinish: own?.playoffFinish ?? null,
  };
}
