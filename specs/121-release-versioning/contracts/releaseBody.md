# Contract: the GitHub Release body

The release step writes it (`formatReleaseBody`, `@endzone/shared`); the site reads it
(`parseReleaseBody`, same package). A round-trip test keeps them equal. The release's title is the
tag (`v1.5.0`).

## Layout

```markdown
## Deploy

- Version: v1.5.0
- Deployed: 2026-11-25T14:03:00Z
- Commit: [abc1234def5678abc1234def5678abc1234def56](https://github.com/endzone-manager/endzone-simulator/commit/abc1234def5678abc1234def5678abc1234def56)
- Address: https://redzone-xxxx.vercel.app
- Compare: [v1.4.0...v1.5.0](https://github.com/endzone-manager/endzone-simulator/compare/v1.4.0...v1.5.0)

## Changes

- #121 RED-121: Ferramentas: versão, changelog e tag a cada deploy do site
- #120 feat(tools): yarn ship merges a pull request and publishes the site
- 029a7c2 Fix the thing nobody numbered

## For players

- The league leaders open the player's page
- Fixes and improvements
```

## Rules

- Three `## ` sections in this order. Lines are `- ` bullets.
- **Deploy**
  - `Version`: the tag.
  - `Deployed`: ISO 8601, UTC, whole seconds, `Z` suffix. On a retry it is the tag's own date
    (`%(taggerdate:unix)`), so it is the deploy's date and not the retry's; with no tag yet it is
    the clock's now.
  - `Commit`: the full SHA as text, linked to the commit. FR-010.
  - `Address`: the deploy address, or the text `not available` (no link) when none was given.
  - `Compare`: present only when a previous tag exists: `[<previous>...<tag>](.../compare/<previous>...<tag>)`.
- **Changes** (FR-011): the first-parent commits after the previous tag's commit up to and including
  the published commit, oldest first, one line each: `#<number> <title>` when the subject carries a
  number (`(#123)` or a trailing `- #123`, removed from the title), else `<7-character sha> <subject>`.
  On the first release the list holds the published commit's own change and is followed by the line
  `Earlier history is not covered by this release.` (blank line before it).
  These lines may hold Portuguese pull request titles: they are for the owner, never read by the site.
- **For players** (FR-016, FR-017): one bullet per feature title (the English title of each spec a
  change added, in commit order), then `Fixes and improvements` as the last bullet when at least one
  change gave no title. No pull request number, commit, `RED-n` key or pull request title, ever.
  A release whose changes are all fixes has the single bullet `Fixes and improvements`.

## What the reader accepts

`parseReleaseBody(body)` returns `{ deployedAt, items }` or `undefined`.

- `deployedAt`: the value of the first `- Deployed: <ISO>` line under `## Deploy`; it must match
  `^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}Z$` and be a real date.
- `items`: the bullets under `## For players`, up to the next `## ` heading or the end, trimmed,
  non-empty, as plain text (the site renders them as text, never as HTML or Markdown).
- `undefined` (the release is skipped) when the `## For players` heading is missing, has no bullet,
  or `Deployed` is missing or invalid. Line endings may be `\n` or `\r\n` (GitHub may normalise).
- Everything else in the body is ignored, so the owner can add notes to a Release by hand without
  breaking the page.

## Not in the body

The six `package.json` versions, a `CHANGELOG.md` and any machine-only block: the Release is the
changelog (spec FR-001) and what players read is the visible list.
