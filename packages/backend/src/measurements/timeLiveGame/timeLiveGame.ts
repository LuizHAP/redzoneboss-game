/**
 * Plays a whole live game against the running backend the way the game page does (the kickoff,
 * then one request per snap with its number) and prints how long each request took. The kickoff
 * also decides the week's other games, so its time is that decision's cost.
 *
 *   yarn workspace @endzone/backend run measure:live-game <gameId> [apiUrl]
 */

interface Answer {
  data?: { nextSnap: number; gameState: { isCompleted: boolean } };
}

const MAX_SNAPS = 600;

async function timed(url: string, body: object): Promise<{ ms: number; answer: Answer }> {
  const started = performance.now();
  const response = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  const answer = (await response.json()) as Answer;
  const ms = performance.now() - started;
  if (!response.ok || answer.data === undefined) {
    throw new Error(`${url} answered ${response.status}: ${JSON.stringify(answer)}`);
  }
  return { ms, answer };
}

function percentile(sorted: number[], p: number): number {
  return sorted[Math.min(sorted.length - 1, Math.ceil((p / 100) * sorted.length) - 1)]!;
}

async function main(): Promise<void> {
  const [gameId, apiUrl = 'http://localhost:3001/api'] = process.argv.slice(2);
  if (gameId === undefined) throw new Error('Usage: measure:live-game <gameId> [apiUrl]');
  const game = `${apiUrl}/simulation/game/${gameId}`;

  const kickoff = await timed(`${game}/kickoff`, { receivingTeam: 'home', snap: 0 });
  let snap = kickoff.answer.data!.nextSnap;
  const snaps: number[] = [];
  for (let n = 0; n < MAX_SNAPS; n++) {
    const { ms, answer } = await timed(`${game}/play`, { playType: 'auto', snap });
    snaps.push(ms);
    snap = answer.data!.nextSnap;
    if (answer.data!.gameState.isCompleted) break;
  }

  const sorted = [...snaps].sort((a, b) => a - b);
  const round = (ms: number) => Math.round(ms);
  console.log(
    JSON.stringify(
      {
        kickoffWithWeekDecisionMs: round(kickoff.ms),
        snaps: snaps.length,
        medianMs: round(percentile(sorted, 50)),
        p95Ms: round(percentile(sorted, 95)),
        maxMs: round(sorted.at(-1)!),
        underOneSecond: `${snaps.filter((ms) => ms < 1000).length}/${snaps.length}`,
      },
      null,
      2
    )
  );
}

main().catch((error: unknown) => {
  console.error(error);
  process.exitCode = 1;
});
