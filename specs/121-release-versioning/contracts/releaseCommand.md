# Contract: `yarn release` and the deploy hook

## Invocation

```text
yarn release --commit <sha> [--url <deploy address>]
```

- Root `package.json`: `"release": "tsx packages/tools/src/release/release.ts"`.
- Runs from any checkout (main checkout or a worktree). The repository root is
  `git rev-parse --show-toplevel`; `gh` fills `{owner}/{repo}` from it.
- `--commit` is required: a full or abbreviated SHA that resolves to a commit
  (`git rev-parse --verify <sha>^{commit}`). `--url` is optional; a value that is empty or does not
  start with `http://` or `https://` counts as no address. Any other argument, a repeated flag or a
  missing value is a usage error. No other flag and no environment variable.
- It is the one command for both the deploy hook and the owner's finishing command (FR-013): the
  same arguments finish a record that failed halfway, and do nothing for a commit already recorded.

## Exit codes

| Code | Meaning                                                                                        |
| ---- | ---------------------------------------------------------------------------------------------- |
| 0    | Recorded, finished, already released, or covered by a later release                            |
| 1    | Not recorded (any step below), including a tag collision; nothing was moved, deleted or forced |
| 2    | Usage error: nothing was read, nothing was called                                              |

## Usage error (exit 2), on stderr

```text
Usage: yarn release --commit <sha> [--url <deploy address>]
  Records the release of a published commit: a tag and a GitHub Release. Safe to run again.
```

## Steps and their messages

The command prints one line per decision so a long `gh` call is not silent:

```text
Release: reading the tags
Release: v1.4.0 -> v1.5.0 (minor, 3 changes)
Release: tagging abc1234 as v1.5.0
Release: creating the GitHub Release
```

The first release prints `Release: no tag yet, starting from 1.0.0 (minor, 1 change)`.

### Success lines (stdout)

The first line says what happened; the last line is always `Version: <tag>` and is what `yarn ship`
reads (R13).

| Outcome                                  | First line                                                     |
| ---------------------------------------- | -------------------------------------------------------------- |
| new tag, pushed, Release created         | `Released v1.5.0: <Release address>`                           |
| missing parts made under an existing tag | `Completed the record of v1.5.0: <Release address>`            |
| tag and Release already there            | `Already released as v1.4.1: <Release address>`                |
| a later release holds the commit         | `Commit abc1234 is already part of v1.5.0; nothing to record.` |

```text
Released v1.5.0: https://github.com/endzone-manager/endzone-simulator/releases/tag/v1.5.0
Version: v1.5.0
```

### Not recorded (exit 1), on stderr

The first line never starts with `Published ` (`yarn ship` parses that prefix of the deploy script).

```text
The site is published, but the release is not recorded.
  Version   v1.5.0
  Commit    abc1234
  Step      push
  Why       <the reason, as GitHub or git gave it>
  Finish    yarn release --commit <full sha> --url <address>
```

`Version` reads `not chosen yet` when the step failed before the number was decided. `Finish`
leaves `--url` out when no address is known. `Step` is one of:

| Step        | When                                                      | Why (examples)                                                                       |
| ----------- | --------------------------------------------------------- | ------------------------------------------------------------------------------------ |
| `sign-in`   | `gh auth status` fails                                    | `gh is not signed in. Run "gh auth login", then the command below.`                  |
| `tags`      | `git fetch origin --tags` or the tag reads fail           | the git error text (no network, a local tag that differs from GitHub's)              |
| `history`   | the highest tag's commit is not an ancestor of the commit | `v1.4.0 (def5678) is not in the history of abc1234.`                                 |
| `changes`   | reading the history, the commits or their specs fails     | the git error text                                                                   |
| `collision` | GitHub has the tag name on another commit                 | `v1.5.0 exists on GitHub at def5678, not abc1234. Nothing was changed.`              |
| `tag`       | `git tag -a` fails                                        | the git error text                                                                   |
| `push`      | `git push origin refs/tags/<tag>` fails                   | the git error text; a rejection because the name exists is read again as `collision` |
| `release`   | `gh release create` or `gh release view` fails            | the gh error text                                                                    |

A tag collision after the local tag was made (a race with another machine) leaves the local tag
in place and says so: `The local tag v1.5.0 stays. Fix by hand (git tag -d v1.5.0), then run the
Finish command.` The step never deletes a tag.

## Idempotency (FR-009, FR-012, FR-013)

For one commit, running the command again after any failure above, or after a success, ends in one
tag, one Release and the same version:

- a tag on the commit is reused, never replaced;
- the tag is pushed only when GitHub does not hold it;
- the Release is created only when `gh release view <tag>` finds none;
- a commit that already has both prints `Already released as ...` and makes no write.

## The deploy hook in `scripts/deployWebsite.sh`

The only change to the script, placed after the `Published ...` line and the CI summary block:

```bash
if ! $IN_CI; then
  (cd "$ROOT" && yarn release --commit "$SHA" --url "$URL") || exit 3
fi
```

| Script exit | Meaning                                                                                       |
| ----------- | --------------------------------------------------------------------------------------------- |
| 0           | Published and recorded (or already released). Outside CI the output ends with `Version: v...` |
| 1           | A refusal or a failed step before the upload: unchanged from today                            |
| 3           | Published, but `yarn release` failed: its message is the last output                          |

- A dry run exits before the hook; a refusal and a failed upload exit before the `Published` line, so
  none of them reaches it (FR-002, FR-014).
- Under `GITHUB_ACTIONS=true` the hook is skipped (spec assumption: Actions does not run today and
  the job has `contents: read`).
- The `Published <short sha>: <address>` line keeps its format and stays the last line of the deploy
  proper, so the parser in RED-120's `runDeployScript.ts` is unaffected; the release's lines come
  after it.

## What `yarn ship` shows once PR #113 is on `main`

(Changes in `packages/tools/src/ship/`, not in the release step; listed in the plan.)

```text
Shipped.
  Pull request  #123
  Merge commit  def5678
  Published     def5678
  Version       v1.5.0
  Deploy        https://redzone-xxxx.vercel.app
```

A deploy that exits 3 after the `Published` line stops at step `release`:

```text
Stopped at: release
  Pull request  #123
  Merge commit  def5678
  Why           The site is published, but the release is not recorded. <the release's own lines>
  Next          yarn release --commit <full merge sha> --url https://redzone-xxxx.vercel.app
```

`yarn ship` exits 1 in that case (FR-003). It does not deploy again.
