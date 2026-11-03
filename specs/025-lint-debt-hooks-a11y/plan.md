# Implementation Plan: Lint debt, delivery 1

**Branch**: `lpansarini/red-25-divida-de-lint-hooks-do-react-acessibilidade-e-strict` | **Date**: 2026-11-03 | **Spec**: [spec.md](./spec.md)

## Summary

Remove every non-`strict-boolean-expressions` rule from `eslint-legacy-debt.json`, run lint, and fix
the 10 violations in 7 files without changing behavior.

## Fixes

| File                                           | Rule                                                             | Fix                                                                                          |
| ---------------------------------------------- | ---------------------------------------------------------------- | -------------------------------------------------------------------------------------------- |
| `ui/alert/alert.tsx`, `ui/card/card.tsx`       | `heading-has-content`                                            | render `children` explicitly in the heading                                                  |
| `liveGameUi/pauseModal/pauseModal.tsx`         | `click-events-have-key-events`, `no-static-element-interactions` | `role="presentation"` on the backdrop and the click-stopper; Escape already closes it        |
| `liveGameUi/tacticalPrompts.tsx`               | `static-components`                                              | the icon lookup becomes a `PromptIcon` component and the colour lookup moves to module scope |
| `liveGameUi/weekScoreboard/weekScoreboard.tsx` | `set-state-in-effect`                                            | previous-score comparison during render; the effect only schedules the reset timer           |
| `hooks/useGameKeyboardShortcuts`               | `refs`                                                           | the ref is updated in an effect                                                              |
| `lib/auth.tsx`                                 | `set-state-in-effect`                                            | E2E and unconfigured initial state computed when the state is created                        |

## Constitution Check

Spec-driven (issue verbatim, deliveries recorded), tested (suites of every touched component, a new
score-animation test, `yarn test`), no schema change, no new units, Measurement None. Gate: pass.
