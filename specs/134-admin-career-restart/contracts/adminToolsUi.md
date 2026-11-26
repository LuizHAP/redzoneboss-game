# Contract: the Central's admin panel and its dialog

Folder `packages/website/game/components/hq/hqAdminTools/` (replaces `hqDevTools/`).

## `HqAdminTools` (rendered by `HqPage` in place of `HqDevTools`, after loading)

- Renders nothing unless `useAdminTools().isAdmin`. Nothing depends on `NODE_ENV`.
- A section, heading "Admin tools", the note "Only admins see this box", three cards in a grid (1 column under `md`, 3 from `md`), each with a button, a hint and no tag. Dark and light themes follow the board tokens through the game's Tailwind theme.
- Clicking a button opens `TypedConfirmDialog` for that tool.

## Tools (`adminTools.ts`)

| id            | Button            | Variant           | Hint                                                                                                               | Dialog title                    | Confirm button         |
| ------------- | ----------------- | ----------------- | ------------------------------------------------------------------------------------------------------------------ | ------------------------------- | ---------------------- |
| `restart`     | Restart from zero | solid primary     | Deletes your whole career for good and sends you to team selection. Cannot be undone.                              | Restart your career from zero?  | Delete my career       |
| `changeTeam`  | Change Team       | outline           | Deletes your whole career and takes you to choose another team. Cannot be undone.                                  | Change team?                    | Delete and change team |
| `resetSeason` | Reset Season      | outline, red text | Deletes your whole career and starts a fresh one with the same team, at the start of the season. Cannot be undone. | Start again with the same team? | Delete and start again |

Dialog description: restart "This cannot be undone. You will start over as a brand-new account."; change team "This cannot be undone. Your career is deleted and you choose a new team, as a brand-new account."; reset season "This cannot be undone. Your career is deleted and a new one starts with your current team."

"Deleted for good" list, the same for the three: Your team and its roster moves; Seasons, games and stats; Trades, contracts and the draft; Your job, press conferences and news; Your ranking entries. "Stays" list: Your account, username and admin access; The shared league and other players.

## `TypedConfirmDialog` props (`components/typedConfirmDialog/types.ts`)

```ts
interface TypedConfirmDialogProps {
  tool: AdminTool;
  username: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  run: () => Promise<ActionResult<unknown>>;
  onDone: () => void;
}
```

- Label "Type your username to confirm", placeholder the username, `autocomplete="off"`, input `id` tied to the label.
- Confirm enabled only when `typed.trim() === username` and not busy; busy shows "Deleting..." and a second click does nothing.
- `ok: false` keeps the dialog open with `message ?? 'Something went wrong. Try again.'` in an `Alert variant="destructive"`.
- Cancel, the close button and Escape call `onOpenChange(false)` and never `run`. Cancel and Escape are ignored while busy.
- Phone (under 640 px): the actions stack with Cancel last, as the board.

## What each tool does on success (`useAdminTool`)

| Tool        | Calls             | Then                                        |
| ----------- | ----------------- | ------------------------------------------- |
| restart     | `restartCareer()` | `router.push(gamePaths.franchiseRestarted)` |
| changeTeam  | `leaveTeam()`     | `router.push(gamePaths.franchiseRestarted)` |
| resetSeason | `resetSeason()`   | close the dialog, `router.refresh()`        |

## Provider (`packages/website/game/lib/developmentToolsProvider.tsx`)

`DevelopmentToolsProvider({ isAdmin, username, children })`; new reader `useAdminTools(): { isAdmin: boolean; username: string }`; `useDevelopmentToolsEnabled()` is unchanged. Change Team calls the action directly, so the dialog can show a failure; `clearFranchise` was removed from the franchise context. `GameShell` passes `username ?? ''`.
