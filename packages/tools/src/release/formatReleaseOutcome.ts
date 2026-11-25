import { formatReleaseFailure } from './formatReleaseFailure';
import type { ReleaseOutcome, ReleaseOutput } from './types';

export function formatReleaseOutcome(outcome: ReleaseOutcome, commit: string): ReleaseOutput {
  switch (outcome.kind) {
    case 'recorded': {
      const first = outcome.completed
        ? `Completed the record of ${outcome.version}: ${outcome.releaseUrl}`
        : `Released ${outcome.version}: ${outcome.releaseUrl}`;
      return success(first, outcome.version);
    }
    case 'alreadyReleased':
      return success(
        `Already released as ${outcome.version}: ${outcome.releaseUrl}`,
        outcome.version
      );
    case 'covered':
      return success(
        `Commit ${commit.slice(0, 7)} is already part of ${outcome.version}; nothing to record.`,
        outcome.version
      );
    case 'notRecorded':
      return formatReleaseFailure(outcome, commit);
  }
}

function success(first: string, version: string): ReleaseOutput {
  return { stdout: [first, `Version: ${version}`], stderr: [], exitCode: 0 };
}
