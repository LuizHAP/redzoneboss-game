<!--
Title: "RED-n: <the Linear issue's title, verbatim>"; several issues: "RED-a, RED-b: <title>".
A change with no issue takes a Conventional Commit title ("fix: ...", "docs: ..."). The title
becomes the squash commit on main and sets the release's version (README, "Releases").
The body is in English: what was done, how it was tested, and the migrations it adds.
-->

## What changed

Spec: `specs/NNN-slug/`. What the player or the owner gets, in a short paragraph.

- One bullet per change, saying where it lives.

## How it was tested

- Suites, revert checks and `yarn ci:local`; the browser check against the artboards.
- What was not run, and why.

## Migrations

None.
