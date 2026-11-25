#!/usr/bin/env tsx
import { pathToFileURL } from 'node:url';

import { createReleaseDeps } from './adapters/createReleaseDeps';
import { runCommand } from './adapters/runCommand';
import { formatReleaseOutcome } from './formatReleaseOutcome';
import { parseReleaseArguments } from './parseReleaseArguments';
import { recordRelease } from './recordRelease';

async function main(argv: string[]): Promise<void> {
  const parsed = parseReleaseArguments(argv);
  if (parsed.kind === 'usage') {
    console.error(parsed.text);
    process.exitCode = 2;
    return;
  }

  const top = await runCommand('git', ['rev-parse', '--show-toplevel'], process.cwd());
  const deps = createReleaseDeps(top.stdout.trim());
  let commit: string;
  try {
    commit = await deps.git.resolveCommit(parsed.commit);
  } catch {
    console.error(`Not a commit: ${parsed.commit}`);
    process.exitCode = 2;
    return;
  }

  const output = formatReleaseOutcome(
    await recordRelease(deps, { commit, address: parsed.address }),
    commit
  );
  output.stdout.forEach((line) => console.log(line));
  output.stderr.forEach((line) => console.error(line));
  process.exitCode = output.exitCode;
}

if (process.argv[1] !== undefined && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main(process.argv.slice(2)).catch((error: unknown) => {
    console.error(error instanceof Error ? error.message : String(error));
    process.exitCode = 1;
  });
}
