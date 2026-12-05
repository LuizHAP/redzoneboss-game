# Contract: the menu, the control, the scoreboard level and the notice

Boards (spec, Design source): `PauseMenuRed145`, `PauseMenuRed145Phone`, `ScoreboardAggressivenessRed145`, on the "Redzone Boss Admin" canvas. Tokens: the broadcast `--bc-*` set of `globals.css` through the `broadcast-*` Tailwind names. Never a raw colour; the selected choice is `bg-broadcast-live` (`#dc2626`).

## Copy (Portuguese)

| Place                   | Text                                                                                                                                                                                 |
| ----------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Menu title              | `Pausa`                                                                                                                                                                              |
| Tabs                    | `Jogadas`, `Estatísticas`, `Decisões`                                                                                                                                                |
| Coach switch            | `IA decide` and its hint (`O técnico decide as 4ª descidas por você`), on and off states via `aria-pressed`                                                                          |
| Control label           | `Agressividade`                                                                                                                                                                      |
| Choices                 | `Automático`, `Conservador`, `Equilibrado`, `Agressivo`                                                                                                                              |
| Status line             | `Agora: Equilibrado` (the level in force, also with a fixed choice)                                                                                                                  |
| Note after a late save  | `Vale a partir da próxima jogada`                                                                                                                                                    |
| Refusal text            | `Não foi possível mudar a agressividade. O nível anterior continua.` (game over: `O jogo já terminou.`)                                                                              |
| Control disabled        | `Disponível depois do pontapé inicial`                                                                                                                                               |
| Empty state of Decisões | `Nenhuma decisão pendente` / `As decisões de 4ª descida aparecem aqui quando precisam de você`                                                                                       |
| Footer                  | `ESC para voltar ao jogo`; with a decision pending `Decida para continuar`                                                                                                           |
| "Menu" button           | `MENU` in the live controls (visible when not in the ceremony and not final)                                                                                                         |
| Chip                    | the level's label; a fixed level adds a lock tag with `fixo`                                                                                                                         |
| Notice                  | `<ABBR> passou para <Nível> (modo Automático)`, or `(nível fixo)` when it changed while fixed; when both teams changed on the same play, both sentences joined by `. ` in one notice |
| Strip on a phone        | `<ABBR> · <Nível>` under the bar for each team                                                                                                                                       |

The tabs' content (play-by-play commentary, statistics, the 4th-down prompt) keeps its text (spec, Assumptions).

## Menu props (`pauseModal/types.ts`)

The existing props stay. New:

```ts
aggressiveness: GameLevelsView | null;
userSide: 'home' | 'away' | null;         // null for a spectator: the control is not drawn
onAggressivenessChange: (choice: AggressivenessChoice) => void;
pendingChoice: AggressivenessChoice | null;
aggressivenessError: string | null;
startsNextPlay: boolean;
canChangeAggressiveness: boolean;         // false before the opening kickoff
```

## Test ids and roles

| Element       | Test id / role                                                                     |
| ------------- | ---------------------------------------------------------------------------------- |
| Menu          | `role="dialog"` with the label `Pausa`                                             |
| Control       | `aggressiveness-control`, a `radiogroup` of four `radio` buttons, `aria-checked`   |
| Status line   | `aggressiveness-current`                                                           |
| Note          | `aggressiveness-note`                                                              |
| Chip          | `aggressiveness-chip-home`, `aggressiveness-chip-away`; `data-level`, `data-fixed` |
| Lock tag      | `aggressiveness-lock`                                                              |
| Notice        | `level-notice`, `role="status"`                                                    |
| Phone strip   | `level-strip`                                                                      |
| "Menu" button | `open-menu-button`                                                                 |

## Behaviour

- ESC, a click outside, and the close button close and resume the game, unless a decision is pending (then nothing resumes), as today (FR-026).
- The menu opens by itself on `Decisões` for a 4th-down prompt unless "IA decide" is on (as today); otherwise it opens on `Estatísticas`.
- The control and the switch are above the tabs and show on every tab.
- Picking a choice calls `onAggressivenessChange`; the picked choice is shown as pending until the server answers; a refusal shows the text and leaves the old choice selected.
- The "Menu" button calls the same `openPauseMenu('button')` as ESC (`'esc'`).
- The notice shows 5 seconds, replaces an older one, does not show for the first levels read, an unchanged level, or the coach's own change.

## Sizes

- Menu: fits at 360 px wide in both themes; the four choices are a 2x2 grid below 560 px; touch targets are 44 px high on a phone.
- Scoreboard: on a phone the level moves to the strip under the bar, and the score and the clock never leave the bar (spec, Edge Cases).
- Every component file is at most 200 lines, every hook at most 100.
