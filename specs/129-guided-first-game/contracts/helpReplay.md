# Contract: Help in the account menu and Rever on the Help screen

`G/` is `packages/website/game/`. Route `/play/help` (`app/play/help/page.tsx`, unchanged;
`gamePaths.help`).

## Account menu (`G/components/gameShell/components/gameHeader/components/accountMenu/accountMenu.tsx`)

Items, top to bottom, as on the board "Menu da conta · Help":

1. Profile (unchanged)
2. **Help**: `DropdownMenuItem asChild` wrapping `<Link href={gamePaths.help}>`, lucide `CircleHelp`
   icon (`mr-2 h-4 w-4`), text `Help`, `onClick` sends
   `trackEvent('feature_used', { feature: 'header.help_link' })`
3. What's new (unchanged)
4. Sign Out (unchanged)

The same menu serves desktop and phone; nothing else in the header changes.

## Help screen (`G/screens/helpScreen/helpScreen.tsx`)

Title, back link and `QuickStartGuide` unchanged (FR-019). `GuidedGameReplayCard` is rendered
inside the `max-w-4xl` column, above `QuickStartGuide`, with a 16 px gap.

## `GuidedGameReplayCard` (`G/components/help/guidedGameReplayCard/guidedGameReplayCard.tsx`)

No props. Board "Ajuda · Rever":

- a `section` card (border, 8 px radius, 20 px padding, red 3 px left border);
- `<h2>` "Primeira partida guiada" and a `<p>` with the description (`contracts/copy.md`);
- a "Rever" `<button>` (primary red, min 44 px tall, min 96 px wide) to the right, wrapping under
  the text on a phone.

States:

| State  | Rever                  | Line under a divider (`role="status"`)                           |
| ------ | ---------------------- | ---------------------------------------------------------------- |
| idle   | enabled                | none                                                             |
| saving | disabled               | none                                                             |
| done   | disabled for the visit | "Pronto. As dicas aparecem no seu próximo jogo ao vivo." (green) |
| failed | enabled                | "Não deu certo. Tente de novo."                                  |

On Rever: send `trackEvent('feature_used', { feature: 'help.guided_game_replay' })`, then call
`replayGuidedGame()`. `{ ok: true }` gives `done`; `{ ok: false }` or a thrown error gives
`failed`. Rever in `failed` tries again.
