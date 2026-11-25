# Data Model: Releases

Nothing is stored in the database and no file is added to the repository. The record is a git tag
and a GitHub Release; the shapes below are what the code passes around.

## In `@endzone/shared`

`packages/shared/src/types/releaseNotes.ts`

```ts
interface ChangeLine {
  number: number | undefined; // pull request number, when the subject has one
  shortSha: string; // 7 characters
  title: string; // subject without the "(#123)" suffix
}

interface ReleaseBodyInput {
  version: string; // "1.5.0"
  tag: string; // "v1.5.0"
  previousTag: string | undefined; // none on the first release
  deployedAt: string; // ISO 8601 UTC, "2026-11-25T14:03:00Z"
  commit: string; // full SHA
  repository: string; // "endzone-manager/endzone-simulator"
  address: string | undefined; // the deploy address, when known
  changes: ChangeLine[]; // oldest first
  earlierHistoryNotCovered: boolean; // true on the first release
  playerItems: string[]; // feature titles, then "Fixes and improvements" when due
}

interface ReleaseSummary {
  version: string; // "1.5.0", no "v"
  deployedAt: string; // ISO 8601 UTC
  items: string[]; // what a player reads
}
```

`packages/shared/src/constants/releaseNotes.ts`: `PLAYER_NOTES_HEADING = 'For players'`,
`FIXES_AND_IMPROVEMENTS = 'Fixes and improvements'`,
`EARLIER_HISTORY_NOTE = 'Earlier history is not covered by this release.'`.

`utils/versionTag.ts`: `parseVersionTag('v1.4.0')` returns `{ major, minor, patch }` or `undefined`
(only `v<int>.<int>.<int>` with no leading zeros and no suffix); `compareVersions(a, b)` orders by
major, minor, patch; `formatVersionTag({ major, minor, patch })` returns `v1.4.0`.

## In `@endzone/tools` (`packages/tools/src/release/types.ts`)

```ts
type BumpLevel = 'major' | 'minor' | 'patch';

interface VersionTag {
  name: string; // "v1.4.0"
  version: { major: number; minor: number; patch: number };
  commit: string; // the commit the tag points at (peeled for annotated tags)
}

interface Change {
  sha: string;
  number: number | undefined;
  title: string; // subject without the number suffix
  level: BumpLevel;
  addedSpecs: string[]; // paths of specs/NNN-slug/spec.md the commit adds
}

interface PlayerItems {
  titles: string[]; // usable, shown spec titles, de-duplicated by path
  fixes: boolean; // at least one change gave no title
}

type Plan =
  | {
      kind: 'new';
      version: string;
      level: BumpLevel;
      previous: VersionTag | undefined;
      changes: Change[];
    }
  | { kind: 'existing'; tag: VersionTag }
  | { kind: 'covered'; by: VersionTag }
  | { kind: 'diverged'; latest: VersionTag };

type ReleaseOutcome =
  | { kind: 'recorded'; version: string; releaseUrl: string; completed: boolean }
  | { kind: 'alreadyReleased'; version: string; releaseUrl: string }
  | { kind: 'covered'; version: string; commit: string }
  | {
      kind: 'notRecorded';
      step: 'sign-in' | 'tags' | 'history' | 'changes' | 'collision' | 'tag' | 'push' | 'release';
      version: string | undefined; // undefined when it was not decided yet
      reason: string;
      finish: string; // the command that finishes the record
    };
```

`ReleaseDeps` (the injected ports, `contracts/externalCalls.md`):

```ts
interface ReleaseDeps {
  git: {
    fetchTags(): Promise<void>;
    versionTags(): Promise<VersionTag[]>; // local, after the fetch
    remoteTagCommits(): Promise<Map<string, string>>; // name -> commit on origin
    resolveCommit(revision: string): Promise<string>;
    isAncestor(ancestor: string, descendant: string): Promise<boolean>;
    firstParentChanges(from: string | undefined, to: string): Promise<RawCommit[]>;
    addedFiles(sha: string): Promise<string[]>;
    readFileAt(sha: string, path: string): Promise<string | undefined>;
    tagTime(tag: string): Promise<number | undefined>; // unix ms
    createTag(tag: string, sha: string, message: string): Promise<void>;
    pushTag(tag: string): Promise<void>;
  };
  github: {
    assertSignedIn(): Promise<void>;
    repository(): Promise<string>; // "owner/name"
    readRelease(tag: string): Promise<{ url: string; body: string } | undefined>;
    createRelease(tag: string, body: string): Promise<string>; // the release URL
  };
  clock: { now(): number };
  log: (line: string) => void;
}
```

`RawCommit` is `{ sha, subject, body }`.

## The decision table of `planRelease`

| Tags found                                           | Plan                                                    | Writes                                                         |
| ---------------------------------------------------- | ------------------------------------------------------- | -------------------------------------------------------------- |
| a tag on the commit                                  | `existing`                                              | push the tag if GitHub lacks it; create the Release if missing |
| no tag on it, a tag on a descendant                  | `covered` (the lowest such version)                     | none                                                           |
| no tag on it, the highest tag is not an ancestor     | `diverged`                                              | none; `notRecorded`, step `history`                            |
| none of the above, a highest tag that is an ancestor | `new`, changes `highest..commit`, bump from the highest | tag, push, Release                                             |
| no tag at all                                        | `new`, changes: the commit only, bump from `1.0.0`      | tag, push, Release                                             |

## States of one record (what a rerun sees)

| Tag local | Tag on GitHub                        | Release | What `yarn release` does | Outcome                   |
| --------- | ------------------------------------ | ------- | ------------------------ | ------------------------- |
| no        | no                                   | no      | everything               | `recorded`                |
| yes       | no                                   | no      | push, Release            | `recorded` (completed)    |
| yes       | yes                                  | no      | Release only             | `recorded` (completed)    |
| yes       | yes                                  | yes     | nothing                  | `alreadyReleased`         |
| no        | yes, other commit with the same name | n/a     | stop, nothing changed    | `notRecorded` (collision) |

A Release is never created before its tag is on GitHub (`gh release create --verify-tag`).

## Validation rules

- The commit argument resolves to a commit (`git rev-parse --verify <x>^{commit}`); anything else is
  a usage error, exit 2.
- A version is built only from integers; the next version after a bump is never below the highest tag.
- The address is used only when it starts with `http://` or `https://`; otherwise it is "not available".
- A title or item is one line; line breaks in a spec title cannot occur (the title is the rest of
  the first line).
- The Release body is built from the plan alone; no field comes from the clock but `deployedAt`
  (and, on a retry, the tag's own date through `tagTime`).

## On the site (`packages/website/game/server/data/releases/types.ts`)

`ReleaseSummary` (from shared) is what `getLatestReleases()` returns, newest first, up to 30; the
screen shows 5. Internal to the reader: `CachedReleases = { releases: ReleaseSummary[]; until: number }`
(`until` is `now + 5 min` after a good read, `now + 60 s` after a failed one, and a failed read caches
an empty list).

| Situation                                       | `getLatestReleases()` returns                               |
| ----------------------------------------------- | ----------------------------------------------------------- |
| a good read, any number of usable releases      | the list, sorted by version, newest first                   |
| no token, a non-200 answer, a timeout, bad JSON | `[]` (logged as `[releases] ...`, except the missing token) |
| within the cache time                           | the last answer, with no call                               |

## What is not stored

The release step keeps no state between runs. GitHub (tags and Releases) and git are the state, which
is what makes the command safe to run twice.
