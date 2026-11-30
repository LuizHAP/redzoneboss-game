# Contract: addresses, gates and states

`W/` is `packages/website/`, `G/` is `packages/website/game/`, `A/` is `packages/website/admin/`.

## `gamePaths` (`G/navigation/gamePaths.ts`)

Three entries, placed after `aboutWhatsNew` (plan, "Merge order with RED-132"):

```ts
ideas: `${ENTRY}/ideas`,
ideasNew: `${ENTRY}/ideas/new`,
ideasMine: `${ENTRY}/ideas/mine`,
```

`W/lib/analytics/playScreens.ts` gains `'ideas'` (the folder `app/play/ideas`; `playScreens.test.ts`
fails when a folder of `app/play` is missing from the list). None of the three is in
`G/lib/career/careerPaths.ts`, so `isCareerPath` is false for them and the page has no career bar and
needs no `CareerHub`.

## Game pages

All three pages call `requireSessionPlayer(returnUrl)` and render with no career snapshot.

| Address            | File                             | Gate                                                                                                                             | Reads                                                               | Renders         |
| ------------------ | -------------------------------- | -------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------- | --------------- |
| `/play/ideas`      | `W/app/play/ideas/page.tsx`      | no session: `/play/login?returnUrl=/play/ideas`; may not play: `/maintenance`; no career, dismissed and fast-forwarding all pass | `getIdeasBoard(player)`                                             | `IdeasScreen`   |
| `/play/ideas/new`  | `W/app/play/ideas/new/page.tsx`  | the same, return address `/play/ideas/new`                                                                                       | `getNewIdeaPage(player)`: the quota and the player's username state | `NewIdeaScreen` |
| `/play/ideas/mine` | `W/app/play/ideas/mine/page.tsx` | the same, return address `/play/ideas/mine`                                                                                      | `getMyIdeas(player)`                                                | `MyIdeasScreen` |

Every game page is under `W/app/play/layout.tsx`, which already sets `robots: noindex` and mounts the
game shell and the account menu. The pages set no metadata of their own beyond the title the layout
gives.

### Route states

- `W/app/play/ideas/loading.tsx`: `role="status"`, "Carregando ideias…" and three skeleton rows
  (board `IdeiasErros`, "Carregando"). One file covers the three pages.
- `W/app/play/ideas/error.tsx`: client component, `role="alert"` "Não foi possível carregar as
  ideias." and a "Tentar de novo" button that calls `reset` (board `IdeiasErros`, "Falha ao carregar").

### Views of each page

- **Board**: notice, "Enviar ideia" and "Minhas ideias", the list or the empty state.
- **New**: the form; after a successful send the same screen shows the sent confirmation and the
  link "Voltar ao mural"; at the limit the form's button is disabled and the limit message shows with
  the date the next slot opens (from the quota read, before any attempt); with the username not
  chosen the "Mostrar meu nome de usuário" choice shows the notice and the link
  `loginWithReturnUrl(gamePaths.ideasNew, gamePaths.username)`.
- **Mine**: the list or "Você ainda não enviou nenhuma ideia." with "Enviar ideia", and the quota
  line "N de 3 ideias nos últimos 7 dias".

## The account menu item

`G/components/gameShell/components/gameHeader/components/accountMenu/accountMenu.tsx`: a
`DropdownMenuItem asChild` with a `Link` to `gamePaths.ideas`, the `Lightbulb` icon and the text
"Ideias", placed between "What's new" and "Sign Out", with
`onClick={() => trackEvent('feature_used', { feature: 'header.ideas_link' })}`. Any signed-in account
sees it, with or without a career (board `IdeiasMenu`).

## Admin

`A/lib/adminPaths.ts` gains `ideas: '/admin/ideas'`.

| Address                        | File                         | Gate                                                  | Reads                                  | Renders               |
| ------------------------------ | ---------------------------- | ----------------------------------------------------- | -------------------------------------- | --------------------- |
| `/admin/ideas`                 | `W/app/admin/ideas/page.tsx` | `requireAdmin()`; a non-admin gets the not-found page | `listIdeas(db, filter)` and the counts | `IdeasScreen` (admin) |
| `/admin/ideas?filter=approved` | same                         | same                                                  | the approved ideas                     | same                  |
| `/admin/ideas?filter=declined` | same                         | same                                                  | the declined ideas                     | same                  |

`filter` is `pending` (the default and the fallback for any other value), `approved` or `declined`
(`A/lib/ideas/ideaFilters.ts`). Each list is ordered oldest first then by id. The sidebar item
"Ideias" (`A/components/adminSidebar/adminSidebar.tsx`) links `ADMIN_PATHS.ideas`, is current on any
path that starts with it and shows `ideaCount`, the number of pending ideas, as "Convites" shows its
count; the frame passes it from `countPendingIdeas`.

No new API route is added: the game's two actions and the admin's four are Server Actions.
