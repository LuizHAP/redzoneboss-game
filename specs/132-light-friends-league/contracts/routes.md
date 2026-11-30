# Contract: routes and addresses

`gamePaths` (`packages/website/game/navigation/gamePaths.ts`) gains four entries; the public
landing's address is built in `packages/website/lib/groups/groupLinks.ts` because it is outside
`/play`.

```ts
groups: `${ENTRY}/groups`,
groupsNew: `${ENTRY}/groups/new`,
groupsJoin: (code?: string): string =>
  `${ENTRY}/groups/join${code ? `?${new URLSearchParams({ code }).toString()}` : ''}`,
group: (groupId: string, board?: RankingBoardKind): string =>
  `${ENTRY}/groups/${encodeURIComponent(groupId)}${board && board !== 'week' ? `?${new URLSearchParams({ board }).toString()}` : ''}`,
```

| Address                                      | File (`W/` = `packages/website/`)      | Who                     | Answers                                                                                                  |
| -------------------------------------------- | -------------------------------------- | ----------------------- | -------------------------------------------------------------------------------------------------------- |
| `/play/groups`                               | `W/app/play/groups/page.tsx`           | a session               | the list of the account's groups, the two actions, the empty state                                       |
| `/play/groups/new`                           | `W/app/play/groups/new/page.tsx`       | a session               | the name form, then the created group's code and link                                                    |
| `/play/groups/join` and `?code=<code>`       | `W/app/play/groups/join/page.tsx`      | a session               | the code form, prefilled from `code` when its shape is valid; locked state when the account is locked    |
| `/play/groups/<groupId>` and `?board=<kind>` | `W/app/play/groups/[groupId]/page.tsx` | a member                | the group's ranking on `week` (default), `season` or `career`; "Grupo não encontrado." for everyone else |
| `/group/<code>`                              | `W/app/group/[code]/page.tsx`          | anyone, public, noindex | the invite landing: visitor view or signed-in view                                                       |

Every `/play/groups` page is under `W/app/play/layout.tsx` (session shell, `robots: noindex`,
`X-Robots-Tag` from `playNoindexHeaders`) and the proxy's game gate (`W/proxy.ts` matcher
`/play/:path*`): while the game is closed, a player who is neither invited nor an admin gets
`/maintenance`, as every game page does. `W/app/play/groups/loading.tsx` and `error.tsx` give the
segment its loading and error states.

## Session and gates

`requireSessionPlayer(returnUrl)` (`G/server/session/requirePlayer.ts`, new): no session redirects
to `loginWithReturnUrl(returnUrl)`; no `mayPlay` redirects to `gamePaths.maintenance`; it does not
look at the career (no `updating`, `franchise` or `fired` redirect). `/play/groups/new` and
`/play/groups/join` redirect an account whose `usernameChosen` is false to
`gamePaths.username` with `returnUrl` set to the same address (`W/app/play/page.tsx` and
`username/page.tsx` already carry a `returnUrl` through).

## `/play/groups/<groupId>`

- `groupId` is a uuid. Anything else, an unknown group, a group the viewer is not in and a group the
  viewer was removed from all render the same "Grupo não encontrado." view with the career bar and a
  link to `/play/groups`, and no data.
- `?board=` is read with a function like `readRankingQuery` (`G/server/data/ranking/readRankingQuery.ts`):
  `week`, `season`, `career`; anything else is `week`.
- The page is dynamic; no group file uses `'use cache'`.
- It publishes the career hub (`CareerHub`) when the player has an active, not dismissed career that
  is not fast-forwarding, and `null` otherwise, so the bar's tabs show either way.

## `/group/<code>`

| Viewer                                    | Shows                                                                                                                                                                                                     | Reads `groups`? |
| ----------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------- |
| no session                                | "Você foi convidado para um grupo no Redzone Boss." with "Entrar" and "Criar conta"; no group name, no member count, no group read; the code appears only inside the sign-in and sign-up return addresses | no              |
| session, the game closed to the account   | redirect to `/maintenance`                                                                                                                                                                                | no              |
| session, username not chosen              | the username message with "Escolher nome de usuário" (to `gamePaths.username` with `returnUrl` = the join address)                                                                                        | no              |
| session, code right, not a member         | the group's name, "N de 20 membros", "Entrar no grupo" and "Agora não"                                                                                                                                    | yes             |
| session, code right, already a member     | "Você já está neste grupo." with "Abrir o grupo"                                                                                                                                                          | yes             |
| session, code wrong, malformed or rotated | "Código não encontrado. Confira com quem te convidou." (an attempt counts)                                                                                                                                | yes             |
| session, locked                           | "Muitas tentativas. Tente de novo em N minutos." (nothing counts)                                                                                                                                         | yes (attempts)  |

Visitor links: "Entrar" is `loginWithReturnUrl(gamePaths.groupsJoin(code))` and "Criar conta" is
`/play/signup?returnUrl=<the same join address>`; with a malformed code both use
`gamePaths.groupsJoin()` (no code), so the page never echoes input. After sign-in the person lands
on `/play/groups/join?code=<CODE>` with the code filled in, one tap from joining.

Metadata: a fixed title ("Convite para um grupo · Redzone Boss") and description, `robots: { index:
false, follow: false }`, `alternates.canonical` absent (the address carries a secret). The layout
(`W/app/group/layout.tsx`) mounts `AccountOriginCapture` once and `PostHogProvider` with
`PostHogPageView`, as `W/app/ranking/layout.tsx` does. `W/app/sitemap.ts` and `W/app/robots.ts` do
not change.

## Invite link

```text
<origin>/group/<CODE>?utm_source=group&utm_medium=invite&utm_campaign=<groupId>
```

`<origin>` is the address the member is on. `<CODE>` is upper case. `groupId` is the group's uuid.
Rotating the code changes `<CODE>`; the old link then answers the wrong-code message to a signed-in
player and the visitor view to a visitor.

## Sign-up and sign-in return

`/play/signup?returnUrl=<address under /play>` is new behaviour (`SignupScreen`, `signUp`,
`OAuthButtons`, `LoginScreen`'s sign-up link carry the value; `isGameReturnUrl` guards it).
`/play/login?returnUrl=` already works.

## Career bar

`CareerTabs` lists "Grupos" last. `isCareerPath(pathname)` is true for `/play/groups` and any path
under `/play/groups/`.
