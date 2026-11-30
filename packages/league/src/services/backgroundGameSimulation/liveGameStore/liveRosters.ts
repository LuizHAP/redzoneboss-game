import { DEFAULT_CALIBRATION } from '@endzone/shared/constants/defaultCalibration';

import type { LiveRosters } from './types';
import type { BackgroundGameWorker } from '../types';

export function rostersOf(worker: BackgroundGameWorker): LiveRosters {
  return {
    homeQB: worker.homeQB,
    awayQB: worker.awayQB,
    homeRBs: worker.homeRBs,
    awayRBs: worker.awayRBs,
    homeWRs: worker.homeWRs,
    awayWRs: worker.awayWRs,
    homeTeamAbbreviation: worker.homeTeamAbbreviation,
    awayTeamAbbreviation: worker.awayTeamAbbreviation,
    playerNames: [...(worker.playerNames ?? new Map<string, string>())],
    playerOVRs: [...(worker.playerOVRs ?? new Map<string, number>())],
    sharedHomeRoster: worker.sharedHomeRoster,
    sharedAwayRoster: worker.sharedAwayRoster,
    calibration: worker.calibration,
    drawInjuries: worker.drawInjuries,
    startingIds: worker.startingIds,
  };
}

export function applyRosters(worker: BackgroundGameWorker, rosters: LiveRosters): void {
  const { playerNames, playerOVRs, ...fields } = rosters;
  for (const [key, value] of Object.entries(fields)) {
    if (value !== undefined && value !== null) Object.assign(worker, { [key]: value });
  }
  // A game begun before a group existed has none of it saved
  if (rosters.calibration) worker.calibration = { ...DEFAULT_CALIBRATION, ...rosters.calibration };
  worker.playerNames = new Map(playerNames);
  worker.playerOVRs = new Map(playerOVRs);
}
