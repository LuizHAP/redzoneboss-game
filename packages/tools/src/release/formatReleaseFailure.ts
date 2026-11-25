import type { ReleaseOutcome, ReleaseOutput } from './types';

export function formatReleaseFailure(
  outcome: Extract<ReleaseOutcome, { kind: 'notRecorded' }>,
  commit: string
): ReleaseOutput {
  const stderr = [
    'The site is published, but the release is not recorded.',
    `  Version   ${outcome.version ?? 'not chosen yet'}`,
    `  Commit    ${commit.slice(0, 7)}`,
    `  Step      ${outcome.step}`,
    `  Why       ${outcome.reason}`,
    `  Finish    ${outcome.finish}`,
  ];
  if (outcome.localTagKept !== undefined) {
    stderr.push(
      `The local tag ${outcome.localTagKept} stays. Fix by hand (git tag -d ${outcome.localTagKept}), then run the Finish command.`
    );
  }
  return { stdout: [], stderr, exitCode: 1 };
}
