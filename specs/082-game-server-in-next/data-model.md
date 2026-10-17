# Data Model: The Game's Server in the Site, the Player from the Session

No table changes: the move reads and writes the tables RED-81 left (`users`, `teams`, `players`,
`games`, `plays`, `live_games`, `decided_plays`, the season and stats tables). What is new is how the
server names the player and answers a change.

## Verified player (research D5)

| Field        | From                                     | Note                                                                      |
| ------------ | ---------------------------------------- | ------------------------------------------------------------------------- |
| `authUserId` | the session's claims (`sub`)             | validated by Supabase; never from the screen                              |
| `userId`     | the `users` row the sign-up trigger made | the player's record                                                       |
| `teamId`     | that row's favorite team, or none        | the franchise the player chose; screens that need one redirect without it |

- One per request (React `cache`).
- In development only, with `NEXT_PUBLIC_E2E_AUTH=1`, the fixed E2E user stands in for the session.

## Action result (research D6)

`{ ok: true, data }` or `{ ok: false, error }`, where `error` is one of:

| `error`         | When                                                            | The screen                      |
| --------------- | --------------------------------------------------------------- | ------------------------------- |
| `not_signed_in` | no session                                                      | sends the player to sign in     |
| `game_closed`   | the `game` flag is off                                          | reloads (the page answers 404)  |
| `invalid_input` | the input fails its shared Zod schema                           | shows the form's error          |
| `not_allowed`   | a development tool in production; another team's game or player | shows the refusal               |
| `stale_snap`    | a live change names a snap that is neither the next nor a retry | reloads the live state (RED-81) |
| `failed`        | anything else                                                   | pauses with "Try again"         |

## Page data

What each page reads for its screen (`contracts/functionMap.md`), by the verified player and by the
filters in its address (`searchParams`): never kept in a cache shared between players.
