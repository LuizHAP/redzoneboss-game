# Implementation Plan: Account menu in the game header

**Branch**: `lpansarini/red-43-menu-da-conta-no-header-do-jogo-profile-e-sign-out` | **Date**: 2026-11-03 | **Spec**: [spec.md](./spec.md)

## Summary

`verifyPlayer` returns the username; the shell hands it to `GameHeader`, which swaps the Sign Out
button for an account menu (Profile, Sign Out) built on the site's dropdown component.

## Technical Context

TypeScript 5, React 19, Radix dropdown (already a dependency), Vitest + Testing Library. No schema
change.

## Constitution Check

| Principle                | Check                                                                        |
| ------------------------ | ---------------------------------------------------------------------------- |
| I. Spec-driven           | Issue verbatim; decisions recorded                                           |
| II. Tested rules         | Menu, links, sign-out paths, no-session case tested                          |
| III. Code organization   | New `accountMenu/` unit under `gameHeader/components`, under the size limits |
| IV. Server-authoritative | The username comes from the server's verified player                         |
| V. Isolated environments | No migration                                                                 |
| VI. Measured             | Three `feature_used` names in the catalog                                    |

Gate: pass.

## Source Code

```text
packages/website/game/server/session/{types,verifyPlayer}.ts        # username
packages/website/game/components/playerGameShell/playerGameShell.tsx
packages/website/game/components/gameShell/gameShell.tsx
packages/website/game/components/gameShell/components/gameHeader/
├── gameHeader.tsx
└── components/accountMenu/{accountMenu.tsx,types.ts,accountMenu.test.tsx}
packages/website/lib/analytics/featureCatalog.ts
```
