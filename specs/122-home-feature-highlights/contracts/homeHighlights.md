# Contract: the `## Home highlights` section of a GitHub Release body

The release step writes it (`formatReleaseBody`, `@endzone/shared`); the site reads it
(`parseHomeHighlights`, same package). A round-trip test keeps them equal. This is a contract of its
own: `specs/121-release-versioning/contracts/releaseBody.md` is RED-121's and stays as it is (FR-020).
The section is **optional** and, when present, comes **after** `## For players`.

## Layout

A body that carries highlights is RED-121's body with the section appended:

```markdown
## Deploy

- Version: v1.5.0
- Deployed: 2026-11-25T14:03:00Z
- Commit: [abc1234...](https://github.com/endzone-manager/endzone-simulator/commit/abc1234...)
- Address: https://redzone-xxxx.vercel.app
- Compare: [v1.4.0...v1.5.0](https://github.com/endzone-manager/endzone-simulator/compare/v1.4.0...v1.5.0)

## Changes

- #121 RED-121: Ferramentas: versão, changelog e tag a cada deploy do site
- #120 feat(tools): yarn ship merges a pull request and publishes the site

## For players

- The league leaders open the player's page
- Fixes and improvements

## Home highlights

- Líderes da liga abrem o jogador — Clique em um nome no ranking da liga e veja a temporada dele e a posição entre os líderes.
- Extra point bloqueado — O chute pode ser bloqueado na linha de scrimmage, com a frequência da NFL.
```

## Rules

- The heading is exactly `## Home highlights` (`HOME_HIGHLIGHTS_HEADING`), after `## For players`,
  separated from it by one blank line, with one blank line before the first bullet, and the body
  ends with a newline.
- One bullet per highlight: `- <headline> — <sentence>`, the separator being space, em dash, space
  (`HOME_HIGHLIGHT_SEPARATOR`). Bullets are in the order of the changes (oldest first, as in
  `## Changes`).
- The text is Portuguese, written by the spec's author (FR-005). It is one line each; the headline
  is 1 to 40 and the sentence 1 to 140 characters (enforced when the release step reads the spec,
  `specHeaderLine.md`, not when the site reads the body).
- **No highlight, no section.** The writer appends nothing, not even the heading, and the body is the
  one RED-121 writes, byte for byte. The three existing sections and their order are unchanged.
- A release that already exists is never edited by the tool (RED-121). `v1.1.0` and `v1.1.1` have no
  section and need none (FR-017).

## What the reader accepts

`parseHomeHighlights(body)` returns `HomeHighlight[]` (`{ headline, sentence }`), and never throws.

- It finds the line `## Home highlights` (trimmed) anywhere among the body's lines and reads the
  bullets under it up to the next `## ` heading or the end. Line endings may be `\n` or `\r\n`.
- A bullet is a line starting `- `. Its content is trimmed and split at the **first** `" — "`; both
  parts are trimmed. A bullet with no separator, an empty headline or an empty sentence is skipped
  and the others stay. Lines that are not bullets are ignored.
- The text is returned as text. `<script>x</script>` or `**x**` come back as those characters; the
  site renders them as text, never as markup.
- A body with no such heading gives `[]`. Everything outside the section is ignored, so a Release
  edited by hand (notes added, a section added to an old Release to backfill it) keeps working.
- The reader does not depend on `## For players` or `## Deploy`: a body whose `## For players` is
  unreadable still gives its highlights (FR-008). The About page's reader, `parseReleaseBody`, stops
  its items at the next `## ` heading, so it never reads this section and returns the same value
  with or without it.
- The reader does not enforce the 40 and 140 limits: a hand-edited, longer line is shown as written.

## Round trip

For any list of highlights whose parts are non-empty, one-line, and whose headlines do not contain
`" — "`: `parseHomeHighlights(formatReleaseBody({ ...input, homeHighlights }))` equals
`homeHighlights`. A sentence that contains `" — "` round-trips (it is everything after the first).
