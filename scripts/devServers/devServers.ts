import { findFreePort } from '@endzone/shared/utils/freePort';
import concurrently from 'concurrently';

// Another project on this machine may hold 3000: the site takes the next free port.
async function main() {
  const websitePort = await findFreePort(3000);

  console.log(`\n  Game: http://localhost:${websitePort}/play\n`);

  const { result } = concurrently(
    [
      { command: 'yarn dev:shared', name: 'SHARED' },
      { command: `yarn workspace @endzone/website run dev -p ${websitePort}`, name: 'WEBSITE' },
    ],
    { prefix: '[{name}]', prefixColors: [''] }
  );
  await result;
}

main().catch(() => {
  process.exitCode = 1;
});
