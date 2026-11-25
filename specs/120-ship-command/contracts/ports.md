# Contract: the flow's ports

The interface `runShip` depends on. The real implementation is `adapters/createShipDeps.ts`; the
tests use `testing/fakeShipDeps.ts`, an in-memory GitHub and machine. It is the only seam: the flow
never imports `child_process`, `fs` or `Date`.

```ts
export interface ShipDeps {
  github: {
    assertSignedIn(): Promise<void>; // rejects when gh is not signed in
    readPullRequest(number: number): Promise<PullRequest | undefined>; // undefined: not found
    commitsBehindBase(base: string, headSha: string): Promise<number>;
    readLocalCi(sha: string): Promise<LocalCiStatus | undefined>;
    mergeSquash(number: number, headSha: string): Promise<void>; // rejects with gh's message
    deleteRemoteBranch(branch: string): Promise<void>; // rejects on failure
    readSupabaseCheck(sha: string): Promise<CheckRun | undefined>;
  };
  git: {
    fetchBranch(branch: string): Promise<void>;
    remoteBranchSha(branch: string): Promise<string>;
    fetchMain(): Promise<void>;
    mainSha(): Promise<string>;
    currentBranch(): Promise<string>;
    headSha(): Promise<string>;
    fastForwardToMain(): Promise<void>;
    changedFiles(from: string, to: string): Promise<string[]>;
  };
  machine: {
    vercelLinked(): boolean;
    findRunningCiLocal(): Promise<RunningCiLocal | undefined>;
    runCiLocal(sha: string): Promise<{ exitCode: number }>;
    runDeploy(): Promise<DeployResult>;
  };
  clock: {
    now(): number; // milliseconds
    wait(ms: number): Promise<void>;
  };
  log: (line: string) => void;
}

export function runShip(pullRequestNumber: number, deps: ShipDeps): Promise<ShipReport>;
```

## Rules the fakes follow (so a test cannot pass by accident)

- `fakeShipDeps` records every call in order (`calls: string[]`, for example
  `'github.mergeSquash(123,abc)'`, `'machine.runCiLocal(abc)'`). Tests assert on the list, so "no
  merge call" and "deploy after Supabase" are assertions about what happened.
- `clock.wait(ms)` advances `clock.now()` by `ms` and returns at once. A test that reaches a 30-minute
  limit runs in microseconds, and a flow that waits without `clock.wait` never advances time (the
  test then fails by its own timeout guard: the fake throws after 10,000 reads of one method).
- The fake GitHub holds a mutable world (`pullRequest`, `statuses by sha`, `checkRuns by sha`,
  `behindBy`, `runningCiLocal`) and scripted changes at a given call count or time (a status that
  turns green after 3 reads; a head that moves at the second read; a main that moves after the
  Supabase wait). `runCiLocal` has a hook to post `success` or `failure` as the real one does.
- A fake method that is not set up for a test throws `unexpected call: <name>`, so a call the test
  did not expect fails it.
- Network, `gh`, `git`, `yarn` and the real clock are unreachable from the flow tests.

## Adapter tests

`ghClient.test.ts`, `gitClient.test.ts`, `findRunningCiLocal.test.ts` and `runDeployScript.test.ts`
run the real adapters over an injected `exec(file, args, options)` and assert the argv of
`contracts/externalCalls.md` and the parsing of the answers (not-found mapping, the `Published
<sha>: <url>` line, `pgrep` exit 1).
