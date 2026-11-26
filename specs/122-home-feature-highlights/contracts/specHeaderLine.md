# Contract: the `**Home highlight**` line of a spec

How an author marks a feature for the home, what the release step does with the line, and what it
prints when it refuses one. Read by `parseHomeHighlight` in `packages/tools/src/release/`.

## The line

```markdown
**Home highlight**: Líderes da liga abrem o jogador — Clique em um nome no ranking da liga e veja a temporada dele e a posição entre os líderes.
```

| Part      | Rule                                                                                                     |
| --------- | -------------------------------------------------------------------------------------------------------- |
| Label     | `**Home highlight**:`, matched case-insensitively, at the start of the line (like `**Player notes**`)    |
| Place     | the spec's header: after the first line (`# Feature Specification: ...`), before the first `## ` heading |
| Separator | the first `" — "` (space, em dash, space) after the colon                                                |
| Headline  | before the separator; 1 to 40 characters after trimming                                                  |
| Sentence  | after the separator; 1 to 140 characters after trimming; it may contain `" — "`                          |
| Language  | Portuguese: the home has one language and the tooling translates nothing (FR-005)                        |
| Count     | one line; if a header has several, the first counts and the others are ignored                           |

The header is read as `parseSpecHeader` reads it (`readHeaderLines`): HTML comments, also across
lines, are removed first, so a commented example does not count.

## What counts

- Only a spec that the published change **adds** (`specs/NNN-slug/spec.md` among the commit's added
  files). A pull request that edits an old spec and adds the line to it highlights nothing.
- A spec without the line is not a highlight: every spec written before this issue, fixes, chores,
  tooling and ordinary features.
- The line is independent of `**Player notes**: none`: a spec may carry both; it stays out of the
  About list and its highlight still goes to the home (FR-003).
- The line is independent of the spec's title line.
- A spec added by two changes of one release is one highlight.

## What the release step prints for a line it refuses

One line per refused spec, through the release step's own output, and the release goes on (FR-004):

```text
Release: Home highlight skipped in specs/130-x/spec.md: <reason>
```

| Reason                                              | When                               |
| --------------------------------------------------- | ---------------------------------- |
| `the line is empty`                                 | nothing after the colon            |
| `no " — " between the headline and the sentence`    | no separator                       |
| `the headline is empty`                             | the text starts at the separator   |
| `the sentence is empty`                             | the text ends at the separator     |
| `the headline has 47 characters, the limit is 40`   | headline too long (the real count) |
| `the sentence has 151 characters, the limit is 140` | sentence too long (the real count) |

If the headline and the sentence are both refused, the headline's reason is printed (one line per
spec). The refusal never changes the exit code, the tag, the version or the other sections of the
Release; the About list is unaffected.

## The template text (FR-019)

In `.specify/templates/overrides/spec-template.md`, right after the `**Player notes**` comment, one
more commented line, so a new spec shows the option and `parseHomeHighlight` ignores it:

```markdown
<!-- Optional header line, only for a feature worth a headline on the site's home: "**Home highlight**: <headline, up to 40 characters> — <one sentence, up to 140 characters>", in Portuguese, on a line of its own here, before the first "##" heading. The Release gets a "## Home highlights" section from it and the home shows it within 5 minutes of the deploy. -->
```

A test reads the template and asserts `parseHomeHighlight(template)` is `none`, and that the text
names the limits and the language.

## Where it is documented

`README.md` (Releases section), `CLAUDE.md` (the Workflow bullet on Releases) and `.env.example`
(the comment above `GITHUB_RELEASES_TOKEN`): what the line is, where it goes, Portuguese, the limits,
that the Release gets the section, that the home updates within the cache time and that a new
highlight needs no change to the home's code (FR-019).
