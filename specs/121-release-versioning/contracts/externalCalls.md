# Contract: the outside calls

Everything the release step reads or changes outside its own process, and the one read the site
makes. Each row is one method of the injected ports (`data-model.md`) and is the only place its call
is written, in `packages/tools/src/release/adapters/`. The adapter tests assert these argv exactly,
so a stray `--force`, `--delete` or `--latest` fails a test.

All calls run with the repository root as the working directory.

## git

| Port method                    | Call                                                                                                                                       | Read or change | Notes                                                                                                          |
| ------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------ | -------------- | -------------------------------------------------------------------------------------------------------------- |
| `fetchTags()`                  | `git fetch origin --tags --quiet`                                                                                                          | read           | no `--force`: a local tag that differs from GitHub's makes it fail, which is reported as step `tags`           |
| `versionTags()`                | `git for-each-ref --format=%(refname:strip=2)%09%(objectname)%09%(*objectname) refs/tags`                                                  | read           | keeps names matching `v<int>.<int>.<int>`; the commit is `*objectname` when set (annotated), else `objectname` |
| `remoteTagCommits()`           | `git ls-remote --tags origin refs/tags/v*`                                                                                                 | read           | `<sha>\trefs/tags/vX` and the peeled `...^{}` line; the peeled one wins                                        |
| `resolveCommit(rev)`           | `git rev-parse --verify <rev>^{commit}`                                                                                                    | read           | non-zero exit is a usage error                                                                                 |
| `isAncestor(a, d)`             | `git merge-base --is-ancestor <a> <d>`                                                                                                     | read           | exit 0 true, 1 false, any other exit throws                                                                    |
| `firstParentChanges(from, to)` | `git log --first-parent --reverse --format=%H%x1f%s%x1f%b%x1e <from>..<to>`; with no `from`: `git log -1 --format=%H%x1f%s%x1f%b%x1e <to>` | read           | records split on `\x1e`, fields on `\x1f`                                                                      |
| `addedFiles(sha)`              | `git diff-tree --no-commit-id --name-only -r --diff-filter=A <sha>`                                                                        | read           | the files the commit adds; a squash commit has one parent                                                      |
| `readFileAt(sha, path)`        | `git show <sha>:<path>`                                                                                                                    | read           | a non-zero exit (path missing) maps to `undefined`                                                             |
| `tagTime(tag)`                 | `git for-each-ref --format=%(taggerdate:unix) refs/tags/<tag>`                                                                             | read           | seconds, converted to ms; empty maps to `undefined`                                                            |
| `createTag(tag, sha, message)` | `git tag -a <tag> <sha> -m <message>`                                                                                                      | change         | annotated; message is `Release <tag>`; never `-f`                                                              |
| `pushTag(tag)`                 | `git push origin refs/tags/<tag>`                                                                                                          | change         | never `--force`, `--delete` or `--tags`                                                                        |

## GitHub (`gh`)

| Port method                | Call                                                                | Read or change | Notes                                                                                                                                           |
| -------------------------- | ------------------------------------------------------------------- | -------------- | ----------------------------------------------------------------------------------------------------------------------------------------------- |
| `assertSignedIn()`         | `gh auth status --hostname github.com --active`                     | read           | non-zero exit means not signed in                                                                                                               |
| `repository()`             | `gh repo view --json nameWithOwner --jq .nameWithOwner`             | read           | used for the commit and compare links in the body                                                                                               |
| `readRelease(tag)`         | `gh release view <tag> --json url,body`                             | read           | `release not found` on stderr maps to `undefined`; any other failure throws                                                                     |
| `createRelease(tag, body)` | `gh release create <tag> --verify-tag --title <tag> --notes <body>` | change         | `--verify-tag` refuses when the tag is not on GitHub; no `--target`, `--draft`, `--prerelease`, `--latest`; the last stdout line is the address |

## The site's read (GitHub REST, server-side)

| Part    | Value                                                                                                                                                       |
| ------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Request | `GET https://api.github.com/repos/<GITHUB_RELEASES_REPO or endzone-manager/endzone-simulator>/releases?per_page=30`                                         |
| Headers | `Authorization: Bearer <GITHUB_RELEASES_TOKEN>`, `Accept: application/vnd.github+json`, `X-GitHub-Api-Version: 2022-11-28`, `User-Agent: redzone-boss-site` |
| Options | `cache: 'no-store'`, `signal: AbortSignal.timeout(3000)`                                                                                                    |
| Uses    | per item: `tag_name`, `draft`, `body`; drafts and tags that do not match `v<int>.<int>.<int>` are dropped                                                   |
| Token   | fine-grained, resource owner `endzone-manager`, this repository only, **Contents: Read-only** (Metadata read is implicit), with an expiry                   |
| Missing | no token: no request, `[]`, no log line (the normal local state). Any non-200, a timeout or bad JSON: `[]` and one `[releases]` warning line                |

The token is read from `process.env` on the server only; the file that reads it imports
`server-only`, and no `NEXT_PUBLIC_` variable carries it.
