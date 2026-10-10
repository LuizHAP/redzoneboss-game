# Contract: Game Addresses, Guards and Redirects

The game's screens before (Vite app at the domain root, port 5173 in development) and after (pages of
the site app under `/jogar`, port 3000 in development). Every address works when opened directly and
on reload (FR-010).

## Addresses

| Before                                         | After                              | Screen                          | Needs a session |
| ---------------------------------------------- | ---------------------------------- | ------------------------------- | --------------- |
| `/`                                            | removed (the site is at `/`)       | the game's home page (FR-006)   | –               |
| –                                              | `/jogar`                           | entry, see Guards               | see Guards      |
| `/login?returnUrl=…`                           | `/jogar/login?returnUrl=…`         | sign-in                         | no              |
| `/signup`                                      | `/jogar/signup`                    | sign-up                         | no              |
| `/dashboard`                                   | `/jogar/dashboard`                 | the Central (HQ)                | yes             |
| `/franchise`, `?change=true`                   | `/jogar/franchise`, `?change=true` | franchise selection             | yes             |
| `/roster`                                      | `/jogar/roster`                    | roster                          | yes             |
| `/schedule`                                    | `/jogar/schedule`                  | schedule                        | yes             |
| `/standings?tab&conference&status&week&teamId` | `/jogar/standings?…` (same keys)   | standings, stats and comparison | yes             |
| `/game/$gameId`                                | `/jogar/game/[gameId]`             | live game                       | yes             |
| `/profile`                                     | `/jogar/profile`                   | profile and settings            | yes             |
| `/help`                                        | `/jogar/help`                      | quick-start guide               | yes             |
| `/about`                                       | `/jogar/about`                     | about the game                  | yes             |

The old root addresses get no redirect: the game was never public (spec Edge Cases).

## Availability (FR-017)

Before any guard, the `game` feature flag decides whether the game is open:

| Flag              | Any `/jogar` address           | The site's button |
| ----------------- | ------------------------------ | ----------------- |
| off or unreadable | the site's not-found page, 404 | not shown         |
| on                | the Guards below               | shown             |

## Guards

| Visitor               | Opens                   | Goes to                                                    |
| --------------------- | ----------------------- | ---------------------------------------------------------- |
| no session            | `/jogar`                | `/jogar/login`                                             |
| no session            | any screen marked "yes" | `/jogar/login?returnUrl=<that address>`, then that address |
| session, no franchise | `/jogar`                | `/jogar/franchise`                                         |
| session, franchise    | `/jogar`                | `/jogar/dashboard`                                         |
| session               | `/jogar/login`          | `returnUrl` if it starts with `/jogar`, else `/jogar`      |
| session, no franchise | `/jogar/dashboard`      | `/jogar/franchise` (as today)                              |

`returnUrl` is accepted only when it is a path under `/jogar`, so the sign-in never redirects
off-site.

## The site's button (FR-003, FR-004)

| Session read by the site | Label (pt-BR / en-US) | Link     |
| ------------------------ | --------------------- | -------- |
| none or unreadable       | Jogar / Play          | `/jogar` |
| present                  | Continuar / Continue  | `/jogar` |

It shows in the site's header and hero. A stale session that the site still reads as present shows
"Continuar", and `/jogar` then sends the visitor to sign in.

## Sign-out (FR-008)

Available in the game's header on every screen. It ends the session (the cookies are cleared for the
whole domain) and does a full navigation to `/`, where the button reads "Jogar".

## Authentication emails (FR-007)

Sign-up passes `emailRedirectTo` = `<origin>/jogar`. The local Supabase allows
`http://localhost:3000/jogar/**` and `http://127.0.0.1:3000/jogar/**`. The real project's list is
the user's step before going live.

## Indexing (FR-013)

Every `/jogar` address answers with `robots: noindex`. The site's pages keep their current robots
settings.
