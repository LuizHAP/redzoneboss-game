import { pathToFileURL } from 'node:url';

import { createShipDeps, repositoryRoot } from './adapters/createShipDeps';
import { exitCodeOf, formatShipReport } from './formatShipReport';
import { parsePullRequestNumber } from './parsePullRequestNumber';
import { runShip } from './runShip';
import type { ShipDeps } from './types';

const USAGE =
  'Usage: yarn ship <pull request number>\n  Merges the pull request (squash) and publishes the site. Example: yarn ship 123';

interface Output {
  out: (text: string) => void;
  err: (text: string) => void;
}

export async function runShipCommand(
  argument: string | undefined,
  createDeps: () => Promise<ShipDeps>,
  { out, err }: Output
): Promise<number> {
  const pullRequestNumber = parsePullRequestNumber(argument);
  if (pullRequestNumber === undefined) {
    err(USAGE);
    return 2;
  }
  try {
    const report = await runShip(pullRequestNumber, await createDeps());
    out('');
    out(formatShipReport(report));
    return exitCodeOf(report);
  } catch (error) {
    err(error instanceof Error ? error.message : String(error));
    return 1;
  }
}

const entry = process.argv[1];
if (entry !== undefined && import.meta.url === pathToFileURL(entry).href) {
  process.exitCode = await runShipCommand(
    process.argv[2],
    async () => createShipDeps(await repositoryRoot()),
    { out: console.log, err: console.error }
  );
}
