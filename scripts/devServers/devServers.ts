import { findFreePort } from '@endzone/shared/utils/freePort';
import concurrently from 'concurrently';

// Other projects on this machine may hold 3000 or 3001: each server takes the next free port. The
// site never takes 3001, which stays the backend's while it is free, and the backend never takes
// the site's.
async function main() {
  const websitePort = await findFreePort(3000, [3001]);
  const backendPort = await findFreePort(3001, [websitePort]);

  console.log(`\n  Game:    http://localhost:${websitePort}/play`);
  console.log(`  Backend: http://localhost:${backendPort}\n`);

  const { result } = concurrently(
    [
      { command: 'yarn dev:shared', name: 'SHARED' },
      { command: 'yarn dev:backend', name: 'BACKEND', env: { PORT: String(backendPort) } },
      { command: `yarn workspace @endzone/website run dev -p ${websitePort}`, name: 'WEBSITE' },
    ],
    { prefix: '[{name}]', prefixColors: [''] }
  );
  await result;
}

main().catch(() => {
  process.exitCode = 1;
});
